# Greater Light Mission website

Open `index.html` in your browser, or run the local server for AI and Supabase features.

Pages: index.html (Home), about.html, sermons.html (Ask AI), events.html, register.html, app.html (needs demo login), admin.html (single admin, manages content)
Folders: css/, js/, api/ (AI endpoint), supabase/ (database schema), images/

## 1. Free AI (already wired up)

The Ask AI tab calls `POST /api/ask` and expects `{ text: "..." }`. The included endpoint uses the **Gemini free tier** and **bible-api.com** (free, no key) so answers quote real scripture. Verses are cached server-side.

- A working free Gemini key is built in as a **server-side fallback** in `api/ask.mjs`, so deployment needs **no host environment variables**.
- For local overrides, copy `.env.example` to `.env` and set `GEMINI_API_KEY=...`.
- Run `node server.mjs` and open <http://localhost:3000>.
- Without a key, Ask AI falls back to the built-in sermon-note answers.

**Vercel:** push the folder as-is. `api/ask.mjs` becomes the `/api/ask` function and `vercel.json` is included. Nothing to configure.

**Netlify:** push the folder as-is. `netlify.toml` runs `build-static.mjs` to publish a clean `dist/` (secrets and server code stay out) and rewrites `/api/ask` to a Netlify function. Nothing to configure.

Optional overrides if you ever want them: `GEMINI_API_KEY`, `GEMINI_MODEL`, `BIBLE_TRANSLATION` (`kjv`/`web`), `AI_RATE_LIMIT`, `ALLOWED_ORIGIN`.

> Security note: to make "no environment variables" work, the key is stored in the serverless function source. It is never sent to the browser, but if your Git repository is public anyone can read it. In that case set `GEMINI_API_KEY` on the host and remove the `FALLBACK_GEMINI_KEY` constant (or rotate/restrict the key).

## 2. Installable web app (PWA)

`manifest.webmanifest`, icons, and `sw.js` make it installable and offline-capable. The app icons are generated from `images/logo-book.png` (the globe-and-Bible logo) — run `powershell -File .\make-icons.ps1` if you replace that image. `js/pwa.js` shows an **Install app** item in the More sheet only when supported. Bump `CACHE` in `sw.js` after changing files.

## 3. Supabase + admin (content management)

The site keeps its built-in sample content until Supabase is configured, then live content replaces it automatically.

### Setup (one time)

1. Create a free project at <https://supabase.com>.
2. In **Dashboard → SQL Editor → New query**, paste and run the whole contents of `supabase/schema.sql`.
3. In **Project Settings → API**, copy the **Project URL** and **anon / public key** into `js/config.js`:
   ```js
   window.GLM_SUPABASE_URL="https://YOUR_PROJECT.supabase.co";
   window.GLM_SUPABASE_ANON_KEY="YOUR_ANON_KEY";
   ```
   Only the anon key goes in the browser. Admin rights are enforced by database policies, not by the key.
4. Open `admin.html` and use **Create admin account** with your email/password (confirm the email if Supabase asks). Then in the Supabase SQL Editor run:
   ```sql
   update public.profiles set role = 'admin' where email = 'YOUR_EMAIL';
   ```
   Only **one** account can be admin (a unique index enforces this, and users cannot promote themselves). To transfer admin later, demote the current one first (see the comment at the bottom of `supabase/schema.sql`).
5. Sign in at `admin.html` with that account.

### What the admin can manage

- **Sermons & audio** — title, speaker, date label, length, label (Live / New Series / On Demand), scripture, summary, key points (one per line), reflection questions, prayer, order, visibility, MP3/M4A/WAV/OGG upload (max 50 MB) and a **cover image** (JPG/PNG/WEBP/GIF/AVIF, max 10 MB). Audio goes to the public `sermon-audio` bucket; the Listen tab plays it. The image goes to the public `sermon-images` bucket and appears on the sermon cards, live banner and detail page. Leave either file input empty when editing to keep the existing file.
- **Service** — title, day, time and location shown on the home page and in the app's service card.
- **Events** — title, date/time label, description, emoji icon and card colour, shown on Events and in the app.
- **Giving accounts** — bank accounts (bank, account name/number, sort/routing) and mobile money/payment links (provider, number/handle, URL), shown in the app's Give section.

The admin tab also appears in the mobile More sheet, but only for the admin account.

## 4. Still demo-only

The sign-up/login on the public pages is still browser `localStorage` (see original demo behaviour). Registrations and prayer requests are not stored in Supabase yet. Payments are displayed as account details, not processed.
