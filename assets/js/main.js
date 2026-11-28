/* Shared site behavior: header, nav, reveal animations, counters, contact form */
(function () {
  "use strict";

  // ---- Header state ----
  var header = document.querySelector(".site-header");
  function onScroll() {
    if (!header) return;
    header.classList.toggle("scrolled", window.scrollY > 40);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // ---- Mobile nav ----
  var burger = document.querySelector(".burger");
  var nav = document.querySelector(".nav");
  if (burger && nav) {
    burger.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      burger.classList.toggle("open", open);
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      document.body.style.overflow = open ? "hidden" : "";
    });
    nav.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        nav.classList.remove("open");
        burger.classList.remove("open");
        document.body.style.overflow = "";
      });
    });
  }

  // ---- Reveal on scroll ----
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && revealEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("visible");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("visible"); });
  }

  // ---- Animated counters ----
  var counters = document.querySelectorAll("[data-count]");
  if ("IntersectionObserver" in window && counters.length) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        cio.unobserve(e.target);
        var el = e.target;
        var target = parseInt(el.getAttribute("data-count"), 10) || 0;
        var suffix = el.getAttribute("data-suffix") || "";
        var start = null;
        var dur = 1400;
        function tick(ts) {
          if (!start) start = ts;
          var p = Math.min((ts - start) / dur, 1);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(target * eased).toLocaleString("ar-EG") + suffix;
          if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.4 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  // ---- Footer year ----
  var y = document.querySelector("[data-year]");
  if (y) y.textContent = new Date().getFullYear().toLocaleString("ar-EG", { useGrouping: false });

  // ---- Contact form (Formspree AJAX, mailto fallback) ----
  var form = document.getElementById("contact-form");
  if (form) {
    var status = document.getElementById("form-status");
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var endpoint = form.getAttribute("data-endpoint") || "";
      var data = new FormData(form);
      function show(cls, msg) {
        if (!status) return;
        status.className = "form-status " + cls;
        status.textContent = msg;
        status.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
      var btn = form.querySelector("button[type=submit]");
      if (btn) { btn.disabled = true; btn.style.opacity = ".6"; }
      function done() { if (btn) { btn.disabled = false; btn.style.opacity = ""; } }

      if (endpoint.indexOf("formspree.io") !== -1 && endpoint.indexOf("YOUR_FORM_ID") === -1) {
        fetch(endpoint, { method: "POST", body: data, headers: { Accept: "application/json" } })
          .then(function (res) {
            done();
            if (res.ok) {
              form.reset();
              show("ok", "تم إرسال رسالتك بنجاح، سأتواصل معك في أقرب وقت.");
            } else {
              show("err", "حدث خطأ أثناء الإرسال. جرّب مرة أخرى أو تواصل مباشرة عبر واتساب.");
            }
          })
          .catch(function () {
            done();
            show("err", "تعذّر الاتصال بالخادم. تحقق من الإنترنت أو تواصل مباشرة عبر واتساب.");
          });
      } else {
        // Fallback: open the visitor's mail app with the message prefilled.
        var name = (data.get("name") || "").toString();
        var email = (data.get("email") || "").toString();
        var phone = (data.get("phone") || "").toString();
        var service = (data.get("service") || "").toString();
        var message = (data.get("message") || "").toString();
        var body = "الاسم: " + name + "\nالبريد: " + email + "\nالهاتف: " + phone +
          "\nنوع الخدمة: " + service + "\n\n" + message;
        window.location.href = "mailto:mmahfouz355@gmail.com?subject=" +
          encodeURIComponent("طلب خدمة من الموقع — " + service) +
          "&body=" + encodeURIComponent(body);
        done();
        show("ok", "تم فتح تطبيق البريد لديك لإكمال الإرسال.");
      }
    });
  }
})();

/* Tap-to-enlarge for images inside articles. */
(function () {
  var wrap = null, imgEl = null, lastFocus = null;
  function build() {
    wrap = document.createElement("div");
    wrap.className = "lb";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-label", "عرض الصورة مكبّرة");
    wrap.hidden = true;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lb-close";
    btn.setAttribute("aria-label", "إغلاق");
    btn.textContent = "×";
    imgEl = document.createElement("img");
    imgEl.className = "lb-img";
    imgEl.alt = "";
    var cap = document.createElement("div");
    cap.className = "lb-cap";
    wrap.appendChild(btn);
    wrap.appendChild(imgEl);
    wrap.appendChild(cap);
    wrap.addEventListener("click", function (e) {
      if (e.target !== imgEl) close();
    });
    imgEl.addEventListener("click", close);
    document.body.appendChild(wrap);
  }
  function open(src, alt) {
    if (!wrap) build();
    lastFocus = document.activeElement;
    imgEl.src = src;
    imgEl.alt = alt || "";
    wrap.querySelector(".lb-cap").textContent = alt || "";
    wrap.hidden = false;
    document.documentElement.classList.add("lb-open");
    wrap.querySelector(".lb-close").focus();
  }
  function close() {
    if (!wrap || wrap.hidden) return;
    wrap.hidden = true;
    imgEl.removeAttribute("src");
    document.documentElement.classList.remove("lb-open");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || t.tagName !== "IMG" || !t.closest || !t.closest("#article-body")) return;
    if (t.closest("a")) return;
    e.preventDefault();
    open(t.currentSrc || t.src, t.getAttribute("alt"));
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") close();
  });
  // Mark article images as zoomable (cursor + a11y) once they exist.
  function mark() {
    var b = document.getElementById("article-body");
    if (!b) return;
    var imgs = b.querySelectorAll("img");
    for (var i = 0; i < imgs.length; i++) imgs[i].classList.add("zoomable");
  }
  mark();
  var host = document.getElementById("article-body");
  if (host && window.MutationObserver) new MutationObserver(mark).observe(host, { childList: true, subtree: true });
})();
