/* Article publishing panel.
   Publishes to the GitHub repo via the Contents API using a token the owner
   pastes once (stored in localStorage only). Falls back to downloading the
   article files for manual upload. */
(function () {
  "use strict";

  // === Site repo settings ===
  var OWNER = "Mah7ouz";
  var REPO = "mahfouz-geo";
  var BRANCH = "main";

  var $ = function (id) { return document.getElementById(id); };
  var tokenEl = $("a-token"), titleEl = $("a-title"), slugEl = $("a-slug"),
      dateEl = $("a-date"), tagsEl = $("a-tags"), excerptEl = $("a-excerpt"),
      bodyEl = $("a-body"), statusEl = $("a-status");
  if (!tokenEl) return;

  tokenEl.value = localStorage.getItem("gh_token") || "";
  tokenEl.addEventListener("change", function () {
    localStorage.setItem("gh_token", tokenEl.value.trim());
  });
  dateEl.value = new Date().toISOString().slice(0, 10);

  function show(cls, msg) {
    statusEl.className = "form-status " + cls;
    statusEl.innerHTML = msg;
    statusEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function slugify(s) {
    var map = { "ا": "a", "أ": "a", "إ": "e", "آ": "a", "ب": "b", "ت": "t", "ث": "th", "ج": "g", "ح": "h", "خ": "kh", "د": "d", "ذ": "z", "ر": "r", "ز": "z", "س": "s", "ش": "sh", "ص": "s", "ض": "d", "ط": "t", "ظ": "z", "ع": "a", "غ": "gh", "ف": "f", "ق": "q", "ك": "k", "ل": "l", "م": "m", "ن": "n", "ه": "h", "و": "w", "ي": "y", "ى": "a", "ة": "a", "ء": "", "ئ": "e", "ؤ": "o", " ": "-", "ـ": "" };
    var out = "";
    for (var i = 0; i < s.length; i++) {
      var ch = s[i];
      out += (map[ch] !== undefined) ? map[ch] : (/[a-zA-Z0-9]/.test(ch) ? ch : "-");
    }
    return out.toLowerCase().replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "article-" + Date.now();
  }

  titleEl.addEventListener("input", function () {
    if (!slugEl.dataset.touched) slugEl.value = slugify(titleEl.value);
    $("p-title").textContent = titleEl.value || "عنوان المقال يظهر هنا";
  });
  slugEl.addEventListener("input", function () { slugEl.dataset.touched = "1"; });

  function renderPreview() {
    var md = bodyEl.value.trim();
    $("p-body").innerHTML = md
      ? (window.marked ? window.marked.parse(md) : "<p>" + md.replace(/</g, "&lt;").replace(/\n/g, "<br>") + "</p>")
      : "<p style='color:var(--muted)'>ابدأ الكتابة لترى المعاينة هنا مباشرة.</p>";
  }
  bodyEl.addEventListener("input", renderPreview);

  document.querySelectorAll(".toolbar [data-md]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var ins = btn.getAttribute("data-md");
      var start = bodyEl.selectionStart || bodyEl.value.length;
      bodyEl.value = bodyEl.value.slice(0, start) + (start && bodyEl.value[start - 1] !== "\n" ? "\n\n" : "") + ins + "\n" + bodyEl.value.slice(start);
      bodyEl.focus();
      renderPreview();
    });
  });

  function utf8b64(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = "";
    bytes.forEach(function (b) { bin += String.fromCharCode(b); });
    return btoa(bin);
  }

  function collect() {
    var title = titleEl.value.trim(), excerpt = excerptEl.value.trim(), body = bodyEl.value.trim();
    if (!title || !excerpt || !body) { show("err", "أكمل العنوان والمقتطف ونص المقال أولًا."); return null; }
    var slug = slugEl.value.trim() || slugify(title);
    var tags = tagsEl.value.split(/[،,]/).map(function (t) { return t.trim(); }).filter(Boolean);
    return {
      slug: slug, title: title, excerpt: excerpt, tags: tags,
      date: dateEl.value || new Date().toISOString().slice(0, 10),
      md: "# " + title + "\n\n" + body + "\n"
    };
  }

  function api(path, opts) {
    opts = opts || {};
    opts.headers = {
      Authorization: "Bearer " + tokenEl.value.trim(),
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28"
    };
    return fetch("https://api.github.com" + path, opts).then(function (r) {
      if (r.status === 404) return null;
      if (!r.ok) return r.json().then(function (j) { throw new Error(j.message || ("خطأ " + r.status)); });
      return r.json();
    });
  }

  $("a-publish").addEventListener("click", function () {
    var art = collect(); if (!art) return;
    if (!tokenEl.value.trim()) { show("err", "النشر المباشر غير مفعّل بعد. نزّل الملفات وابعتها لمساعدك، أو فعّل النشر المباشر من قسم «متقدم» أعلى الأزرار."); return; }
    localStorage.setItem("gh_token", tokenEl.value.trim());
    show("ok", "جاري النشر...");

    var base = "/repos/" + OWNER + "/" + REPO + "/contents";
    var ref = "?ref=" + BRANCH;
    var indexPath = "articles/articles.json";
    var mdPath = "articles/" + art.slug + ".md";

    api(base + "/" + indexPath + ref).then(function (idxFile) {
      var list = [], idxSha = null;
      if (idxFile && idxFile.content) {
        idxSha = idxFile.sha;
        try { list = JSON.parse(decodeURIComponent(escape(atob(idxFile.content.replace(/\n/g, ""))))); } catch (e) { list = []; }
      }
      list = list.filter(function (a) { return a.slug !== art.slug; });
      list.unshift({ slug: art.slug, title: art.title, excerpt: art.excerpt, date: art.date, tags: art.tags });

      return api(base + "/" + mdPath + ref).then(function (mdFile) {
        var putMd = api(base + "/" + mdPath, {
          method: "PUT",
          body: JSON.stringify({
            message: "مقال جديد: " + art.title,
            content: utf8b64(art.md),
            branch: BRANCH,
            sha: mdFile ? mdFile.sha : undefined
          })
        });
        return putMd.then(function () {
          return api(base + "/" + indexPath, {
            method: "PUT",
            body: JSON.stringify({
              message: "تحديث فهرس المقالات: " + art.title,
              content: utf8b64(JSON.stringify(list, null, 2) + "\n"),
              branch: BRANCH,
              sha: idxSha || undefined
            })
          });
        });
      });
    }).then(function () {
      show("ok", "تم النشر ✓ — سيظهر المقال على الموقع خلال دقيقة تقريبًا (مدة تحديث GitHub Pages). الرابط: <a class='code-inline' href='article.html?slug=" + art.slug + "' target='_blank'>article.html?slug=" + art.slug + "</a>");
    }).catch(function (err) {
      show("err", "تعذّر النشر المباشر: " + (err && err.message ? String(err.message) : "خطأ غير متوقع") + ". نزّل الملفات وابعتها لمساعدك بدلًا من ذلك.");
    });
  });

  $("a-download").addEventListener("click", function () {
    var art = collect(); if (!art) return;
    function dl(name, content) {
      var b = new Blob([content], { type: "text/plain;charset=utf-8" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = name;
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    }
    dl(art.slug + ".md", art.md);
    var entry = JSON.stringify([{ slug: art.slug, title: art.title, excerpt: art.excerpt, date: art.date, tags: art.tags }], null, 2);
    dl("entry.json.txt", "أضف هذا العنصر داخل مصفوفة articles/articles.json في الريبو:\n\n" + entry);
    show("ok", "تم تنزيل الملفين ✓ ابعتهما هنا لمساعدك (إنستنكت) وسينشر المقال على الموقع خلال دقائق.");
  });
})();
