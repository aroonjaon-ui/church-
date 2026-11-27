/* Admin dashboard: single admin account, content managed in Supabase. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var SB = window.GLM_SB;
  var editing = { sermons: null, events: null, giving: null };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function msg(id, text, bad) {
    var e = $(id); if (!e) return;
    e.textContent = text || "";
    e.style.color = bad ? "#a24135" : "var(--brown)";
  }
  function val(id) { return $(id).value.trim(); }
  function lines(v) {
    return String(v || "").split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
  }
  function set(id, v) { $(id).value = v == null ? "" : v; }

  function showLogin() {
    $("loginCard").hidden = false;
    $("dash").hidden = true;
    $("adOut").hidden = true;
  }
  async function enter() {
    var ok = await SB.isAdmin();
    if (!ok) {
      await SB.signOut();
      showLogin();
      msg("adMsg", "That account is not the admin account.", true);
      return;
    }
    $("loginCard").hidden = true;
    $("dash").hidden = false;
    $("adOut").hidden = false;
    await Promise.all([loadSermons(), loadService(), loadEvents(), loadGiving()]);
  }

  // ---- Sermons -------------------------------------------------------------
  async function loadSermons() {
    var rows = await SB.admin.list("sermons");
    var ul = $("smAdminList");
    ul.innerHTML = rows.length ? rows.map(function (r) {
      return '<li><div><b>' + esc(r.title) + "</b><small>" + esc(r.speaker) + " • " +
        esc(r.label_date) + (r.audio_url ? " • audio attached" : "") +
        (r.active === false ? " • hidden" : "") + '</small></div><div class="ar">' +
        '<button type="button" data-a="edit" data-id="' + r.id + '">Edit</button>' +
        '<button type="button" class="del" data-a="del" data-id="' + r.id + '">Delete</button></div></li>';
    }).join("") : "<li><small>No sermons yet. Add one below.</small></li>";
    ul.onclick = async function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var row = rows.find(function (x) { return x.id === b.dataset.id; }); if (!row) return;
      if (b.dataset.a === "edit") return fillSermon(row);
      if (!confirm("Delete “" + row.title + "”?")) return;
      try {
        await SB.admin.deleteSermon(row.id, row.audio_url, row.image_url);
        msg("smMsg", "Sermon deleted.");
        if (editing.sermons === row.id) resetSermon();
        await loadSermons();
      } catch (err) { msg("smMsg", err.message || "Could not delete.", true); }
    };
  }
  function previewImage(url) {
    var el = $("sfImagePreview");
    if (!el) return;
    if (url) { el.src = url; el.style.display = "block"; }
    else { el.removeAttribute("src"); el.style.display = "none"; }
  }
  function fillSermon(r) {
    editing.sermons = r.id;
    $("smFormTitle").textContent = "Edit sermon";
    set("sfTitle", r.title); set("sfSpeaker", r.speaker); set("sfDate", r.label_date);
    set("sfLength", r.length); set("sfTag", r.tag); set("sfScripture", r.scripture);
    set("sfSummary", r.summary); set("sfPoints", (r.key_points || []).join("\n"));
    set("sfQuestions", (r.reflection_questions || []).join("\n"));
    set("sfPrayer", r.closing_prayer); set("sfOrder", r.sort_order);
    $("sfActive").checked = r.active !== false;
    $("sfAudio").value = "";
    $("sfImage").value = "";
    previewImage(r.image_url);
    $("smFormTitle").scrollIntoView({ behavior: "smooth" });
  }
  function resetSermon() {
    editing.sermons = null;
    $("smFormTitle").textContent = "Add sermon";
    $("smAdminForm").reset();
    $("sfTag").value = "On Demand";
    $("sfActive").checked = true;
    $("sfOrder").value = "0";
    previewImage("");
  }

  // ---- Service -------------------------------------------------------------
  async function loadService() {
    var r = await SB.getService();
    if (!r) return;
    set("svTitle", r.title); set("svDay", r.day_label); set("svTime", r.time_label);
    set("svPlace", r.location); set("svNote", r.note);
  }

  // ---- Events --------------------------------------------------------------
  async function loadEvents() {
    var rows = await SB.admin.list("events");
    var ul = $("evAdminList");
    ul.innerHTML = rows.length ? rows.map(function (r) {
      return '<li><div><b>' + esc(r.icon) + " " + esc(r.title) + "</b><small>" +
        esc(r.date_label) + (r.active === false ? " • hidden" : "") +
        '</small></div><div class="ar"><button type="button" data-a="edit" data-id="' + r.id + '">Edit</button>' +
        '<button type="button" class="del" data-a="del" data-id="' + r.id + '">Delete</button></div></li>';
    }).join("") : "<li><small>No events yet. Add one below.</small></li>";
    ul.onclick = async function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var row = rows.find(function (x) { return x.id === b.dataset.id; }); if (!row) return;
      if (b.dataset.a === "edit") return fillEvent(row);
      if (!confirm("Delete “" + row.title + "”?")) return;
      try {
        await SB.admin.deleteEvent(row.id);
        msg("evMsg", "Event deleted.");
        if (editing.events === row.id) resetEvent();
        await loadEvents();
      } catch (err) { msg("evMsg", err.message || "Could not delete.", true); }
    };
  }
  function fillEvent(r) {
    editing.events = r.id;
    $("evFormTitle").textContent = "Edit event";
    set("efTitle", r.title); set("efDate", r.date_label); set("efIcon", r.icon);
    set("efColor", r.background || "#f9eedd"); set("efDesc", r.description);
    set("efOrder", r.sort_order); $("efActive").checked = r.active !== false;
    $("evFormTitle").scrollIntoView({ behavior: "smooth" });
  }
  function resetEvent() {
    editing.events = null;
    $("evFormTitle").textContent = "Add event";
    $("evAdminForm").reset();
    $("efIcon").value = "⛪";
    $("efColor").value = "#f9eedd";
    $("efActive").checked = true;
    $("efOrder").value = "0";
    toggleGiving();
  }

  // ---- Giving --------------------------------------------------------------
  function toggleGiving() {
    var bank = $("gfType").value === "bank";
    document.querySelectorAll(".gf-bank").forEach(function (e) { e.hidden = !bank; });
    document.querySelectorAll(".gf-mobile").forEach(function (e) { e.hidden = bank; });
  }
  async function loadGiving() {
    var rows = await SB.admin.list("giving_methods");
    var ul = $("gvAdminList");
    ul.innerHTML = rows.length ? rows.map(function (r) {
      var detail = r.type === "bank"
        ? [r.bank_name, r.account_number, r.routing_code].filter(Boolean).join(" • ")
        : [r.provider, r.mobile_number].filter(Boolean).join(" • ");
      return '<li><div><b>' + esc(r.label) + "</b><small>" + esc(r.type) +
        (detail ? " • " + esc(detail) : "") + (r.active === false ? " • hidden" : "") +
        '</small></div><div class="ar"><button type="button" data-a="edit" data-id="' + r.id + '">Edit</button>' +
        '<button type="button" class="del" data-a="del" data-id="' + r.id + '">Delete</button></div></li>';
    }).join("") : "<li><small>No giving methods yet. Add one below.</small></li>";
    ul.onclick = async function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var row = rows.find(function (x) { return x.id === b.dataset.id; }); if (!row) return;
      if (b.dataset.a === "edit") return fillGiving(row);
      if (!confirm("Delete “" + row.label + "”?")) return;
      try {
        await SB.admin.deleteGiving(row.id);
        msg("gvMsg", "Giving method deleted.");
        if (editing.giving === row.id) resetGiving();
        await loadGiving();
      } catch (err) { msg("gvMsg", err.message || "Could not delete.", true); }
    };
  }
  function fillGiving(r) {
    editing.giving = r.id;
    $("gvFormTitle").textContent = "Edit giving method";
    set("gfType", r.type); set("gfLabel", r.label); set("gfBank", r.bank_name);
    set("gfAcctName", r.account_name); set("gfAcctNo", r.account_number);
    set("gfRouting", r.routing_code); set("gfProvider", r.provider);
    set("gfMobile", r.mobile_number); set("gfLink", r.link_url); set("gfNotes", r.notes);
    set("gfOrder", r.sort_order); $("gfActive").checked = r.active !== false;
    toggleGiving();
    $("gvFormTitle").scrollIntoView({ behavior: "smooth" });
  }
  function resetGiving() {
    editing.giving = null;
    $("gvFormTitle").textContent = "Add giving method";
    $("gvAdminForm").reset();
    $("gfActive").checked = true;
    $("gfOrder").value = "0";
    toggleGiving();
  }

  // ---- Wiring --------------------------------------------------------------
  function wire() {
    document.querySelectorAll(".admin-tabs button").forEach(function (b) {
      b.onclick = function () {
        document.querySelectorAll(".admin-tabs button").forEach(function (x) { x.classList.remove("on"); });
        document.querySelectorAll(".admin-panel").forEach(function (x) { x.classList.remove("on"); });
        b.classList.add("on");
        document.querySelector('[data-panel="' + b.dataset.p + '"]').classList.add("on");
      };
    });

    $("adIn").onclick = async function () {
      if (!SB || !SB.enabled) return msg("adMsg", "Supabase is not configured yet.", true);
      msg("adMsg", "Signing in...");
      try {
        await SB.signIn(val("adEmail"), $("adPass").value);
        await enter();
      } catch (err) { msg("adMsg", err.message || "Could not sign in.", true); }
    };
    $("adPass").addEventListener("keydown", function (e) { if (e.key === "Enter") $("adIn").click(); });
    $("adSignup").onclick = async function () {
      if (!SB || !SB.enabled) return msg("adMsg", "Supabase is not configured yet.", true);
      msg("adMsg", "Creating account...");
      try {
        var r = await SB.signUp(val("adEmail"), $("adPass").value);
        msg("adMsg", r && r.user && !r.session
          ? "Account created. Confirm your email, grant admin in Supabase SQL Editor, then sign in."
          : "Account created. Grant admin in Supabase SQL Editor, then sign in.");
      } catch (err) { msg("adMsg", err.message || "Could not create account.", true); }
    };
    $("adOut").onclick = async function () { await SB.signOut(); resetAll(); showLogin(); };

    $("smReset").onclick = resetSermon;
    $("evReset").onclick = resetEvent;
    $("gvReset").onclick = resetGiving;
    $("gfType").onchange = toggleGiving;
    toggleGiving();

    $("smAdminForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var title = val("sfTitle");
      if (!title) return msg("smMsg", "Please enter a sermon title.", true);
      var files = $("sfAudio").files;
      var imageFiles = $("sfImage").files;
      var row = {
        title: title, speaker: val("sfSpeaker"), label_date: val("sfDate"),
        length: val("sfLength"), tag: val("sfTag"), scripture: val("sfScripture"),
        summary: $("sfSummary").value.trim(), key_points: lines($("sfPoints").value),
        reflection_questions: lines($("sfQuestions").value),
        closing_prayer: $("sfPrayer").value.trim(), active: $("sfActive").checked,
        sort_order: Number($("sfOrder").value) || 0
      };
      if (editing.sermons) {
        row.id = editing.sermons;
        var all = await SB.admin.list("sermons");
        var old = all.find(function (x) { return x.id === row.id; });
        row.audio_url = old ? old.audio_url : "";
        row.image_url = old ? (old.image_url || "") : "";
      }
      msg("smMsg", (files.length || imageFiles.length) ? "Uploading and saving..." : "Saving...");
      try {
        await SB.admin.saveSermon(row, files[0], imageFiles[0]);
        msg("smMsg", editing.sermons ? "Sermon updated." : "Sermon added.");
        resetSermon(); await loadSermons();
      } catch (err) { msg("smMsg", err.message || "Could not save.", true); }
    });

    $("svAdminForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      msg("svMsg", "Saving...");
      try {
        await SB.admin.saveService({
          title: val("svTitle"), day_label: val("svDay"), time_label: val("svTime"),
          location: val("svPlace"), note: val("svNote")
        });
        msg("svMsg", "Service details saved.");
      } catch (err) { msg("svMsg", err.message || "Could not save.", true); }
    });

    $("evAdminForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var title = val("efTitle");
      if (!title) return msg("evMsg", "Please enter an event title.", true);
      var row = {
        title: title, description: $("efDesc").value.trim(), date_label: val("efDate"),
        icon: val("efIcon") || "⛪", background: $("efColor").value,
        active: $("efActive").checked, sort_order: Number($("efOrder").value) || 0
      };
      if (editing.events) row.id = editing.events;
      msg("evMsg", "Saving...");
      try {
        await SB.admin.saveEvent(row);
        msg("evMsg", editing.events ? "Event updated." : "Event added.");
        resetEvent(); await loadEvents();
      } catch (err) { msg("evMsg", err.message || "Could not save.", true); }
    });

    $("gvAdminForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var label = val("gfLabel");
      if (!label) return msg("gvMsg", "Please enter a label.", true);
      var row = {
        type: val("gfType"), label: label, bank_name: val("gfBank"),
        account_name: val("gfAcctName"), account_number: val("gfAcctNo"),
        routing_code: val("gfRouting"), provider: val("gfProvider"),
        mobile_number: val("gfMobile"), link_url: val("gfLink"),
        notes: val("gfNotes"), active: $("gfActive").checked,
        sort_order: Number($("gfOrder").value) || 0
      };
      if (editing.giving) row.id = editing.giving;
      msg("gvMsg", "Saving...");
      try {
        await SB.admin.saveGiving(row);
        msg("gvMsg", editing.giving ? "Giving method updated." : "Giving method added.");
        resetGiving(); await loadGiving();
      } catch (err) { msg("gvMsg", err.message || "Could not save.", true); }
    });
  }
  function resetAll() { resetSermon(); resetEvent(); resetGiving(); }

  wire();
  if (!SB || !SB.enabled) {
    msg("adMsg", "Supabase is not configured. Add the URL and anon key to js/config.js, then reload.", true);
  } else {
    boot();
  }
  async function boot() {
    try {
      var s = await SB.session();
      if (s) await enter(); else showLogin();
    } catch (e) { showLogin(); }
  }
})();
