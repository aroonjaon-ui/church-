/* Installable app support. Adds an "Install app" item to the existing More sheet only when available. */
(function () {
  if ("serviceWorker" in navigator) {
    addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    });
  }

  var deferred = null;
  // Bible link on every page: desktop nav + mobile More sheet.
  function addBibleLink() {
    var nav = document.querySelector("nav ul");
    if (nav && !nav.querySelector('a[href="bible.html"]')) {
      var li = document.createElement("li");
      li.innerHTML = '<a class="l" id="glm-nav-bible" href="bible.html">Bible</a>';
      var appLink = nav.querySelector('a[href="app.html"]');
      nav.insertBefore(li, appLink ? appLink.parentNode : null);
    }
    var sheet = document.getElementById("msheet");
    if (sheet && !sheet.querySelector('a[href="bible.html"]')) {
      var link = document.createElement("a");
      link.href = "bible.html";
      link.id = "glm-bible";
      link.innerHTML = "<span>📖</span>Bible";
      sheet.insertBefore(link, sheet.firstChild);
    }
    var bar = document.querySelector(".btm");
    if (bar && !bar.querySelector('a[href="bible.html"]')) {
      var tab = document.createElement("a");
      tab.href = "bible.html";
      tab.id = "glm-btm-bible";
      tab.innerHTML = '<i class="bi">📖</i><span>Bible</span>';
      if (/bible\.html/.test(location.pathname)) tab.className = "on";
      bar.insertBefore(tab, document.getElementById("mbtn"));
    }
  }
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", addBibleLink);
  else addBibleLink();

  function showInstall() {
    var sheet = document.getElementById("msheet");
    if (!sheet || document.getElementById("glm-install")) return;
    var link = document.createElement("a");
    link.href = "#";
    link.id = "glm-install";
    link.innerHTML = "<span>⬇️</span>Install app";
    link.addEventListener("click", async function (e) {
      e.preventDefault();
      if (!deferred) return;
      deferred.prompt();
      await deferred.userChoice;
      deferred = null;
      link.remove();
    });
    sheet.appendChild(link);
  }

  // Admin shortcut appears only for the single admin account.
  if (window.GLM_SB && GLM_SB.enabled) {
    GLM_SB.isAdmin().then(function (ok) {
      if (!ok) return;
      var sheet = document.getElementById("msheet");
      if (!sheet || document.getElementById("glm-admin")) return;
      var link = document.createElement("a");
      link.href = "admin.html";
      link.id = "glm-admin";
      link.innerHTML = "<span>⚙️</span>Admin";
      sheet.appendChild(link);
    }).catch(function () {});
  }

  addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferred = e;
    showInstall();
  });

  addEventListener("appinstalled", function () {
    var link = document.getElementById("glm-install");
    if (link) link.remove();
    deferred = null;
  });
})();
