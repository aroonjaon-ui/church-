/* Offline King James Bible reader. The full text is bundled in data/bible-kjv.json
   and precached by the service worker, so reading and searching work offline. */
(function () {
  const $ = (id) => document.getElementById(id);
  const bookSel = $("bBook");
  const chapSel = $("bChap");
  const list = $("bVerses");
  const search = $("bSearch");
  const status = $("bStatus");
  let bible = null;
  let flat = null;

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function setStatus(text, isError) {
    if (!status) return;
    status.textContent = text;
    status.hidden = !text;
    status.style.color = isError ? "#a24135" : "#6b5b48";
  }

  async function load() {
    setStatus("Loading the Bible…");
    try {
      const response = await fetch("data/bible-kjv.json");
      if (!response.ok) throw new Error("HTTP " + response.status);
      bible = await response.json();
    } catch (e) {
      try {
        const cached = await caches.match("data/bible-kjv.json");
        if (cached) bible = await cached.json();
      } catch (ignored) {}
    }
    if (!bible || !bible.books || bible.books.length !== 66) {
      setStatus("The offline Bible is not available yet. Open this page once while online, then it will work without a connection.", true);
      return false;
    }
    setStatus(navigator.onLine ? "KJV • online — ready offline" : "KJV • offline ready");
    bookSel.innerHTML = bible.books.map((b, i) => `<option value="${i}">${esc(b.name)}</option>`).join("");
    return true;
  }

  function fillChapters(keep) {
    const b = bible.books[Number(bookSel.value)];
    const previous = keep == null ? Number(chapSel.value) || 1 : keep;
    chapSel.innerHTML = b.chapters.map((_, i) => `<option value="${i + 1}">Chapter ${i + 1}</option>`).join("");
    chapSel.value = String(Math.min(previous, b.chapters.length));
  }

  function renderChapter() {
    const b = bible.books[Number(bookSel.value)];
    const c = Number(chapSel.value) - 1;
    const verses = b.chapters[c] || [];
    list.innerHTML = `<h2 class="bRef">${esc(b.name)} ${c + 1}</h2>` +
      verses.map((text, i) => `<p class="bVerse"><sup>${i + 1}</sup><span>${esc(text)}</span></p>`).join("");
    const params = new URLSearchParams(location.search);
    params.set("b", b.name);
    params.set("c", String(c + 1));
    history.replaceState(null, "", location.pathname + "?" + params.toString());
  }

  function buildFlat() {
    if (flat) return flat;
    flat = [];
    bible.books.forEach((b) => b.chapters.forEach((chapter, ci) =>
      chapter.forEach((text, vi) => flat.push({
        ref: b.name + " " + (ci + 1) + ":" + (vi + 1),
        text
      }))));
    return flat;
  }

  function renderSearch(term) {
    const q = term.trim().toLowerCase();
    if (!q) { renderChapter(); return; }
    const results = buildFlat().filter((v) => v.text.toLowerCase().indexOf(q) !== -1);
    list.innerHTML = `<h2 class="bRef">Search: “${esc(term)}” <small>${results.length} verses</small></h2>` +
      (results.length
        ? results.slice(0, 500).map((v) => `<p class="bVerse"><span class="bRefTag">${esc(v.ref)}</span>${esc(v.text)}</p>`).join("")
        : `<p class="bEmpty">No verses found. Try a shorter phrase.</p>`) +
      (results.length > 500 ? `<p class="bEmpty">Showing the first 500 results.</p>` : "");
  }

  function step(delta) {
    let c = Number(chapSel.value) + delta;
    let bi = Number(bookSel.value);
    if (c < 1) {
      if (bi === 0) return;
      bi--;
      bookSel.value = String(bi);
      fillChapters(bible.books[bi].chapters.length);
      c = Number(chapSel.value);
    } else if (c > bible.books[bi].chapters.length) {
      if (bi === bible.books.length - 1) return;
      bi++;
      bookSel.value = String(bi);
      fillChapters(1);
      c = 1;
    }
    chapSel.value = String(c);
    renderChapter();
  }

  bookSel.addEventListener("change", () => { fillChapters(1); renderChapter(); });
  chapSel.addEventListener("change", renderChapter);
  $("bPrev").addEventListener("click", () => step(-1));
  $("bNext").addEventListener("click", () => step(1));
  let timer = null;
  search.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => renderSearch(search.value), 180);
  });
  addEventListener("online", () => setStatus("KJV • online — ready offline"));
  addEventListener("offline", () => setStatus("KJV • offline ready"));

  load().then((ok) => {
    if (!ok) return;
    const params = new URLSearchParams(location.search);
    const wanted = params.get("b");
    const index = wanted ? bible.books.findIndex((b) => b.name.toLowerCase() === wanted.toLowerCase()) : -1;
    if (index >= 0) bookSel.value = String(index);
    fillChapters(Number(params.get("c")) || 1);
    renderChapter();
  });
})();
