/* Articles engine: reads articles/articles.json, renders lists and single articles.
   Articles live as Markdown files in /articles/ — no build step needed. */
(function () {
  "use strict";

  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 13h6M9 17h4"/></svg>';
  // Each article without its own cover gets a distinct tile built from its first tag,
  // so a new article never inherits another article's photo.
  function fallbackCover(a) {
    var tag = (a && a.tags && a.tags[0]) || "مقال";
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="600" viewBox="0 0 1200 600">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#16424d"/><stop offset="1" stop-color="#0b1b22"/></linearGradient></defs>' +
      '<rect width="1200" height="600" fill="url(#g)"/>' +
      '<g fill="none" stroke="#ffffff" stroke-opacity=".06" stroke-width="2">' +
      '<path d="M-40 470 C 200 430 360 520 620 480 S 1000 410 1240 460"/>' +
      '<path d="M-40 520 C 220 470 380 570 660 520 S 1020 450 1240 500"/>' +
      '<path d="M-40 570 C 240 510 400 620 700 560 S 1040 490 1240 540"/></g>' +
      '<g stroke="#c99a3c" stroke-width="9" stroke-linecap="round" opacity=".9">' +
      '<path d="M120 430 H 330"/><path d="M120 462 H 255"/><path d="M120 494 H 295"/></g>' +
      '<text x="1080" y="345" text-anchor="end" font-family="Tajawal, Tahoma, Arial, sans-serif" font-size="110" font-weight="700" fill="#e6c688">' + esc(tag) + '</text>' +
      '</svg>';
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  window.articleCoverFallback = fallbackCover;
  var ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5m6-7-7 7 7 7"/></svg>';

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function fmtDate(iso) {
    try {
      return new Date(iso + "T00:00:00").toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" });
    } catch (e) { return iso; }
  }

  function card(a) {
    var tags = (a.tags || []).slice(0, 2).map(function (t) { return '<span class="tag">' + esc(t) + "</span>"; }).join("");
    return '<div class="article-card reveal visible">' +
      '<div class="article-thumb has-img"><img src="' + esc(a.cover || fallbackCover(a)) + '" alt="" loading="lazy"></div>' +
      '<div class="article-body">' +
      '<div class="article-meta"><span>' + fmtDate(a.date) + "</span>" + tags + "</div>" +
      "<h3><a href=\"" + encodeURIComponent(a.slug) + '.html">' + esc(a.title) + "</a></h3>" +
      "<p>" + esc(a.excerpt) + "</p>" +
      '<a class="read-more" href="' + encodeURIComponent(a.slug) + '.html">اقرأ المقال ' + ARROW + "</a>" +
      "</div></div>";
  }

  function loadIndex() {
    return fetch("articles/articles.json", { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("no index");
      return r.json();
    }).then(function (list) {
      list.sort(function (a, b) { return (a.date < b.date) ? 1 : -1; });
      return list;
    });
  }

  function empty(msg) {
    return '<div class="empty-state" style="grid-column:1/-1">' + ICON + "<p>" + msg + "</p></div>";
  }

  // List on articles.html
  var list = document.getElementById("articles-list");
  if (list) {
    loadIndex().then(function (items) {
      list.innerHTML = items.length ? items.map(card).join("") : empty("لا توجد مقالات منشورة بعد — ترقّب قريبًا.");
    }).catch(function () {
      list.innerHTML = empty("تعذّر تحميل المقالات حاليًا.");
    });
  }

  // Latest 3 on index.html
  var home = document.getElementById("home-articles");
  if (home) {
    loadIndex().then(function (items) {
      home.innerHTML = items.length ? items.slice(0, 3).map(card).join("") : empty("لا توجد مقالات منشورة بعد — ترقّب قريبًا.");
    }).catch(function () {
      home.innerHTML = empty("تعذّر تحميل المقالات حاليًا.");
    });
  }

  // Single article on article.html
  var body = document.getElementById("article-body");
  if (body) {
    var titleEl = document.getElementById("article-title");
    var metaEl = document.getElementById("article-meta");
    var slug = new URLSearchParams(location.search).get("slug");
    function fail(msg) {
      if (titleEl) titleEl.textContent = "المقال غير متاح";
      body.innerHTML = empty(msg + ' — <a href="articles.html" style="color:var(--accent-strong);text-decoration:underline">عودة لقائمة المقالات</a>');
    }
    if (!slug) { fail("لم يتم تحديد المقال."); }
    else {
      loadIndex().then(function (items) {
        var meta = null;
        for (var i = 0; i < items.length; i++) if (items[i].slug === slug) meta = items[i];
        if (meta) {
          if (titleEl) titleEl.textContent = meta.title;
          document.title = meta.title + " | محمد محفوظ — جيولوجي تعدين";
          var tags = (meta.tags || []).map(function (t) { return '<span class="tag" style="background:rgba(255,255,255,.12);color:var(--accent)">' + esc(t) + "</span>"; }).join("");
          if (metaEl) metaEl.innerHTML = "<span>" + fmtDate(meta.date) + "</span>" + tags;
        }
        return fetch("articles/" + encodeURIComponent(slug) + ".md", { cache: "no-cache" }).then(function (r) {
          if (!r.ok) throw new Error("no md");
          return r.text();
        }).then(function (md) {
          // Strip a leading H1 (title is already shown in the hero)
          md = md.replace(/^\s*#\s+[^\n]+\n+/, "");
          if (window.marked) {
            var html = window.marked.parse(md);
          body.innerHTML = window.DOMPurify ? window.DOMPurify.sanitize(html) : "<pre style=\"white-space:pre-wrap;direction:ltr;text-align:left\">" + esc(md) + "</pre>";
          } else {
            // Minimal fallback: paragraphs and headings only
            body.innerHTML = md.split(/\n{2,}/).map(function (p) {
              if (/^## /.test(p)) return "<h2>" + esc(p.slice(3)) + "</h2>";
              if (/^### /.test(p)) return "<h3>" + esc(p.slice(4)) + "</h3>";
              return "<p>" + esc(p).replace(/\n/g, "<br>") + "</p>";
            }).join("");
          }
          if (meta && meta.cover) {
            body.insertAdjacentHTML("afterbegin", '<figure class="article-cover"><img src="' + esc(meta.cover) + '" alt="' + esc(meta.title) + '"></figure>');
          }
        });
      }).catch(function () { fail("لم يتم العثور على هذا المقال."); });
    }
  }
})();
