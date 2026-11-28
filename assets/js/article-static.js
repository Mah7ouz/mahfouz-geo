// Static per-article page builder: generates a full standalone HTML page with
// per-article meta/OG tags (for link previews and crawlers) and pre-rendered content.
(function () {
  var TEMPLATE = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; media-src 'self'; connect-src 'self' https://api.github.com https://formspree.io; form-action 'self' https://formspree.io; base-uri 'self'; frame-ancestors 'self'">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta http-equiv="Permissions-Policy" content="camera=(), microphone=(), geolocation=()">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>@@TITLE@@ | محمد محفوظ — جيولوجي تعدين</title>
  <meta name="description" content="@@DESC@@">
  <link rel="canonical" href="https://mah7ouz.github.io/mahfouz-geo/@@SLUG@@.html">
  <meta property="og:type" content="article">
  <meta property="og:site_name" content="محمد محفوظ - جيولوجي تعدين">
  <meta property="og:title" content="@@TITLE@@ | محمد محفوظ — جيولوجي تعدين">
  <meta property="og:description" content="@@DESC@@">
  <meta property="og:url" content="https://mah7ouz.github.io/mahfouz-geo/@@SLUG@@.html">
  <meta property="og:image" content="https://mah7ouz.github.io/mahfouz-geo/@@OGIMG@@">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:locale" content="ar_AR">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="@@TITLE@@ | محمد محفوظ — جيولوجي تعدين">
  <meta name="twitter:description" content="@@DESC@@">
  <meta name="twitter:image" content="https://mah7ouz.github.io/mahfouz-geo/@@OGIMG@@">
  <meta name="theme-color" content="#0b1b22">
<meta name="description" content="@@DESC@@">
<link rel="icon" type="image/svg+xml" href="favicon.svg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@600;700;800;900&family=Tajawal:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/css/style.css">
</head>
<body>

<header class="site-header">
  <div class="container header-inner">
    <a href="index.html" class="brand">
      <svg class="brand-mark" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#103038" stroke="#c99a3c" stroke-width="2"/>
        <path d="M10 30 L19 17 L25 25 L30 19 L38 30 Z" fill="#c99a3c"/>
        <path d="M10 33 H38" stroke="#c99a3c" stroke-width="2" stroke-linecap="round" opacity=".6"/>
        <path d="M13 37 H35" stroke="#c99a3c" stroke-width="2" stroke-linecap="round" opacity=".35"/>
      </svg>
      <span class="brand-name">محمد محفوظ<small>جيولوجي تعدين · MINING GEOLOGIST</small></span>
    </a>
    <nav class="nav" id="nav">
      <a class="nav-link" href="index.html">الرئيسية</a>
      <a class="nav-link" href="index.html#services">الخدمات</a>
      <a class="nav-link" href="simulator.html">المحاكي</a>
      <a class="nav-link active" href="articles.html">المقالات</a>
      <a class="nav-link" href="about.html">عنّي</a>
      <a class="btn btn-accent btn-sm" href="contact.html">اطلب استشارة</a>
    </nav>
    <button class="burger" aria-label="القائمة" aria-expanded="false"><span></span><span></span><span></span></button>
  </div>
</header>

<section class="article-hero">
  <div class="container article-wrap">
    <div class="breadcrumb" style="justify-content:flex-start"><a href="index.html">الرئيسية</a> / <a href="articles.html">المقالات</a></div>
    <h1 id="article-title">@@TITLE@@</h1>
    <div class="article-meta" id="article-meta">@@META@@</div>
  </div>
</section>

<article class="article-content">
  <div class="container article-wrap" id="article-body">@@BODY@@</div>
</article>

<section class="section" style="padding-top:0">
  <div class="container">
    <div class="cta-band reveal visible">
      <h2>عندك سؤال أو مشروع مشابه؟</h2>
      <p>تواصل معي لمناقشة احتياجك — تقرير، دراسة، خريطة، حصر، أو متابعة دورية.</p>
      <div class="hero-actions">
        <a class="btn btn-accent" href="contact.html">تواصل الآن</a>
        <a class="btn btn-ghost" href="articles.html">عودة للمقالات</a>
      </div>
    </div>
  </div>
</section>

<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div>
        <a href="index.html" class="brand">
          <svg class="brand-mark" viewBox="0 0 48 48" fill="none" aria-hidden="true">
            <circle cx="24" cy="24" r="22" fill="#103038" stroke="#c99a3c" stroke-width="2"/>
            <path d="M10 30 L19 17 L25 25 L30 19 L38 30 Z" fill="#c99a3c"/>
            <path d="M10 33 H38" stroke="#c99a3c" stroke-width="2" stroke-linecap="round" opacity=".6"/>
            <path d="M13 37 H35" stroke="#c99a3c" stroke-width="2" stroke-linecap="round" opacity=".35"/>
          </svg>
          <span class="brand-name">محمد محفوظ<small>جيولوجي تعدين · MINING GEOLOGIST</small></span>
        </a>
        <p>استشارات جيولوجية وتعدينية متخصصة في الفوسفات: تقارير، دراسات فنية، تقدير احتياطات، خرائط، حصر ومستخلصات، ومتابعات دورية للمناجم.</p>
      </div>
      <div>
        <h4 class="footer-title">روابط سريعة</h4>
        <ul class="footer-links">
          <li><a href="index.html">الرئيسية</a></li>
          <li><a href="index.html#services">الخدمات</a></li>
          <li><a href="simulator.html">محاكي المنجم</a></li>
          <li><a href="articles.html">المقالات</a></li>
          <li><a href="about.html">عنّي</a></li>
          <li><a href="contact.html">تواصل</a></li>
        </ul>
      </div>
      <div>
        <h4 class="footer-title">تواصل معي</h4>
        <ul class="footer-contact">
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 6l-10 7L2 6"/></svg><a href="mailto:mmahfouz355@gmail.com"><span>mmahfouz355@gmail.com</span></a></li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.2a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg><a href="tel:+201274992589"><span>+20 127 499 2589</span></a></li>
          <li><svg viewBox="0 0 24 24" fill="currentColor"><path d="M21 12a9 9 0 1 0-16.5 5.1L3 21l4-1.4A9 9 0 0 0 21 12zm-4.6 3.1c-.2.5-1.1 1-1.5 1-.4.1-.9.1-1.5-.1-2.6-.8-4.3-3.7-4.4-3.9-.1-.2-1.1-1.4-1.1-2.7 0-1.3.7-1.9.9-2.2.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .6l-.4.6-.5.5c-.2.2-.3.4-.1.7.2.3.8 1.3 1.7 2.1 1.2 1.1 2.2 1.4 2.5 1.5.3.2.5.1.7-.1l.9-1c.2-.3.4-.2.7-.1l1.9.9c.3.2.5.2.6.4 0 .1 0 .6-.2 1.1z"/></svg><a href="https://wa.me/201091295561" target="_blank" rel="noopener"><span>+20 109 129 5561</span></a></li>
          <li><svg viewBox="0 0 24 24" fill="currentColor"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.1c.5-1 1.8-2 3.7-2 4 0 4.7 2.6 4.7 6V21h-4v-5.5c0-1.3 0-3-1.9-3s-2.2 1.4-2.2 2.9V21H9z"/></svg><a href="https://www.linkedin.com/in/geoma7fouz" target="_blank" rel="noopener">linkedin.com/in/geoma7fouz</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom">جميع الحقوق محفوظة © <span data-year>٢٠٢٦</span> — محمد محفوظ، جيولوجي تعدين</div>
  </div>
</footer>

<a class="wa-float" href="https://wa.me/201091295561" target="_blank" rel="noopener" aria-label="تواصل واتساب">
  <svg viewBox="0 0 24 24" fill="currentColor"><path d="M21 12a9 9 0 1 0-16.5 5.1L3 21l4-1.4A9 9 0 0 0 21 12zm-4.6 3.1c-.2.5-1.1 1-1.5 1-.4.1-.9.1-1.5-.1-2.6-.8-4.3-3.7-4.4-3.9-.1-.2-1.1-1.4-1.1-2.7 0-1.3.7-1.9.9-2.2.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .6l-.4.6-.5.5c-.2.2-.3.4-.1.7.2.3.8 1.3 1.7 2.1 1.2 1.1 2.2 1.4 2.5 1.5.3.2.5.1.7-.1l.9-1c.2-.3.4-.2.7-.1l1.9.9c.3.2.5.2.6.4 0 .1 0 .6-.2 1.1z"/></svg>
</a>

<script src="assets/js/main.js"></script>

</body>
</html>
`;

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function fmtDate(iso) {
    try { return new Date(iso + "T00:00:00").toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" }); }
    catch (e) { return iso; }
  }
  function fill(s, k, v) { return s.split(k).join(v); }

  // renderedHtml: already-marked (and sanitized where available) article body HTML.
  // Returns the complete HTML document for <slug>.html.
  window.buildStaticArticlePage = function (entry, renderedHtml) {
    var title = esc(entry.title);
    var desc = esc(entry.excerpt || entry.title);
    var og = entry.ogImage || "assets/img/og-article.png";
    var meta = "<span>" + esc(fmtDate(entry.date)) + "</span>" +
      (entry.tags || []).map(function (t) { return '<span class="tag" style="background:rgba(255,255,255,.12);color:var(--accent)">' + esc(t) + "</span>"; }).join("");
    var s = TEMPLATE;
    s = fill(s, "@@TITLE@@", title);
    s = fill(s, "@@DESC@@", desc);
    s = fill(s, "@@SLUG@@", encodeURIComponent(entry.slug));
    s = fill(s, "@@OGIMG@@", og);
    s = fill(s, "@@META@@", meta);
    var cov = entry.cover ? '<figure class="article-cover"><img src="' + esc(entry.cover) + '" alt="' + title + '"></figure>' : "";
    s = fill(s, "@@BODY@@", cov + renderedHtml);
    return s;
  };

  // First local image referenced by the markdown, if any (e.g. assets/diagrams/x.svg).
  window.firstLocalImage = function (md) {
    var m = /!\[[^\]]*\]\((assets\/[^)\s]+)\)/.exec(md || "");
    return m ? m[1] : null;
  };
})();
