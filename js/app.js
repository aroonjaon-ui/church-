/* App home: prayer/give buttons + live service, events and giving from Supabase. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // Local-only prayer response (no backend yet).
  $("prb").onclick = function () {
    var t = $("pr"), m = $("prm");
    m.textContent = t.value.trim() ? "Thank you. We are praying with you." : "Please write your request first.";
    if (t.value.trim()) t.value = "";
  };
  $("gb").onclick = function () {
    $("gm").textContent = "Online giving will appear here once your payment link is added.";
  };

  async function loadService() {
    if (!window.GLM_SB || !GLM_SB.enabled) return;
    try {
      var s = await GLM_SB.getService(); if (!s) return;
      if ($("svcTitle")) $("svcTitle").textContent = s.title || "Sunday Service";
      if ($("svcWhen")) $("svcWhen").textContent = "🕐 " + [s.day_label, s.time_label].filter(Boolean).join(" • ");
      if ($("svcWhere")) $("svcWhere").textContent = "📍 " + (s.location || "");
    } catch (e) { /* keep built-in card */ }
  }

  async function loadEvents() {
    if (!window.GLM_SB || !GLM_SB.enabled) return;
    try {
      var rows = await GLM_SB.getEvents(); if (!rows || !rows.length) return;
      var grid = $("cyEvGrid"); if (!grid) return;
      grid.innerHTML = rows.map(function (r, i) {
        return '<a class="cb cloud ev3 ' + (i < 3 ? "e" + (i + 1) : "") + '" href="events.html">' +
          '<span class="ic3">' + esc(r.icon || "⛪") + '</span><span class="evt"><b>' + esc(r.title) +
          "</b><small>" + esc(r.description) + "</small><em>📅 " + esc(r.date_label) +
          "</em></span></a>";
      }).join("");
      if (window.glmReveal) glmReveal(grid);
    } catch (e) { /* keep built-in events */ }
  }

  function givingRow(r) {
    var detail = "";
    if (r.type === "bank") {
      detail = [r.bank_name && "Bank: " + esc(r.bank_name),
        r.account_name && "Account name: " + esc(r.account_name),
        r.account_number && "Account number: " + esc(r.account_number),
        r.routing_code && "Sort / routing: " + esc(r.routing_code)].filter(Boolean).join("<br>");
    } else {
      detail = [r.provider && "Provider: " + esc(r.provider),
        r.mobile_number && "Number / handle: " + esc(r.mobile_number)].filter(Boolean).join("<br>");
    }
    var link = r.link_url ? '<div style="margin-top:8px"><a class="cy-btn" href="' + esc(r.link_url) +
      '" target="_blank" rel="noopener">Open payment link</a></div>' : "";
    return '<div style="padding:10px 0;border-top:1px solid #e9d9bf"><b>' + esc(r.label) + "</b>" +
      (detail ? "<br><small>" + detail + "</small>" : "") +
      (r.notes ? "<br><small>" + esc(r.notes) + "</small>" : "") + link + "</div>";
  }

  async function loadGiving() {
    if (!window.GLM_SB || !GLM_SB.enabled) return;
    try {
      var rows = await GLM_SB.getGiving(); if (!rows || !rows.length) return;
      var box = $("giveList"); if (!box) return;
      box.innerHTML = rows.map(givingRow).join("");
      $("gb").hidden = true;
    } catch (e) { /* keep placeholder button */ }
  }

  loadService(); loadEvents(); loadGiving();
})();
