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
  tokenEl.value = sessionStorage.getItem("gh_token") || "";
  tokenEl.addEventListener("change", function () {
    sessionStorage.setItem("gh_token", tokenEl.value.trim());
    refreshTokenUI();
  });
  tokenEl.addEventListener("input", function () {
    sessionStorage.setItem("gh_token", tokenEl.value.trim());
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

  // ---- cover image ----
  var coverPath = "";      // saved cover path ("" = auto tile from the first tag)
  var pendingCover = null; // { b64, path, url } chosen but not uploaded yet
  var coverCache = {};     // path -> data URL, so the preview works before Pages redeploys
  function autoCover() {
    var t = (tagsEl && tagsEl.value || "").split(/[،,]/).map(function (x) { return x.trim(); }).filter(Boolean)[0];
    return window.articleCoverFallback ? window.articleCoverFallback({ tags: t ? [t] : [] }) : "assets/img/default-cover.jpg";
  }
  function showCover() {
    var src = pendingCover ? pendingCover.url : ((coverCache[coverPath] || coverPath) || autoCover());
    $("a-cover-img").src = src;
    $("a-cover-badge").textContent = (pendingCover || coverPath) ? "صورة الغلاف المختارة" : "صورة تلقائية حسب الوسم";
    var pc = $("p-cover");
    if (pendingCover || coverPath) { pc.src = src; pc.style.display = ""; } else { pc.removeAttribute("src"); pc.style.display = "none"; }
  }
  $("a-coverbtn").addEventListener("click", function () { $("a-coverfile").click(); });
  $("a-coverreset").addEventListener("click", function () { pendingCover = null; coverPath = ""; showCover(); show("ok", "تم الرجوع للصورة التلقائية — تُحفظ عند الضغط على نشر."); });
  tagsEl.addEventListener("input", function () { if (!pendingCover && !coverPath) showCover(); });
  showCover();
  $("a-coverfile").addEventListener("change", function () {
    var f = this.files && this.files[0];
    this.value = "";
    if (!f) return;
    if (f.size > 12 * 1024 * 1024) { show("err", "الصورة كبيرة جدًا (أكثر من 12 ميجابايت)."); return; }
    var rd = new FileReader();
    rd.onload = function () {
      var img = new Image();
      img.onload = function () {
        var sc = Math.min(1, 1200 / img.width), w = Math.round(img.width * sc), h = Math.round(img.height * sc);
        var c = document.createElement("canvas"); c.width = w; c.height = h;
        var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
        var url = c.toDataURL("image/jpeg", 0.85);
        var safe = (f.name || "cover").replace(/\.[^.]+$/, "").replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") || "cover";
        pendingCover = { b64: url.split(",")[1], path: "assets/img/cover-" + Date.now() + "-" + safe + ".jpg", url: url };
        showCover();
        show("ok", "تم اختيار صورة الغلاف — المعاينة بالأعلى، وتُرفع عند الضغط على نشر.");
      };
      img.onerror = function () { show("err", "تعذّر قراءة الصورة، جرّب صورة أخرى (JPG أو PNG)."); };
      img.src = rd.result;
    };
    rd.onerror = function () { show("err", "تعذّر قراءة ملف الصورة."); };
    rd.readAsDataURL(f);
  });

  function renderPreview() {
    var md = bodyEl.value.trim();
    $("p-body").innerHTML = md
      ? (window.marked ? window.marked.parse(md) : "<p>" + md.replace(/</g, "&lt;").replace(/\n/g, "<br>") + "</p>")
      : "<p style='color:var(--muted)'>ابدأ الكتابة لترى المعاينة هنا مباشرة.</p>";
  }
  bodyEl.addEventListener("input", renderPreview);

  function insertAtCursor(ins) {
    var start = bodyEl.selectionStart || bodyEl.value.length;
    bodyEl.value = bodyEl.value.slice(0, start) + (start && bodyEl.value[start - 1] !== "\n" ? "\n\n" : "") + ins + "\n" + bodyEl.value.slice(start);
    bodyEl.focus();
    renderPreview();
  }
  $("a-linkbtn").addEventListener("click", function () {
    var url = prompt("رابط الصفحة (URL):", "https://");
    if (!url || url === "https://") return;
    var sel = bodyEl.value.substring(bodyEl.selectionStart, bodyEl.selectionEnd);
    var text = prompt("نص الرابط الذي سيظهر في المقال:", sel || "");
    if (text === null) return;
    insertAtCursor("[" + (text || url) + "](" + url + ")");
  });
  $("a-imgurlbtn").addEventListener("click", function () {
    var url = prompt("رابط الصورة (URL):", "https://");
    if (!url || url === "https://") return;
    var alt = prompt("وصف الصورة (يظهر لقارئي الشاشة وإذا تعذر تحميلها):", "");
    if (alt === null) return;
    insertAtCursor("![" + alt + "](" + url + ")");
  });
  $("a-imgupbtn").addEventListener("click", function () {
    if (needToken()) return;
    $("a-imgfile").click();
  });
  $("a-imgfile").addEventListener("change", function () {
    var f = this.files && this.files[0];
    this.value = "";
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) { show("err", "الصورة أكبر من 5 ميجابايت — صغّرها ثم أعد المحاولة."); return; }
    var safe = (f.name || "image.png").replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "image.png";
    var path = "assets/img/" + Date.now() + "-" + safe;
    show("ok", "جاري رفع الصورة...");
    var rd = new FileReader();
    rd.onload = function () {
      var b64 = String(rd.result).split(",")[1] || "";
      api("/repos/" + OWNER + "/" + REPO + "/contents/" + path, {
        method: "PUT",
        body: JSON.stringify({ message: "صورة جديدة: " + safe, content: b64, branch: BRANCH })
      }).then(function () {
        insertAtCursor("![" + safe.replace(/\.[^.]+$/, "") + "](" + path + ")");
        show("ok", "تم رفع الصورة ✓ وستُنشر مع الموقع خلال دقيقة تقريبًا.");
      }).catch(function (err) { show("err", "فشل رفع الصورة: " + err.message); });
    };
    rd.onerror = function () { show("err", "تعذّر قراءة ملف الصورة."); };
    rd.readAsDataURL(f);
  });

  document.querySelectorAll(".toolbar [data-md]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var ins = btn.getAttribute("data-md");
      var start = bodyEl.selectionStart || bodyEl.value.length;
      bodyEl.value = bodyEl.value.slice(0, start) + (start && bodyEl.value[start - 1] !== "\n" ? "\n\n" : "") + ins + "\n" + bodyEl.value.slice(start);
      bodyEl.focus();
      renderPreview();
    });
  });

  function renderArticleMd(md) {
    md = String(md || "").replace(/^\s*#\s+[^\n]+\n+/, "");
    var html = window.marked ? window.marked.parse(md) : "<p>" + md.replace(/</g, "&lt;").replace(/\n/g, "<br>") + "</p>";
    return window.DOMPurify ? window.DOMPurify.sanitize(html) : html;
  }
  function putRepoFile(path, message, contentB64) {
    return api("/repos/" + OWNER + "/" + REPO + "/contents/" + path + "?ref=" + BRANCH).then(function (j) {
      return j && j.sha ? j.sha : null;
    }).catch(function () { return null; }).then(function (sha) {
      return api("/repos/" + OWNER + "/" + REPO + "/contents/" + path, {
        method: "PUT",
        body: JSON.stringify({ message: message, content: contentB64, branch: BRANCH, sha: sha || undefined })
      });
    });
  }
  function deleteRepoFile(path, message) {
    return api("/repos/" + OWNER + "/" + REPO + "/contents/" + path + "?ref=" + BRANCH).then(function (j) {
      if (!j || !j.sha) return null;
      return api("/repos/" + OWNER + "/" + REPO + "/contents/" + path, {
        method: "DELETE",
        body: JSON.stringify({ message: message, sha: j.sha, branch: BRANCH })
      });
    }).catch(function () { return null; });
  }
  function ogCardB64(art) {
    return new Promise(function (resolve) {
      var src = art.cover || (window.firstLocalImage ? firstLocalImage(art.md) : null);
      if (!src) { resolve(null); return; }
      var img = new Image();
      img.onload = function () {
        try {
          var c = document.createElement("canvas"); c.width = 1200; c.height = 630;
          var x = c.getContext("2d");
          x.fillStyle = "#f7f2e9"; x.fillRect(0, 0, 1200, 630);
          var sc = Math.min(1120 / img.width, 460 / img.height, 1);
          var w = img.width * sc, hgt = img.height * sc;
          x.drawImage(img, (1200 - w) / 2, (555 - hgt) / 2, w, hgt);
          x.fillStyle = "#0b1b22"; x.fillRect(0, 558, 1200, 72);
          x.fillStyle = "#f7f2e9"; x.font = "bold 30px Tahoma, Arial"; x.direction = "rtl"; x.textAlign = "right";
          x.fillText(String(art.title || "").slice(0, 42), 1160, 604);
          x.fillStyle = "#c99a3c"; x.font = "20px Tahoma, Arial"; x.direction = "rtl"; x.textAlign = "left";
          x.fillText("محمد محفوظ — جيولوجي تعدين", 40, 604);
          resolve(c.toDataURL("image/png").split(",")[1] || null);
        } catch (e) { resolve(null); }
      };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }
  var SITE = "https://mah7ouz.github.io/mahfouz-geo/";
  function syncSitemap(slug, add) {
    var path = "sitemap.xml", loc = "<loc>" + SITE + slug + ".html</loc>";
    return api("/repos/" + OWNER + "/" + REPO + "/contents/" + path + "?ref=" + BRANCH).then(function (j) {
      if (!j || !j.content) return null;
      var xml = b64utf8(j.content), has = xml.indexOf(loc) >= 0;
      if (add === has) return null;
      if (add) xml = xml.replace("</urlset>", "  <url>" + loc + "<lastmod>" + new Date().toISOString().slice(0, 10) + "</lastmod></url>\n</urlset>");
      else xml = xml.split("\n").filter(function (l) { return l.indexOf(loc) < 0; }).join("\n");
      return api("/repos/" + OWNER + "/" + REPO + "/contents/" + path, {
        method: "PUT",
        body: JSON.stringify({ message: (add ? "إضافة للـ sitemap: " : "حذف من الـ sitemap: ") + slug, content: utf8b64(xml), branch: BRANCH, sha: j.sha })
      });
    }).catch(function () { return null; });
  }
  function publishStaticPage(art) {
    return ogCardB64(art).then(function (b64) {
      art.ogImage = b64 ? ("assets/img/og-" + art.slug + ".png") : "assets/img/og-article.png";
      var p1 = b64 ? putRepoFile("assets/img/og-" + art.slug + ".png", "بطاقة معاينة: " + art.slug, b64) : Promise.resolve();
      return p1.then(function () {
        var page = window.buildStaticArticlePage(art, renderArticleMd(art.md));
        return putRepoFile(art.slug + ".html", "صفحة ثابتة: " + art.title, utf8b64(page)).then(function () { return syncSitemap(art.slug, true); });
      });
    });
  }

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
      md: "# " + title + "\n\n" + body + "\n",
      cover: pendingCover ? pendingCover.path : coverPath
    };
  }

  // ---- existing articles list + edit ----
  function resetToNew() {
    editingSlug = null;
    slugEl.disabled = false;
    delete slugEl.dataset.touched;
    titleEl.value = ""; slugEl.value = ""; excerptEl.value = ""; tagsEl.value = ""; bodyEl.value = "";
    pendingCover = null; coverPath = ""; showCover();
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
      pendingCover = null; coverPath = art.cover || ""; showCover();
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
          + "<a class='code-inline' href='" + a.slug + ".html' target='_blank'>عرض</a>"
          + "<button type='button' class='btn btn-outline' data-edit='" + i + "' style='padding:4px 14px;font-size:12px'>تحرير</button>"
          + "<button type='button' class='btn btn-outline' data-up='" + i + "' title='أعلى' style='padding:4px 10px;font-size:12px'>↑</button>"
          + "<button type='button' class='btn btn-outline' data-down='" + i + "' title='أسفل' style='padding:4px 10px;font-size:12px'>↓</button>"
          + "<button type='button' class='btn btn-outline' data-del='" + i + "' style='padding:4px 12px;font-size:12px;color:#a33'>حذف</button>"
          + "</div>";
      });
      $("a-list").innerHTML = html;
      $("a-list-box").style.display = "";
      document.querySelectorAll("[data-edit]").forEach(function (b) {
        b.addEventListener("click", function () { editArticle(listCache[+b.getAttribute("data-edit")]); });
      });
      document.querySelectorAll("[data-up]").forEach(function (b) {
        b.addEventListener("click", function () { moveArticle(+b.getAttribute("data-up"), -1); });
      });
      document.querySelectorAll("[data-down]").forEach(function (b) {
        b.addEventListener("click", function () { moveArticle(+b.getAttribute("data-down"), 1); });
      });
      document.querySelectorAll("[data-del]").forEach(function (b) {
        b.addEventListener("click", function () { deleteArticle(listCache[+b.getAttribute("data-del")]); });
      });
    }).catch(function () { /* list stays hidden */ });
  }
  loadList();

  function needToken() {
    if (tokenEl.value.trim()) return false;
    show("err", "النشر المباشر غير مفعّل بعد — فعّله من قسم التفعيل بالأعلى (مرة واحدة).");
    return true;
  }
  function fetchIndex() {
    return api("/repos/" + OWNER + "/" + REPO + "/contents/articles/articles.json?ref=" + BRANCH).then(function (idxFile) {
      var list = [], sha = null;
      if (idxFile && idxFile.content) {
        sha = idxFile.sha;
        try { list = JSON.parse(b64utf8(idxFile.content)); } catch (e) { list = []; }
      }
      return { list: list, sha: sha };
    });
  }
  function saveIndex(list, sha, msg) {
    return api("/repos/" + OWNER + "/" + REPO + "/contents/articles/articles.json", {
      method: "PUT",
      body: JSON.stringify({ message: msg, content: utf8b64(JSON.stringify(list, null, 2)), branch: BRANCH, sha: sha })
    });
  }
  function moveArticle(i, dir) {
    var j = i + dir;
    if (j < 0 || j >= listCache.length) return;
    if (needToken()) return;
    sessionStorage.setItem("gh_token", tokenEl.value.trim());
    var aSlug = listCache[i].slug, bSlug = listCache[j].slug;
    show("ok", "جاري حفظ الترتيب الجديد...");
    fetchIndex().then(function (idx) {
      var list = idx.list, pa = -1, pb = -1;
      list.forEach(function (e, k) { if (e.slug === aSlug) pa = k; if (e.slug === bSlug) pb = k; });
      if (pa < 0 || pb < 0) throw new Error("تعذر إيجاد المقالين في الفهرس");
      var t = list[pa]; list[pa] = list[pb]; list[pb] = t;
      return saveIndex(list, idx.sha, "إعادة ترتيب المقالات");
    }).then(function () {
      show("ok", "تم حفظ الترتيب الجديد ✓");
      loadList();
    }).catch(function (err) { show("err", "فشل حفظ الترتيب: " + err.message); });
  }
  function deleteArticle(art) {
    if (!art) return;
    if (!confirm("حذف «" + (art.title || art.slug) + "» نهائيًا؟\nسيُحذف ملف المقال ويُزال من القائمة — لا يمكن التراجع.")) return;
    if (needToken()) return;
    sessionStorage.setItem("gh_token", tokenEl.value.trim());
    show("ok", "جاري حذف المقال...");
    var base = "/repos/" + OWNER + "/" + REPO + "/contents";
    api(base + "/articles/" + art.slug + ".md?ref=" + BRANCH).then(function (mdFile) {
      var p = mdFile ? api(base + "/articles/" + art.slug + ".md", {
        method: "DELETE",
        body: JSON.stringify({ message: "حذف مقال: " + (art.title || art.slug), sha: mdFile.sha, branch: BRANCH })
      }) : null;
      return Promise.resolve(p).then(fetchIndex);
    }).then(function (idx) {
      var list = idx.list.filter(function (e) { return e.slug !== art.slug; });
      return saveIndex(list, idx.sha, "حذف مقال: " + (art.title || art.slug));
    }).then(function () {
      if (editingSlug === art.slug) resetToNew();
      return deleteRepoFile(art.slug + ".html", "حذف الصفحة الثابتة: " + art.slug)
        .then(function () { return deleteRepoFile("assets/img/og-" + art.slug + ".png", "حذف بطاقة المعاينة: " + art.slug); })
        .then(function () { return syncSitemap(art.slug, false); });
    }).then(function () {
      show("ok", "تم حذف المقال ✓");
      loadList();
    }).catch(function (err) { show("err", "فشل الحذف: " + err.message); });
  }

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
    sessionStorage.setItem("gh_token", tokenEl.value.trim());
    var isEdit = !!editingSlug;
    show("ok", isEdit ? "جاري حفظ التعديلات..." : "جاري النشر...");

    var base = "/repos/" + OWNER + "/" + REPO + "/contents";
    var ref = "?ref=" + BRANCH;
    var indexPath = "articles/articles.json";
    var mdPath = "articles/" + art.slug + ".md";

    var coverUp = pendingCover
      ? putRepoFile(pendingCover.path, "صورة غلاف: " + art.title, pendingCover.b64)
      : Promise.resolve();
    coverUp.then(function () {
      return api(base + "/" + indexPath + ref);
    }).then(function (idxFile) {
      var list = [], idxSha = null;
      if (idxFile && idxFile.content) {
        idxSha = idxFile.sha;
        try { list = JSON.parse(b64utf8(idxFile.content)); } catch (e) { list = []; }
      }
      var entry = { slug: art.slug, title: art.title, excerpt: art.excerpt, date: art.date, tags: art.tags };
      if (art.cover) entry.cover = art.cover;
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
      return publishStaticPage(art);
    }).then(function () {
      if (pendingCover) { coverCache[pendingCover.path] = pendingCover.url; coverPath = pendingCover.path; pendingCover = null; showCover(); }
      show("ok", (isEdit ? "تم حفظ التعديلات ✓" : "تم النشر ✓") + " — سيظهر على الموقع خلال دقيقة تقريبًا (مدة تحديث GitHub Pages). الرابط: <a class='code-inline' href='" + art.slug + ".html' target='_blank'>" + art.slug + ".html</a>");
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
