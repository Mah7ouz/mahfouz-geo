/* Admin gate. Shows only a key prompt. The management panel is loaded
   after GitHub confirms the key can write to this repository. */
(function () {
  "use strict";
  var OWNER = "Mah7ouz", REPO = "mahfouz-geo";
  var keyEl = document.getElementById("a-gate-key");
  var msgEl = document.getElementById("a-gate-msg");
  var app = document.getElementById("a-app");
  var busy = false, opened = false;

  function check(token) {
    return fetch("https://api.github.com/repos/" + OWNER + "/" + REPO, {
      headers: { "Authorization": "Bearer " + token, "Accept": "application/vnd.github+json" }
    }).then(function (r) {
      if (!r.ok) return false;
      return r.json().then(function (j) { return !!(j && j.permissions && j.permissions.push); });
    }).catch(function () { return null; });
  }

  var SRI = { "https://cdn.jsdelivr.net/npm/marked@12.0.2/marked.min.js": "sha384-/TQbtLCAerC3jgaim+N78RZSDYV7ryeoBCVqTuzRrFec2akfBkHS7ACQ3PQhvMVi" };
  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.src = src; if (SRI[src]) { s.integrity = SRI[src]; s.crossOrigin = "anonymous"; } s.onload = res; s.onerror = rej;
      document.body.appendChild(s);
    });
  }

  function openPanel(token) {
    if (opened) return;
    opened = true;
    sessionStorage.setItem("gh_token", token);
    fetch("assets/js/admin-panel.html", { cache: "no-store" }).then(function (r) { return r.text(); }).then(function (html) {
      app.innerHTML = html;
      document.getElementById("a-token").value = token;
      document.title = "لوحة المقالات | محمد محفوظ";
      return loadScript("https://cdn.jsdelivr.net/npm/marked@12.0.2/marked.min.js")
        .catch(function () {})
        .then(function () { return loadScript("assets/js/article-static.js"); })
        .then(function () { return loadScript("assets/js/admin.js"); });
    }).catch(function () {
      opened = false;
      msgEl.textContent = "Could not load. Try again.";
    });
  }

  function attempt() {
    var t = keyEl.value.trim();
    if (!t || busy || opened) return;
    if (t.length < 20) { msgEl.textContent = ""; return; }
    busy = true; msgEl.textContent = "";
    check(t).then(function (ok) {
      busy = false;
      if (ok === true) openPanel(t);
      else if (ok === false) msgEl.textContent = "Invalid key.";
      else msgEl.textContent = "Network error. Try again.";
    });
  }

  keyEl.addEventListener("change", attempt);
  keyEl.addEventListener("paste", function () { setTimeout(attempt, 50); });
  keyEl.addEventListener("keydown", function (e) { if (e.key === "Enter") attempt(); });

  var saved = sessionStorage.getItem("gh_token");
  if (saved) {
    check(saved).then(function (ok) {
      if (ok === true) openPanel(saved);
      else if (ok === false) sessionStorage.removeItem("gh_token");
    });
  }
})();
