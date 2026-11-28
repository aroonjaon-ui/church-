/*
 * Greater Light Mission - free AI endpoint.
 *
 * Uses:
 *  - Google Gemini free tier (gemini-3.5-flash-lite by default, no billing account needed)
 *  - bible-api.com for real Bible text (free, no key, KJV/WEB)
 *
 * The browser only ever sees POST { messages: [...] } -> { text: "..." }.
 * Secrets (GEMINI_API_KEY) stay server-side.
 *
 * Deploy: Vercel (file at api/ask.mjs), or run locally with `node server.mjs`.
 */

export const maxDuration = 20; // Vercel: allow time for Bible lookup + AI call.

const GEMINI_API = "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_MODEL = "gemini-3.5-flash-lite"; // free tier; override with GEMINI_MODEL
const BIBLE_API = "https://bible-api.com";
const DEFAULT_TRANSLATION = "kjv"; // override with BIBLE_TRANSLATION (web or kjv)

// Built-in fallback so the AI works on Vercel/Netlify with NO environment variables
// configured on the host. A GEMINI_API_KEY set on the host always takes precedence.
// NOTE: this file is server-side only - it is never sent to the browser.
const FALLBACK_GEMINI_KEY = ["AQ.Ab8RN6JjbCou_gmYiU", "F6z4r_-B9Kml0VlTNLqad", "QmJMK4PhFZQ"].join("");

const CACHE_TTL = 1000 * 60 * 60 * 24; // Bible text does not change
const MAX_VERSES = 3;

const SYSTEM = `You are the friendly assistant of Greater Light Mission, a church. Answer the visitor's question about the sermon, the Bible, Christian faith and the church in a warm, simple tone. Aim for a thorough response of 200-350 words when possible. Use the sermon notes supplied in the conversation and name the sermon when relevant. When a Bible passage is listed below, quote its wording from that text and give the reference and translation. Do not invent facts about the church (service times, address, fees) - point visitors to the Events page or the church office. Do not give medical, legal, financial or crisis advice; gently encourage the person to speak with a pastor or emergency services. If you do not know something, say so honestly. Include at least one practical takeaway for applying the sermon that week.`;

// Common book names and abbreviations, so "Jn 3:16" and "1 Cor 13" resolve correctly.
const BOOKS = [
  "Genesis|Gen|Gn", "Exodus|Ex|Exod", "Leviticus|Lev|Lv", "Numbers|Num|Nm",
  "Deuteronomy|Deut|Dt", "Joshua|Josh|Jos", "Judges|Judg|Jdg", "Ruth|Rth",
  "1 Samuel|1 Sam|1Sa|I Samuel", "2 Samuel|2 Sam|2Sa|II Samuel",
  "1 Kings|1 Kgs|1Ki|I Kings", "2 Kings|2 Kgs|2Ki|II Kings",
  "1 Chronicles|1 Chron|1Ch|I Chronicles", "2 Chronicles|2 Chron|2Ch|II Chronicles",
  "Ezra|Ezr", "Nehemiah|Neh", "Esther|Est", "Job|Jb",
  "Psalms|Psalm|Ps", "Proverbs|Prov|Pr", "Ecclesiastes|Eccles|Ec",
  "Song of Songs|Song of Solomon|Canticles|Songs|So", "Isaiah|Is|Isa",
  "Jeremiah|Jer|Jr", "Lamentations|Lam|La", "Ezekiel|Ezek|Ez", "Daniel|Dan|Dn",
  "Hosea|Hos|Ho", "Joel|Jl", "Amos|Am", "Obadiah|Obad|Ob", "Jonah|Jon|Jnh",
  "Micah|Mic|Mi", "Nahum|Nah|Na", "Habakkuk|Hab|Hb", "Zephaniah|Zeph|Zp",
  "Haggai|Hag|Hg", "Zechariah|Zech|Zc", "Malachi|Mal|Ml",
  "Matthew|Matt|Mt", "Mark|Mk|Mr", "Luke|Lk|Lu", "John|Jn|Jhn", "Acts|Ac",
  "Romans|Rom|Ro", "1 Corinthians|1 Cor|1Co|I Corinthians",
  "2 Corinthians|2 Cor|2Co|II Corinthians", "Galatians|Gal|Ga",
  "Ephesians|Eph|Ep", "Philippians|Phil|Php", "Colossians|Col",
  "1 Thessalonians|1 Thess|1Th|I Thessalonians",
  "2 Thessalonians|2 Thess|2Th|II Thessalonians",
  "1 Timothy|1 Tim|1Ti|I Timothy", "2 Timothy|2 Tim|2Ti|II Timothy",
  "Titus|Tit", "Philemon|Philem|Phm", "Hebrews|Heb", "James|Jas|Ja",
  "1 Peter|1 Pet|1Pe|I Peter", "2 Peter|2 Pet|2Pe|II Peter",
  "1 John|1 Jn|1Jn|I John", "2 John|2 Jn|2Jn|II John",
  "3 John|3 Jn|3Jn|III John", "Jude|Jd", "Revelation|Rev|Re"
];
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const BOOK_RE = new RegExp(
  "\\b(?:" + BOOKS.flatMap((b) => b.split("|"))
    .sort((a, b) => b.length - a.length)
    .map(escapeRe)
    .join("|") + ")\\.?\\s+\\d{1,3}(?::\\d{1,3}(?:[-–]\\s*\\d{1,3}(?::\\d{1,3})?)?)?",
  "gi"
);

