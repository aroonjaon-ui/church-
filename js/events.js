/* Replaces the built-in event cards with Supabase events when configured. */
(function () {
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  async function load() {
    if (!window.GLM_SB || !GLM_SB.enabled) return;
    try {
      var rows = await GLM_SB.getEvents();
      if (!rows || !rows.length) return;
      var grid = document.getElementById("evGrid");
      if (!grid) return;
      grid.innerHTML = rows.map(function (r) {
        return '<div class="ev" style="background:' + esc(r.background || "#f9eedd") + '">' +
          '<span class="i">' + esc(r.icon || "⛪") + "</span><div><h3>" + esc(r.title) + "</h3><p>" +
          esc(r.description) + '</p><span class="d">📅 ' + esc(r.date_label) + "</span></div></div>";
      }).join("");
      if (window.glmReveal) glmReveal(grid);
    } catch (e) { /* keep built-in events on error */ }
  }
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", load);
  else load();
})();
