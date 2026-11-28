/* Article publishing panel.
   Publishes to the GitHub repo via the Contents API using a token the owner
   pastes once (stored in localStorage only). Lists existing articles from the
   live site for editing. Falls back to downloading the article files. */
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

  var editingSlug = null;
  var listCache = [];

  // ---- token setup ----
  function refreshTokenUI() {
    var has = !!tokenEl.value.trim();
    $("a-token-ok").style.display = has ? "" : "none";
    $("a-token-setup").style.display = has ? "none" : "";
  }
  tokenEl.value = localStorage.getItem("gh_token") || "";
  tokenEl.addEventListener("change", function () {
    localStorage.setItem("gh_token", tokenEl.value.trim());
    refreshTokenUI();
  });
  tokenEl.addEventListener("input", function () {
    localStorage.setItem("gh_token", tokenEl.value.trim());
  });
  $("a-token-toggle").addEventListener("click", function (e) {
    e.preventDefault();
    $("a-token-setup").style.display = "";
  });
  refreshTokenUI();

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
  function b64utf8(b64) {
    var bin = atob(b64.replace(/\n/g, ""));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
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

  // ---- existing articles list + edit ----
  function resetToNew() {
    editingSlug = null;
    slugEl.disabled = false;
    delete slugEl.dataset.touched;
    titleEl.value = ""; slugEl.value = ""; excerptEl.value = ""; tagsEl.value = ""; bodyEl.value = "";
    dateEl.value = new Date().toISOString().slice(0, 10);
    $("a-editing").style.display = "none";
    $("a-publish").textContent = "نشر المقال";
    $("p-title").textContent = "عنوان المقال يظهر هنا";
    renderPreview();
  }
  $("a-cancel-edit").addEventListener("click", function (e) { e.preventDefault(); resetToNew(); show("ok", "رجعت لوضع مقال جديد."); });

  function editArticle(art) {
    show("ok", "جاري تحميل المقال للتحرير...");
    fetch("articles/" + art.slug + ".md", { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("تعذر تحميل نص المقال");
      return r.text();
    }).then(function (md) {
      var body = md.replace(/^\s*#\s+[^\n]*\n+/, "");
      editingSlug = art.slug;
      titleEl.value = art.title || "";
      slugEl.value = art.slug;
      slugEl.disabled = true;
      slugEl.dataset.touched = "1";
      dateEl.value = art.date || dateEl.value;
      tagsEl.value = (art.tags || []).join("، ");
      excerptEl.value = art.excerpt || "";
      bodyEl.value = body.trim();
      $("a-editing-title").textContent = art.title || art.slug;
      $("a-editing").style.display = "";
      $("a-publish").textContent = "حفظ التعديلات";
      $("p-title").textContent = titleEl.value;
      renderPreview();
      show("ok", "المقال جاهز للتحرير — عدّل ثم اضغط «حفظ التعديلات».");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }).catch(function (err) {
      show("err", (err && err.message) || "تعذر تحميل المقال.");
    });
  }

  function loadList() {
    fetch("articles/articles.json", { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("x");
      return r.json();
    }).then(function (list) {
      listCache = list || [];
      if (!listCache.length) return;
      var html = "<b style='display:block;padding:10px 13px 4px'>مقالات منشورة (" + listCache.length + "):</b>";
      listCache.forEach(function (a, i) {
        html += "<div style='display:flex;align-items:center;gap:10px;padding:8px 13px;border-top:1px solid var(--bd,rgba(60,40,10,.18))'>"
          + "<span style='flex:1'>" + (a.title || a.slug) + " <small style='color:var(--muted)'>(" + (a.date || "") + ")</small></span>"
          + "<a class='code-inline' href='article.html?slug=" + a.slug + "' target='_blank'>عرض</a>"
          + "<button type='button' class='btn btn-outline' data-edit='" + i + "' style='padding:4px 14px;font-size:12px'>تحرير</button>"
          + "</div>";
      });
      $("a-list").innerHTML = html;
      $("a-list-box").style.display = "";
      document.querySelectorAll("[data-edit]").forEach(function (b) {
        b.addEventListener("click", function () { editArticle(listCache[+b.getAttribute("data-edit")]); });
      });
    }).catch(function () { /* list stays hidden */ });
  }
  loadList();

  // ---- GitHub API ----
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
    if (!tokenEl.value.trim()) { show("err", "النشر المباشر غير مفعّل بعد — فعّله من قسم التفعيل بالأعلى (مرة واحدة)، أو نزّل الملفات وابعتها لمساعدك."); return; }
    localStorage.setItem("gh_token", tokenEl.value.trim());
    var isEdit = !!editingSlug;
    show("ok", isEdit ? "جاري حفظ التعديلات..." : "جاري النشر...");

    var base = "/repos/" + OWNER + "/" + REPO + "/contents";
    var ref = "?ref=" + BRANCH;
    var indexPath = "articles/articles.json";
    var mdPath = "articles/" + art.slug + ".md";

    api(base + "/" + indexPath + ref).then(function (idxFile) {
      var list = [], idxSha = null;
      if (idxFile && idxFile.content) {
        idxSha = idxFile.sha;
        try { list = JSON.parse(b64utf8(idxFile.content)); } catch (e) { list = []; }
      }
      var entry = { slug: art.slug, title: art.title, excerpt: art.excerpt, date: art.date, tags: art.tags };
      var pos = -1;
      for (var i = 0; i < list.length; i++) if (list[i].slug === art.slug) { pos = i; break; }
      if (pos >= 0) list[pos] = entry; else list.unshift(entry);

      return api(base + "/" + mdPath + ref).then(function (mdFile) {
        var putMd = api(base + "/" + mdPath, {
          method: "PUT",
          body: JSON.stringify({
            message: (isEdit ? "تعديل مقال: " : "مقال جديد: ") + art.title,
            content: utf8b64(art.md),
            branch: BRANCH,
            sha: mdFile ? mdFile.sha : undefined
          })
        });
        return putMd.then(function () {
          return api(base + "/" + indexPath, {
            method: "PUT",
            body: JSON.stringify({
              message: (isEdit ? "تحديث مقال: " : "تحديث فهرس المقالات: ") + art.title,
              content: utf8b64(JSON.stringify(list, null, 2) + "\n"),
              branch: BRANCH,
              sha: idxSha || undefined
            })
          });
        });
      });
    }).then(function () {
      show("ok", (isEdit ? "تم حفظ التعديلات ✓" : "تم النشر ✓") + " — سيظهر على الموقع خلال دقيقة تقريبًا (مدة تحديث GitHub Pages). الرابط: <a class='code-inline' href='article.html?slug=" + art.slug + "' target='_blank'>article.html?slug=" + art.slug + "</a>");
      loadList();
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