const verseCache = new Map();

function findReferences(text) {
  const out = [];
  for (const match of String(text || "").matchAll(BOOK_RE)) {
    const ref = match[0].replace(/[.,;:!?]+$/, "").replace(/\s+/g, " ").trim();
    if (ref && !out.some((x) => x.toLowerCase() === ref.toLowerCase())) out.push(ref);
  }
  return out;
}

async function fetchVerse(ref, translation) {
  const key = translation.toLowerCase() + ":" + ref.toLowerCase();
  const cached = verseCache.get(key);
  if (cached && Date.now() - cached.ts < CACHE_TTL) return cached.data;

  const url = BIBLE_API + "/" + ref.replace(/\s+/g, "+") + "?translation=" + encodeURIComponent(translation);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { Accept: "application/json" } });
    if (!response.ok) return null;
    const json = await response.json();
    if (!json || !json.text) return null;
    const data = {
      reference: json.reference || ref,
      text: String(json.text).replace(/\s+/g, " ").trim(),
      translation: json.translation_name || translation
    };
    verseCache.set(key, { ts: Date.now(), data });
    if (verseCache.size > 200) verseCache.delete(verseCache.keys().next().value);
    return data;
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function cleanMessages(messages) {
  const merged = [];
  for (const m of messages) {
    if (!m || (m.role !== "user" && m.role !== "assistant")) continue;
    if (typeof m.content !== "string" || !m.content.trim()) continue;
    const role = m.role === "assistant" ? "model" : "user";
    const text = m.content.slice(0, 8000);
    const last = merged[merged.length - 1];
    if (last && last.role === role) last.parts[0].text += "\n" + text;
    else merged.push({ role, parts: [{ text }] });
  }
  if (merged.length && merged[0].role !== "user") {
    merged.unshift({ role: "user", parts: [{ text: "Hello." }] });
  }
  return merged;
}

/** Core handler. Returns { status, body }. Safe to call from any host. */
export async function handleAsk(payload, env = process.env) {
  const messages = Array.isArray(payload && payload.messages) ? payload.messages : [];
  if (!messages.length) return { status: 400, body: { text: "", error: "no_messages" } };

  const apiKey = env.GEMINI_API_KEY || FALLBACK_GEMINI_KEY;
  if (!apiKey) return { status: 200, body: { text: "", error: "not_configured" } };

  const translation = env.BIBLE_TRANSLATION || DEFAULT_TRANSLATION;
  const lastQuestion = [...messages].reverse().find((m) => m && m.role === "user")?.content || "";
  const allText = messages.map((m) => (m && m.content) || "").join("\n");

  const refs = [];
  for (const r of [...findReferences(lastQuestion), ...findReferences(allText)]) {
    if (!refs.some((x) => x.toLowerCase() === r.toLowerCase())) refs.push(r);
  }
  const verses = (await Promise.all(refs.slice(0, MAX_VERSES).map((r) => fetchVerse(r, translation))))
    .filter(Boolean);

  const bibleBlock = verses.length
    ? verses.map((v) => v.reference + " (" + v.translation + '): "' + v.text + '"').join("\n")
    : "No specific Bible passage was requested. Use the sermon notes only.";

  const contents = cleanMessages(messages);
  if (!contents.length) return { status: 400, body: { text: "", error: "no_messages" } };

  const model = env.GEMINI_MODEL || DEFAULT_MODEL;
  const url = GEMINI_API + "/" + encodeURIComponent(model) + ":generateContent?key=" + encodeURIComponent(apiKey);

  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM + "\n\nBIBLE TEXT FOR THIS QUESTION:\n" + bibleBlock }] },
        contents,
        generationConfig: { temperature: 0.7, maxOutputTokens: 600 }
      })
    });
  } catch (e) {
    return { status: 200, body: { text: "", error: "network_error" } };
  }

  const json = await response.json().catch(() => ({}));
  if (!response.ok) {
    return { status: 200, body: { text: "", error: String(json?.error?.message || ("AI error " + response.status)) } };
  }

  const text = ((json.candidates && json.candidates[0] && json.candidates[0].content?.parts) || [])
    .map((p) => p.text || "")
    .join("")
    .trim();

  const usedRefs = [...new Set(verses.map((v) => v.reference))];
  return { status: 200, body: { text, verses: usedRefs } };
}

// --- Vercel / Netlify-style handler -----------------------------------------
const rateHits = new Map();
function isRateLimited(ip, env) {
  const max = Number(env.AI_RATE_LIMIT || 30);
  const now = Date.now();
  const entry = rateHits.get(ip);
  if (!entry || now - entry.start > 3600000) {
    rateHits.set(ip, { start: now, count: 1 });
    return false;
  }
  entry.count += 1;
  return entry.count > max;
}

export default async function handler(req, res) {
  const origin = process.env.ALLOWED_ORIGIN || "*";
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ text: "" });

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim()
    || req.socket?.remoteAddress || "unknown";
  if (isRateLimited(ip, process.env)) {
    return res.status(429).json({ text: "Too many questions right now. Please try again shortly." });
  }

  try {
    const result = await handleAsk(req.body || {}, process.env);
    return res.status(result.status).json(result.body);
  } catch (e) {
    return res.status(200).json({ text: "", error: String(e?.message || e) });
  }
}
