/* Populates the home-page service card from Supabase. Hidden until data exists. */
(function () {
  async function load() {
    if (!window.GLM_SB || !GLM_SB.enabled) return;
    try {
      var s = await GLM_SB.getService();
      if (!s) return;
      var box = document.getElementById("homeService");
      if (!box) return;
      document.getElementById("hsTitle").textContent = s.title || "Sunday Service";
      document.getElementById("hsWhen").textContent =
        [s.day_label, s.time_label].filter(Boolean).join(" • ");
      document.getElementById("hsWhere").textContent = s.location || "";
      document.getElementById("hsNote").textContent = s.note || "";
      box.hidden = false;
      if (window.glmReveal) glmReveal(box);
    } catch (e) { /* keep the card hidden on error */ }
  }
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", load);
  else load();
})();
