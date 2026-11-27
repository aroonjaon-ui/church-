/* Installable app support. Adds an "Install app" item to the existing More sheet only when available. */
(function () {
  if ("serviceWorker" in navigator) {
    addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    });
  }

  var deferred = null;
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
