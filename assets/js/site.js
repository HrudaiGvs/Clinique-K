/* Clinique K — site behaviour (all pages). Plain JS, no dependencies. */
(function () {
  "use strict";
  window.__ck = 1;

  var doc = document, root = doc.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var BOOK = doc.getElementById("consultation") ? "#consultation" : (doc.getElementById("contact-us") ? "#contact-us" : "index.html#contact-us");

  try { localStorage.removeItem("color-theme"); } catch (e) {}
  root.classList.remove("dark");

  /* ================================================================ search index */
  var TREATMENTS = [
    ["Hair Transplant (FUE)", "hair-transplant-fue.html", "Hair", "fue graft hairline transplant baldness", "Precision graft placement for natural hairline restoration."],
    ["Hair Regrowth Therapies", "hair-regrowth-therapies.html", "Hair", "prp gfc thinning hair fall regrowth", "Growth factor and regenerative therapies for root health."],
    ["Scalp & Follicle Assessment", "scalp-follicle-assessment.html", "Hair", "trichoscopy scalp diagnosis hair loss", "Trichoscopic diagnostics to uncover root causes of hair loss."],
    ["Guided Post-Care & Maintenance", "hair-post-care-maintenance.html", "Hair", "aftercare graft density maintenance", "Personalized regimens to preserve graft survival and native density."],
    ["Anti-Aging Treatments", "anti-aging-treatments.html", "Face & Skin", "botox wrinkles fine lines ageing", "Fine line softening and youthful expression preservation."],
    ["Acne Scar Treatment", "acne-scar-treatment.html", "Face & Skin", "acne scars resurfacing collagen subcision", "Targeted resurfacing and collagen stimulation."],
    ["Pigmentation & Tone Correction", "pigmentation-tone-correction.html", "Face & Skin", "melasma dark spots tan peel", "Even complexion and blemish reduction."],
    ["Face Rejuvenation", "face-rejuvenation.html", "Face & Skin", "glow microneedling prp hydrafacial", "Hydrating glow and micro-needling therapies."],
    ["Facial Contouring", "facial-contouring.html", "Face & Skin", "fillers jawline cheeks chin", "Subtle jawline and cheek volume enhancement."],
    ["Lip Enhancement", "lip-enhancement.html", "Face & Skin", "lip filler volume symmetry", "Natural lip definition, hydration, and symmetry."],
    ["Smile Designing", "smile-designing.html", "Smile", "veneers smile makeover cosmetic dentistry", "Digital aesthetic planning, veneers, and symmetry correction."],
    ["Dental Implants", "dental-implants.html", "Smile", "missing tooth implant replacement", "Long-term tooth replacement restoring strong bite function."],
    ["Restorative Care & Alignment", "restorative-care-alignment.html", "Smile", "crowns bridges aligners braces orthodontics", "Crowns, bridges, bonding, and bite alignment."],
    ["Oral Health Foundation", "oral-health-foundation.html", "Smile", "cleaning gum care scaling dentist", "Deep cleaning, gum care, and preventive oral wellness."],
    ["Maxillofacial Surgery", "maxillofacial-surgery.html", "Surgery", "jaw surgery wisdom tooth", "Specialized jaw and facial structural procedures."],
    ["Facial Trauma Care & Reconstruction", "facial-trauma-reconstruction.html", "Surgery", "fracture injury reconstruction", "Post-traumatic assessment and reconstructive treatment planning."],
    ["Facial & Neck Procedures", "facial-neck-procedures.html", "Surgery", "neck jawline contour", "Surgical contour refinement for neck and jawline definition."],
    ["Minor Surgical Procedures", "minor-surgical-procedures.html", "Surgery", "mole skin tag cyst removal", "In-clinic removal of skin tags, mole evaluation, and cyst care."],
    ["Book a consultation", "index.html#contact-us", "Clinic", "appointment contact book call whatsapp", "Request an appointment, call or message on WhatsApp."],
    ["Before & after results", "index.html#results", "Clinic", "gallery before after results", "Cases from the clinic. Individual results vary."],
    ["About Dr. G. Kavyaswetha", "index.html#about-us", "Clinic", "doctor surgeon about", "Oral & Maxillofacial Surgeon (MDS), founder and lead surgeon."]
  ];

  /* ================================================================ header */
  var header = $("[data-header]");
  var lastY = window.scrollY, ticking = false;
  function onScroll() {
    var y = window.scrollY;
    if (header) {
      header.classList.toggle("is-scrolled", y > 8);
      var hide = y > 420 && y > lastY + 4 && !header.classList.contains("mega-open");
      if (hide) header.classList.add("is-hidden");
      else if (y < lastY - 4 || y < 420) header.classList.remove("is-hidden");
    }
    lastY = y;
    floatingActions(y);
    ticking = false;
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

  /* mega menu */
  var scrim = $("[data-mega-scrim]");
  var megaTimer = null, openKey = null;
  function openMega(key) {
    clearTimeout(megaTimer);
    if (openKey === key) return;
    $$("[data-mega-panel=\"" + key + "\"] img[data-src]").forEach(function (im) { im.src = im.getAttribute("data-src"); im.removeAttribute("data-src"); });
    $$("[data-mega-panel]").forEach(function (p) { p.classList.toggle("is-open", p.getAttribute("data-mega-panel") === key); });
    $$(".mega-trigger").forEach(function (b) { b.setAttribute("aria-expanded", b.getAttribute("data-mega") === key ? "true" : "false"); });
    if (scrim) scrim.classList.add("is-open");
    if (header) header.classList.add("mega-open");
    openKey = key;
  }
  function closeMega(delay) {
    clearTimeout(megaTimer);
    megaTimer = setTimeout(function () {
      $$("[data-mega-panel]").forEach(function (p) { p.classList.remove("is-open"); });
      $$(".mega-trigger").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
      if (scrim) scrim.classList.remove("is-open");
      if (header) header.classList.remove("mega-open");
      openKey = null;
    }, delay || 0);
  }
  $$(".mega-trigger").forEach(function (b) {
    var key = b.getAttribute("data-mega");
    b.addEventListener("mouseenter", function () { if (finePointer) openMega(key); });
    b.addEventListener("click", function () { if (openKey === key) closeMega(); else openMega(key); });
  });
  if (header) {
    header.addEventListener("mouseleave", function () { if (finePointer) closeMega(160); });
    $$("[data-mega-panel]").forEach(function (p) { p.addEventListener("mouseenter", function () { clearTimeout(megaTimer); }); });
    $$("nav a.nav-link", header).forEach(function (a) { a.addEventListener("mouseenter", function () { if (finePointer) closeMega(120); }); });
  }
  if (scrim) scrim.addEventListener("click", function () { closeMega(); });

  /* mobile menu */
  var menu = $("#mobileMenu"), openBtn = $("#openMobileMenu");
  function openMenu() { if (!menu) return; menu.classList.add("is-open"); doc.body.style.overflow = "hidden"; if (openBtn) openBtn.setAttribute("aria-expanded", "true"); }
  function closeMenu() { if (!menu) return; menu.classList.remove("is-open"); doc.body.style.overflow = ""; if (openBtn) openBtn.setAttribute("aria-expanded", "false"); }
  window.closeMobileMenu = closeMenu;
  if (openBtn) openBtn.addEventListener("click", openMenu);
  if ($("#closeMobileMenu")) $("#closeMobileMenu").addEventListener("click", closeMenu);
  $$("[data-close-menu]").forEach(function (el) { el.addEventListener("click", closeMenu); });
  $$(".mobile-accordion-toggle").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var sub = btn.nextElementSibling; if (!sub) return;
      var open = sub.classList.contains("hidden");
      sub.classList.toggle("hidden", !open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      var ic = btn.lastElementChild; if (ic) ic.classList.toggle("rotate-45", open);
    });
  });

  /* search: a full-width drawer from the top, laid out like a clinic directory */
  var overlay = $("#searchOverlay");
  var input = overlay ? $(".header-search-input", overlay) : null;
  var results = overlay ? $(".search-results", overlay) : null;
  var filters = overlay ? $(".search-filters", overlay) : null;
  var countEl = overlay ? $(".search-count", overlay) : null;
  var CATS = ["Face & Skin", "Hair", "Smile", "Surgery"], cat = "All", active = 0;
  var POPULAR = ["Hair transplant", "Botox", "Dental implants", "Acne scars", "PRP", "Pigmentation", "Smile makeover"];
  var POPULAR_MEN = ["Hair loss", "Hairline", "Jawline", "Wisdom tooth"];
  var ARROW = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>';
  function escHtml(s) { return s.replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function mark(t, q) {
    var i = q ? t.toLowerCase().indexOf(q) : -1;
    if (i < 0) return escHtml(t);
    return escHtml(t.slice(0, i)) + "<mark>" + escHtml(t.slice(i, i + q.length)) + "</mark>" + escHtml(t.slice(i + q.length));
  }
  function matches(t, words) { var h = (t[0] + " " + t[2] + " " + t[3] + " " + (t[4] || "")).toLowerCase(); return words.every(function (w) { return h.indexOf(w) > -1; }); }
  function renderFilters(words) {
    function hits(c) { return TREATMENTS.filter(function (t) { return (c === "All" || t[2] === c) && matches(t, words); }).length; }
    filters.innerHTML = ["All"].concat(CATS).map(function (c) {
      return '<button type="button" role="tab" class="search-tab" aria-selected="' + (c === cat) + '" data-cat="' + c + '">' + escHtml(c) + " <span>" + hits(c) + "</span></button>";
    }).join("");
  }
  function render() {
    var q = (input.value || "").trim().toLowerCase(), words = q.split(/\s+/).filter(Boolean);
    renderFilters(words);
    active = 0;
    if (!q && cat === "All") {
      // starting points instead of an empty list
      results.innerHTML =
        '<div class="grid gap-10 lg:grid-cols-12">' +
          '<div class="lg:col-span-4"><p class="label">Popular searches</p><div class="mt-4 flex flex-wrap gap-2">' +
            POPULAR.map(function (p) { return '<button type="button" class="search-chip" data-q="' + escHtml(p) + '">' + escHtml(p) + "</button>"; }).join("") +
          '</div><p class="label mt-7">Popular with men</p><div class="mt-4 flex flex-wrap gap-2">' +
            POPULAR_MEN.map(function (p) { return '<button type="button" class="search-chip" data-q="' + escHtml(p) + '">' + escHtml(p) + "</button>"; }).join("") +
          "</div></div>" +
          '<div class="lg:col-span-5"><p class="label">Browse by discipline</p><ul class="mt-3 border-b border-ink/10">' +
            CATS.map(function (c) {
              var n = TREATMENTS.filter(function (t) { return t[2] === c; }).length;
              return '<li><button type="button" class="search-disc group flex w-full items-center justify-between border-t border-ink/10 py-3.5 text-left" data-cat="' + c + '"><span class="font-display text-[1.5rem] leading-none transition-colors group-hover:text-moss">' + escHtml(c) + '</span><span class="flex items-center gap-3 text-[14px] text-muted">' + n + ' treatments <span class="text-moss">' + ARROW + "</span></span></button></li>";
            }).join("") +
          "</ul></div>" +
          '<div class="lg:col-span-3"><div class="rounded-[12px] bg-paper p-5"><p class="label">Not sure where to start?</p><p class="mt-3 text-[16px] leading-snug text-ink-2">Talk to the clinic. Every treatment starts with a consultation.</p>' +
            '<div class="mt-4 flex flex-col gap-2"><a class="btn-moss w-full" href="' + BOOK + '">Book a consultation</a><a class="btn-line w-full" href="tel:+918374623067">Call +91 83746 23067</a></div></div></div>' +
        "</div>";
      if (countEl) countEl.textContent = TREATMENTS.filter(function (t) { return t[2] !== "Clinic"; }).length + " treatments";
      return;
    }
    var list = TREATMENTS.filter(function (t) { return (cat === "All" || t[2] === cat) && matches(t, words); });
    if (countEl) countEl.textContent = list.length + (list.length === 1 ? " result" : " results");
    if (!list.length) {
      results.innerHTML = '<div class="border-t border-ink/10 py-10"><p class="font-display text-[1.6rem] leading-tight">Nothing matches &ldquo;' + escHtml(q) + '&rdquo;.</p><p class="mt-2 text-muted">Try another word, or <a class="link-u font-semibold text-moss" href="' + BOOK + '">ask the doctor directly</a>.</p></div>';
      return;
    }
    results.innerHTML = '<ol class="border-b border-ink/10">' + list.map(function (t, i) {
      return '<li><a href="' + t[1] + '" class="search-result group grid grid-cols-[2.5rem_1fr_auto] items-baseline gap-x-4 border-t border-ink/10 px-2 py-4 sm:grid-cols-[3.5rem_1fr_auto]' + (i === 0 ? " is-active" : "") + '" role="option">' +
        '<span class="label-num">' + ("0" + (i + 1)).slice(-2) + "</span>" +
        '<span><span class="block text-[18px] font-semibold text-ink sm:text-[19px]">' + mark(t[0], q) + "</span>" + (t[4] ? '<span class="mt-0.5 block text-[15px] text-muted">' + escHtml(t[4]) + "</span>" : "") + "</span>" +
        '<span class="flex items-center gap-3"><span class="label hidden sm:inline">' + escHtml(t[2]) + '</span><span class="text-[16px] text-moss transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">' + ARROW + "</span></span></a></li>";
    }).join("") + "</ol>";
  }
  function setActive(i) {
    var items = $$(".search-result", results); if (!items.length) return;
    items[active].classList.remove("is-active");
    active = (i + items.length) % items.length;
    items[active].classList.add("is-active"); items[active].scrollIntoView({ block: "nearest" });
  }
  function openSearch() {
    if (!overlay) return;
    closeMega(); overlay.classList.remove("hidden"); doc.body.style.overflow = "hidden";
    cat = "All"; render();
    requestAnimationFrame(function () { overlay.classList.add("is-open"); });
    setTimeout(function () { input.focus(); }, 60);
  }
  function closeSearch() {
    if (!overlay || overlay.classList.contains("hidden")) return;
    overlay.classList.remove("is-open"); doc.body.style.overflow = "";
    setTimeout(function () { overlay.classList.add("hidden"); }, reduceMotion ? 0 : 320);
  }
  $$(".header-search-toggle").forEach(function (b) { b.addEventListener("click", openSearch); });
  $$("[data-close-search]").forEach(function (b) { b.addEventListener("click", closeSearch); });
  if (input) {
    if (window.innerWidth < 640) input.placeholder = "Search treatments";
    input.addEventListener("input", render);
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setActive(active + (e.key === "ArrowDown" ? 1 : -1)); }
      else if (e.key === "Enter") { var it = $$(".search-result", results)[active]; if (it) { e.preventDefault(); closeSearch(); location.href = it.getAttribute("href"); } }
    });
    filters.addEventListener("click", function (e) { var b = e.target.closest("[data-cat]"); if (!b) return; cat = b.getAttribute("data-cat"); render(); input.focus(); });
    results.addEventListener("click", function (e) {
      var chip = e.target.closest("[data-q]"), disc = e.target.closest(".search-disc");
      if (chip) { input.value = chip.getAttribute("data-q"); render(); input.focus(); return; }
      if (disc) { cat = disc.getAttribute("data-cat"); render(); input.focus(); return; }
      if (e.target.closest("a")) closeSearch();
    });
  }
  doc.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeSearch(); closeMenu(); closeMega(); }
    if (e.key === "/" && overlay && !/input|textarea|select/i.test(e.target.tagName || "")) { e.preventDefault(); openSearch(); }
  });

  /* ================================================================ reveal */
  if (!$("[data-auto-reveal-off]")) {
    var vh = window.innerHeight;
    $$("main section:not([data-svc-hero]) .compact-container > *, main section:not([data-svc-hero]) .grid > *").forEach(function (el) {
      if (el.hasAttribute("data-reveal") || el.closest("[data-reveal]") || el.closest("form")) return;
      if (el.getBoundingClientRect().top < vh * 0.9) return;
      el.setAttribute("data-reveal", "");
      var i = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.style.setProperty("--d", Math.min(i, 4) * 70 + "ms");
    });
  }
  var targets = $$("[data-reveal], .img-reveal, [data-count], h1 .line-mask");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var watched = new Map();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        (watched.get(en.target) || []).forEach(function (el) { el.classList.add("is-in"); if (el.hasAttribute("data-count")) countUp(el); });
        io.unobserve(en.target);
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.01 });
    targets.forEach(function (el) {
      var t = el.classList.contains("img-reveal") ? el.parentElement : (el.classList.contains("line-mask") ? el.closest("h1") : el);
      if (!watched.has(t)) watched.set(t, []);
      watched.get(t).push(el.classList.contains("line-mask") ? t : el);
      io.observe(t);
    });
  } else {
    targets.forEach(function (el) { el.classList.add("is-in"); });
    $$("h1").forEach(function (h) { h.classList.add("is-in"); });
  }
  function countUp(el) {
    var target = parseFloat(el.getAttribute("data-count")) || 0, suffix = el.getAttribute("data-suffix") || "", t0 = null;
    (function step(ts) { if (!t0) t0 = ts; var p = Math.min(1, (ts - t0) / 1400); el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + suffix; if (p < 1) requestAnimationFrame(step); })(performance.now());
  }

  /* ================================================================ treatments index */
  var rows = $$(".disc-row");
  rows.forEach(function (row) {
    var head = $(".row-head", row);
    head.addEventListener("click", function () {
      var open = !row.classList.contains("is-open");
      rows.forEach(function (r) { r.classList.remove("is-open"); $(".row-head", r).setAttribute("aria-expanded", "false"); });
      if (open) { row.classList.add("is-open"); head.setAttribute("aria-expanded", "true"); }
    });
  });
  var preview = $(".cursor-preview");
  if (preview && finePointer && !reduceMotion) {
    var imgs = {}, px = 0, py = 0, cx = 0, cy = 0, on = false, raf = null;
    function show(src) {
      if (!src) return;
      if (!imgs[src]) { var im = new Image(); im.src = src; im.alt = ""; preview.appendChild(im); imgs[src] = im; }
      Object.keys(imgs).forEach(function (k) { imgs[k].classList.toggle("is-on", k === src); });
      preview.classList.add("is-on"); on = true; loop();
    }
    function hide() { preview.classList.remove("is-on"); on = false; }
    function loop() {
      if (raf) return;
      raf = requestAnimationFrame(function tick() {
        cx += (px - cx) * 0.14; cy += (py - cy) * 0.14;
        preview.style.transform = "translate3d(" + (cx + 40) + "px," + (cy - 170) + "px,0) scale(" + (on ? 1 : 0.85) + ")";
        if (on || Math.abs(px - cx) > 0.5) raf = requestAnimationFrame(tick); else raf = null;
      });
    }
    var list = $("[data-treatments]");
    if (list) {
      list.addEventListener("mousemove", function (e) {
        px = e.clientX; py = e.clientY;
        var link = e.target.closest("a[data-preview]");
        var row = e.target.closest(".disc-row");
        if (link) show(link.getAttribute("data-preview"));
        else if (row && e.target.closest(".row-head")) show(row.getAttribute("data-preview"));
        else hide();
      });
      list.addEventListener("mouseleave", hide);
      cx = px; cy = py;
    }
    // page transition: the preview under the cursor grows into the treatment page's hero image
    window.addEventListener("pageswap", function (e) {
      var im = on && e.viewTransition ? $("img.is-on", preview) : null;
      if (im) im.style.viewTransitionName = "svc-hero-img";
    });
    window.addEventListener("pageshow", function () { $$("img", preview).forEach(function (im) { im.style.viewTransitionName = ""; }); });
  }

  /* ================================================================ treatments: by concern / by discipline */
  $$("[data-views]").forEach(function (seg) {
    var scope = seg.closest("section") || doc, btns = $$("[data-view]", seg);
    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        var v = b.getAttribute("data-view");
        seg.setAttribute("data-active", v);
        btns.forEach(function (x) { var on = x === b; x.setAttribute("aria-selected", on ? "true" : "false"); x.setAttribute("aria-pressed", on ? "true" : "false"); });
        $$("[data-view-panel]", scope).forEach(function (p) { p.classList.toggle("view-hidden", p.getAttribute("data-view-panel") !== v); });
      });
    });
  });

  /* ================================================================ face map */
  $$("[data-facemap]").forEach(function (fm) {
    var face = $(".face", fm), tabs = $$("[data-zone-tab]", fm), spots = $$("[data-zone-spot]", fm);
    var panels = $$("[data-zone-panel]", fm), hls = $$("[data-hl]", fm), current = fm.getAttribute("data-zone");
    var sexSeg = $("[data-sex-seg]", fm);
    function setSex(sx) {
      face.setAttribute("data-sex", sx);
      if (!sexSeg) return;
      sexSeg.setAttribute("data-active", sx);
      $$("[data-sex]", sexSeg).forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-sex") === sx ? "true" : "false"); });
    }
    if (sexSeg) {
      setSex(Math.random() < 0.5 ? "her" : "him");
      $$("[data-sex]", sexSeg).forEach(function (b) { b.addEventListener("click", function () { setSex(b.getAttribute("data-sex")); }); });
    }
    function light(k) {
      hls.forEach(function (h) { h.classList.toggle("is-on", h.getAttribute("data-hl") === k); });
      spots.forEach(function (s) { s.classList.toggle("is-on", s.getAttribute("data-zone-spot") === k); });
    }
    function select(k, focus) {
      current = k; fm.setAttribute("data-zone", k); light(k);
      tabs.forEach(function (t) { var on = t.getAttribute("data-zone-tab") === k; t.setAttribute("aria-selected", on ? "true" : "false"); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
      panels.forEach(function (p) { p.classList.toggle("is-active", p.getAttribute("data-zone-panel") === k); });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(t.getAttribute("data-zone-tab")); });
      t.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : (e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0);
        if (!d) return; e.preventDefault();
        select(tabs[(i + d + tabs.length) % tabs.length].getAttribute("data-zone-tab"), true);
      });
      if (finePointer) { t.addEventListener("mouseenter", function () { light(t.getAttribute("data-zone-tab")); }); t.addEventListener("mouseleave", function () { light(current); }); }
    });
    spots.forEach(function (s) {
      s.addEventListener("click", function () { select(s.getAttribute("data-zone-spot")); });
      if (finePointer) { s.addEventListener("mouseenter", function () { light(s.getAttribute("data-zone-spot")); }); s.addEventListener("mouseleave", function () { light(current); }); }
    });
    select(current);
    // draw the face the first time it's on screen; once the points are in, hover feels instant
    function draw() { face.classList.add("is-drawn"); setTimeout(function () { face.classList.add("is-settled"); }, reduceMotion ? 0 : 3000); }
    if ("IntersectionObserver" in window && !reduceMotion) {
      new IntersectionObserver(function (en, obs) { if (en[0].isIntersecting) { obs.disconnect(); draw(); } }, { threshold: 0.35 }).observe(face);
    } else draw();
    // 3D bust: load the viewer (Three.js, ~150 KB gzipped) only as the section approaches, and only where
    // WebGL works and the visitor isn't saving data. Otherwise the still render stays.
    var bustSrc = face.getAttribute("data-bust-src");
    function canWebGL() { try { var c = doc.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); } catch (e) { return false; } }
    function loadBust() {
      if (window.CKFacemap3D) return window.CKFacemap3D.mount(face).catch(function () {});
      var s = doc.createElement("script");
      s.src = bustSrc; s.async = true;
      s.onload = function () { if (window.CKFacemap3D) window.CKFacemap3D.mount(face).catch(function () {}); };
      doc.head.appendChild(s);
    }
    if (bustSrc && !(navigator.connection && navigator.connection.saveData) && canWebGL()) {
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (en, obs) { if (en[0].isIntersecting) { obs.disconnect(); loadBust(); } }, { rootMargin: "600px 0px" }).observe(face);
      } else loadBust();
    }
  });

  /* ================================================================ before / after */
  // one slider per [data-ba-wrap] (homepage results, and treatment pages with their own cases)
  $$("[data-ba]").forEach(function (ba) {
    var wrap = ba.closest("[data-ba-wrap]") || doc;
    var bImg = $(".before", ba), aImg = $(".after", ba);
    var cases = $$(".case-btn", wrap), cur = 0, dragging = false;
    function setX(pct) { pct = Math.max(0, Math.min(100, pct)); ba.style.setProperty("--x", pct + "%"); ba.setAttribute("aria-valuenow", Math.round(pct)); }
    function fromEvent(e) { var r = ba.getBoundingClientRect(); setX(((e.clientX - r.left) / r.width) * 100); }
    ba.addEventListener("pointerdown", function (e) { dragging = true; ba.setPointerCapture(e.pointerId); fromEvent(e); });
    ba.addEventListener("pointermove", function (e) { if (dragging) fromEvent(e); });
    ba.addEventListener("pointerup", function () { dragging = false; });
    ba.addEventListener("pointercancel", function () { dragging = false; });
    ba.addEventListener("keydown", function (e) {
      var v = parseFloat(ba.getAttribute("aria-valuenow")) || 50;
      if (e.key === "ArrowLeft") { setX(v - 5); e.preventDefault(); }
      if (e.key === "ArrowRight") { setX(v + 5); e.preventDefault(); }
    });
    function select(i) {
      if (!cases.length) return;
      cur = (i + cases.length) % cases.length;
      var b = cases[cur], n = b.getAttribute("data-case"), r = b.getAttribute("data-ratio").split("/");
      cases.forEach(function (c, k) { c.setAttribute("aria-selected", k === cur ? "true" : "false"); });
      ba.style.opacity = "0";
      setTimeout(function () {
        bImg.src = "assets/img/ba/case-" + n + "-before.webp";
        aImg.src = "assets/img/ba/case-" + n + "-after.webp";
        ba.style.aspectRatio = b.getAttribute("data-ratio");
        ba.style.maxWidth = parseFloat(r[0]) < parseFloat(r[1]) ? "26rem" : "";
        setX(50);
        ba.style.opacity = "1";
      }, 220);
      var num = $("[data-ba-num]", wrap), lab = $("[data-ba-label]", wrap);
      if (num) num.textContent = "Case " + ("0" + n).slice(-2);
      if (lab) lab.textContent = b.getAttribute("data-label");
    }
    ba.style.transition = "opacity .25s ease";
    cases.forEach(function (c, i) { c.addEventListener("click", function () { select(i); }); });
    var prevB = $("[data-ba-prev]", wrap), nextB = $("[data-ba-next]", wrap);
    if (prevB) prevB.addEventListener("click", function () { select(cur - 1); });
    if (nextB) nextB.addEventListener("click", function () { select(cur + 1); });
    // preload remaining pairs once the section is near
    if (cases.length > 1 && "IntersectionObserver" in window) {
      new IntersectionObserver(function (en, obs) {
        if (!en[0].isIntersecting) return;
        cases.forEach(function (c) { var n = c.getAttribute("data-case"); new Image().src = "assets/img/ba/case-" + n + "-before.webp"; new Image().src = "assets/img/ba/case-" + n + "-after.webp"; });
        obs.disconnect();
      }, { rootMargin: "400px" }).observe(ba);
    }
    // a gentle demo sweep the first time it's seen
    if (!reduceMotion && "IntersectionObserver" in window) {
      new IntersectionObserver(function (en, obs) {
        if (!en[0].isIntersecting) return; obs.disconnect();
        var t0 = performance.now();
        (function sweep(t) { var k = (t - t0) / 1600; if (k > 1 || dragging) return; setX(50 + Math.sin(k * Math.PI * 2) * 18); requestAnimationFrame(sweep); })(t0);
      }, { threshold: 0.6 }).observe(ba);
    }
  });

  /* ================================================================ testimonials */
  var qWrap = $("[data-quotes]");
  if (qWrap) {
    var slides = $$(".quote-slide", qWrap), qi = 0, qTimer = null, DUR = 7000;
    var bar = $(".q-progress", qWrap), count = $("[data-q-count]", qWrap);
    function go(i) {
      slides[qi].classList.remove("is-active");
      qi = (i + slides.length) % slides.length;
      slides[qi].classList.add("is-active");
      count.textContent = ("0" + (qi + 1)).slice(-2) + " / " + ("0" + slides.length).slice(-2);
      restart();
    }
    function restart() {
      clearTimeout(qTimer);
      bar.classList.remove("is-running"); void bar.offsetWidth;
      if (reduceMotion) return;
      bar.style.setProperty("--dur", DUR + "ms"); bar.classList.add("is-running");
      qTimer = setTimeout(function () { go(qi + 1); }, DUR);
    }
    $("[data-q-prev]", qWrap).addEventListener("click", function () { go(qi - 1); });
    $("[data-q-next]", qWrap).addEventListener("click", function () { go(qi + 1); });
    qWrap.addEventListener("mouseenter", function () { clearTimeout(qTimer); bar.classList.remove("is-running"); });
    qWrap.addEventListener("mouseleave", restart);
    restart();
  }

  /* ================================================================ FAQ (treatment pages) */
  $$(".faq-toggle").forEach(function (btn) {
    btn.setAttribute("aria-expanded", "false");
    btn.addEventListener("click", function () {
      var a = btn.nextElementSibling, ic = btn.querySelector("i"); if (!a) return;
      var open = a.classList.contains("hidden");
      a.classList.toggle("hidden", !open); btn.setAttribute("aria-expanded", open ? "true" : "false");
      if (ic) ic.classList.toggle("rotate-180", open);
    });
  });

  /* ================================================================ floating mobile actions */
  var mobileCta = $(".mobile-cta");
  function floatingActions(y) {
    if (!mobileCta) return;
    var show = y > window.innerHeight * 0.6;
    var f = $("#appointmentForm"); if (f) { var r = f.getBoundingClientRect(); if (r.top < window.innerHeight && r.bottom > 0) show = false; }
    var ft = $("footer"); if (ft && ft.getBoundingClientRect().top < window.innerHeight) show = false;
    mobileCta.classList.toggle("is-visible", show);
  }

  /* ================================================================ appointment form */
  (function () {
    var form = $("#appointmentForm"); if (!form) return;
    var btn = $("#submitBtn"), thanks = $("#thankYouPanel"), again = $("#submitAnotherBtn"), msg = $("#responseMessage");
    var F = ["full_name", "phone_number", "email", "service", "message"];
    function err(id, m) { var e = doc.getElementById("error_" + id), f = doc.getElementById(id); if (e) { e.textContent = m; e.classList.remove("hidden"); } if (f) { f.classList.add("border-red-400"); f.setAttribute("aria-invalid", "true"); } }
    function clear() { F.forEach(function (id) { var e = doc.getElementById("error_" + id), f = doc.getElementById(id); if (e) { e.textContent = ""; e.classList.add("hidden"); } if (f) { f.classList.remove("border-red-400"); f.removeAttribute("aria-invalid"); } }); }
    function say(m, ok) { if (!msg) return; msg.textContent = m; msg.className = "rounded-lg border p-4 text-[15px] " + (ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-800"); }
    function done() { form.reset(); if (thanks) { form.classList.add("hidden"); thanks.classList.remove("hidden"); thanks.scrollIntoView({ behavior: "smooth", block: "center" }); } else say("Thank you! Your consultation request has been received. We will contact you shortly.", true); }
    if (again && thanks) again.addEventListener("click", function () { thanks.classList.add("hidden"); form.classList.remove("hidden"); clear(); if (msg) msg.classList.add("hidden"); });
    form.addEventListener("submit", function (e) {
      e.preventDefault(); clear(); if (msg) msg.classList.add("hidden");
      var v = {}; F.forEach(function (id) { var el = form.elements[id]; v[id] = el ? String(el.value || "").trim() : ""; });
      var ok = true;
      if (!v.full_name) { err("full_name", "Please enter your full name."); ok = false; }
      if (!v.phone_number) { err("phone_number", "Please enter your phone number."); ok = false; }
      else if (!/^[0-9+\-\s()]{7,20}$/.test(v.phone_number)) { err("phone_number", "Please enter a valid phone number."); ok = false; }
      if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) { err("email", "Please enter a valid email address."); ok = false; }
      if (!v.service) { err("service", "Please select a service."); ok = false; }
      if (!ok) { var first = $("[aria-invalid='true']", form); if (first) first.focus(); return; }
      var label = btn ? btn.innerHTML : "";
      if (btn) { btn.disabled = true; btn.textContent = "Sending…"; }
      fetch("process_form.php", { method: "POST", body: new FormData(form), headers: { "X-Requested-With": "XMLHttpRequest" } })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d && (d.success === true || d.status === "success")) done();
          else { if (d && d.errors) Object.keys(d.errors).forEach(function (k) { err(k, d.errors[k]); }); say((d && d.message) || "We could not submit your request. Please try again or call us.", false); }
        })
        .catch(function () { say("We could not send your request right now. Please call +91 83746 23067 or message us on WhatsApp.", false); })
        .then(function () { if (btn) { btn.disabled = false; btn.innerHTML = label; } });
    });
  })();

  /* ================================================================ scroll breeze (botanical sprigs) */
  // Hand-composed-looking sprigs grow in from the page edges behind each section. At rest they are
  // completely still, like printed artwork. Scrolling makes a "breeze": stems bend against the
  // scroll and spring back, side branches follow a beat later, olive clusters turn, and fast
  // scrolling shakes a few leaves loose. Olive and eucalyptus keep it neutral rather than floral. Stems are Euler spirals (curvature grows along the length), the
  // curve a fern frond unrolls in, drawn as tapered filled shapes.
  // Performance: every moving part (sprig, branch, blossom) is its own small layer moved only by
  // CSS transforms, so the breeze never repaints anything.
  (function () {
    var main = $("main");
    if (!main || !doc.createElementNS) return;
    var box = doc.createElement("div"), BOX = 760, OX = 40, OY = 380;
    box.className = "vine";
    box.setAttribute("aria-hidden", "true");
    box.innerHTML = '<svg width="0" height="0" style="position:absolute"><defs>' +
      '<linearGradient id="vine-stem" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a9c19f"/><stop offset="1" stop-color="#d2dfcc"/></linearGradient>' +
      '<linearGradient id="vine-leaf" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#bccfb3"/><stop offset="1" stop-color="#e6ede2"/></linearGradient>' +
      '<radialGradient id="vine-petal" cx="50%" cy="85%" r="90%"><stop offset="0" stop-color="#e9cdbd"/><stop offset="1" stop-color="#faf1eb"/></radialGradient>' +
      '<radialGradient id="vine-petal2" cx="50%" cy="85%" r="90%"><stop offset="0" stop-color="#e0d0b4"/><stop offset="1" stop-color="#f8f3ea"/></radialGradient>' +
      "</defs></svg>";
    main.appendChild(box);
    var sprigs = [], petals = [], raf = null, lastY = window.pageYOffset, vel = 0, lastSpawn = 0;

    function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    function f1(n) { return Math.round(n * 10) / 10; }
    function tr(x, y, a, s) { return "translate(" + f1(x) + " " + f1(y) + ")" + (a ? " rotate(" + a.toFixed(2) + ")" : "") + (s ? " scale(" + s + ")" : ""); }

    // Euler spiral from (0,0) heading `h` (radians): curvature grows linearly, `turn` = total bend.
    function spiral(len, h, turn) {
      var pts = [], x = 0, y = 0, ds = 4, n = Math.ceil(len / ds), c = turn / (len * len);
      for (var i = 0; i <= n; i++) {
        var s = i * ds, th = h + c * s * s;
        pts.push({ x: x, y: y, th: th });
        x += Math.cos(th) * ds; y += Math.sin(th) * ds;
      }
      return pts;
    }
    // a tapered, filled outline around the spine (thick at the base, fine at the tip)
    function tapered(pts, w0, w1) {
      var L = [], Rr = [], n = pts.length - 1;
      pts.forEach(function (p, i) {
        var w = (w0 + (w1 - w0) * Math.pow(i / n, 0.8)) / 2, nx = -Math.sin(p.th), ny = Math.cos(p.th);
        L.push(f1(p.x + nx * w) + " " + f1(p.y + ny * w));
        Rr.push(f1(p.x - nx * w) + " " + f1(p.y - ny * w));
      });
      return "M" + L.join(" L") + " L" + Rr.reverse().join(" L") + "Z";
    }

    // olive leaf (long, narrow), eucalyptus coin leaf, olive fruit
    var LEAF = '<path class="leaf" d="M0 0C9-6 26-8 42-2C27 4 10 5 0 0Z"/><path class="vein" d="M2 0Q20-2 39-2"/>';
    var COIN = '<path class="vein" d="M0 0L8 0"/><ellipse class="leaf coin" cx="17" cy="0" rx="10" ry="9"/><path class="vein" d="M8 0L25 0"/>';
    var BUD = '<path class="vein" d="M0 0Q6-1 11-2"/><ellipse class="olive" cx="17" cy="-2" rx="7" ry="5.2"/><ellipse class="olive-hi" cx="15" cy="-4" rx="2" ry="1.2"/>';
    // a small cluster of olives with two leaves (turns with the scroll like a seed head)
    function flowerSVG(alt) {
      return '<path class="leaf" transform="rotate(' + (alt ? -40 : -20) + ')" d="M0 0C7-5 19-6 26-1C18 3 7 3 0 0Z"/>' +
        '<path class="leaf" transform="rotate(' + (alt ? 150 : 190) + ')" d="M0 0C7-5 19-6 26-1C18 3 7 3 0 0Z"/>' +
        '<ellipse class="olive" cx="-5" cy="-3" rx="6" ry="7.5" transform="rotate(-25 -5 -3)"/><ellipse class="olive" cx="6" cy="-5" rx="6" ry="7.5" transform="rotate(20 6 -5)"/><ellipse class="olive" cx="1" cy="7" rx="6" ry="7.5"/>' +
        '<ellipse class="olive-hi" cx="-7" cy="-6" rx="2" ry="1.2"/><ellipse class="olive-hi" cx="4" cy="-8" rx="2" ry="1.2"/><ellipse class="olive-hi" cx="-1" cy="4" rx="2" ry="1.2"/>';
    }
    // a blossom as its own tiny layer, centred on (x, y) of its parent
    function bloomHTML(b) {
      var r = Math.ceil(26 * b.s);
      return '<div class="bloom" style="left:' + f1(b.x) + "px;top:" + f1(b.y) + 'px"><svg width="' + 2 * r + '" height="' + 2 * r + '" viewBox="-26 -26 52 52" style="left:' + (-r) + "px;top:" + (-r) + 'px">' + flowerSVG(b.alt) + "</svg></div>";
    }

    // one sprig in local coordinates: origin at the page edge, growing to the right (+x)
    function makeSprig(R, mobile, down) {
      var base = [], branches = [], blooms = [], src = [];
      var L = (mobile ? 230 : 360) + R() * (mobile ? 60 : 110), h0 = (8 + R() * 18) * Math.PI / 180, dir = down || R() < 0.5 ? 1 : -1;
      var spine = spiral(L, dir > 0 ? h0 : -h0, dir * (1.7 + R() * 0.5) * Math.PI);
      base.push('<path class="stem" d="' + tapered(spine, mobile ? 9 : 13, 1.2) + '"/>');
      for (var s = 26, side = 1; s < L * 0.72; s += 30 + R() * 16, side = -side) {
        var p = spine[Math.round(s / 4)], k = 1 - s / L;
        base.push('<g transform="' + tr(p.x, p.y, p.th * 180 / Math.PI + side * (50 + R() * 18), ((0.75 + k * 0.9) * (0.9 + R() * 0.3)).toFixed(2)) + '">' + LEAF + "</g>");
      }
      [0.26 + R() * 0.06, 0.45 + R() * 0.06, 0.62 + R() * 0.06].forEach(function (f, bi) {
        var p = spine[Math.round(f * L / 4)], bside = bi % 2 ? 1 : -1, type = bi === 1 ? "flower" : (R() < 0.6 ? "curl" : "flower");
        var bl = L * (type === "curl" ? 0.32 : 0.36) * (0.8 + R() * 0.4), bh = p.th + bside * (0.6 + R() * 0.4);
        var bturn = type === "curl" ? -bside * (1.8 + R() * 0.5) * Math.PI : bside * 0.25 * Math.PI;
        var bs = spiral(bl, bh, bturn), inner = ['<path class="stem" d="' + tapered(bs, mobile ? 4.5 : 6, 1) + '"/>'], tip = bs[bs.length - 1], bb = [];
        if (type === "flower") {
          var big = (mobile ? 1.15 : 1.5) * (0.9 + R() * 0.4), mid = bs[Math.round(bs.length * 0.55)];
          inner.push('<g transform="' + tr(mid.x, mid.y, mid.th * 180 / Math.PI - bside * 55, "1.05") + '">' + LEAF + "</g>");
          if (R() < 0.6) { var q = bs[Math.round(bs.length * 0.75)]; inner.push('<g transform="' + tr(q.x, q.y, q.th * 180 / Math.PI + bside * 40, "1.1") + '">' + BUD + "</g>"); }
          bb.push({ x: tip.x, y: tip.y, s: big, alt: R() < 0.4 });
          src.push({ x: p.x + tip.x, y: p.y + tip.y });
        } else {
          // eucalyptus coins along the curling branch
          [0.2, 0.42, 0.62].forEach(function (f, ci) {
            var lm = bs[Math.round(bs.length * f)];
            inner.push('<g transform="' + tr(lm.x, lm.y, lm.th * 180 / Math.PI + (ci % 2 ? -1 : 1) * bside * 55, (1 - ci * 0.18).toFixed(2)) + '">' + COIN + "</g>");
          });
        }
        var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        bs.forEach(function (pt) { x0 = Math.min(x0, pt.x); y0 = Math.min(y0, pt.y); x1 = Math.max(x1, pt.x); y1 = Math.max(y1, pt.y); });
        var m = 46;
        branches.push({ x: p.x, y: p.y, inner: inner.join(""), vb: [Math.floor(x0 - m), Math.floor(y0 - m), Math.ceil(x1 - x0 + 2 * m), Math.ceil(y1 - y0 + 2 * m)], gain: 1.25 + R() * 0.5, blooms: bb });
      });
      var fp = spine[Math.round(L * 0.36 / 4)];
      blooms.push({ x: fp.x, y: fp.y - 2, s: (mobile ? 1.1 : 1.65) * (0.9 + R() * 0.3), alt: R() < 0.5 });
      src.push({ x: fp.x, y: fp.y });
      var bp = spine[Math.round(L * 0.53 / 4)];
      base.push('<g transform="' + tr(bp.x + 8, bp.y + 10) + '"><circle class="berry" r="3.4"/><circle class="berry" cx="7" cy="3" r="2.8"/><circle class="berry" cx="2" cy="8" r="2.3"/></g>');
      return { base: base.join(""), branches: branches, blooms: blooms, src: src };
    }

    function build() {
      var W = main.clientWidth, H = main.offsetHeight, mobile = W < 640, R = rng(location.pathname.length * 7919 + 29);
      if (W < 50 || H < 200) return;
      box.style.height = H + "px";
      var sy = window.pageYOffset, mt = main.getBoundingClientRect().top + sy, anchors = [];
      $$("main > section:not(.art-band)").forEach(function (sec, i) {
        var r = sec.getBoundingClientRect(), top = r.top + sy - mt, hgt = r.height;
        if (hgt < 260) return;
        var side = i % 2 ? -1 : 1;
        // the hero sprig sits lower so the opening composition is fully on screen
        anchors.push({ y: top + (i === 0 ? hgt * 0.42 : Math.max(50, Math.min(220, hgt * 0.16))), side: side });
        if (hgt > 950) anchors.push({ y: top + hgt * 0.62, side: -side });
      });
      var html = [], specs = anchors.map(function (an) { return { an: an, sp: makeSprig(R, mobile, an.y < 420) }; });
      specs.forEach(function (o) {
        var an = o.an, sp = o.sp, x = an.side > 0 ? 0 : W;
        html.push('<div class="sprig" style="left:' + f1(x - OX) + "px;top:" + f1(an.y - OY) + "px;width:" + BOX + "px;height:" + BOX + 'px">' +
          '<svg width="' + BOX + '" height="' + BOX + '" viewBox="' + (-OX) + " " + (-OY) + " " + BOX + " " + BOX + '">' + sp.base + "</svg>" +
          sp.branches.map(function (b) {
            return '<div class="branch" style="left:' + f1(OX + b.x) + "px;top:" + f1(OY + b.y) + 'px">' +
              '<svg width="' + b.vb[2] + '" height="' + b.vb[3] + '" viewBox="' + b.vb.join(" ") + '" style="left:' + b.vb[0] + "px;top:" + b.vb[1] + 'px">' + b.inner + "</svg>" +
              b.blooms.map(bloomHTML).join("") + "</div>";
          }).join("") +
          sp.blooms.map(function (b) { return bloomHTML({ x: OX + b.x, y: OY + b.y, s: b.s, alt: b.alt }); }).join("") +
          "</div>");
      });
      $$(".sprig, .vine-petal", box).forEach(function (el) { el.remove(); });
      box.insertAdjacentHTML("beforeend", html.join(""));
      var els = $$(".sprig", box);
      sprigs = specs.map(function (o, i) {
        var el = els[i];
        return {
          el: el, y: o.an.y, x: o.an.side > 0 ? 0 : W, side: o.an.side, src: o.sp.src,
          branches: $$(".branch", el).map(function (b, j) { return { el: b, gain: o.sp.branches[j].gain }; }),
          blooms: $$(".bloom", el).map(function (b) { return { el: b, dir: R() < 0.5 ? 1 : -1, off: R() * 72 }; }),
          a: 0, va: 0, b: 0, vb: 0, k: 0.05 + R() * 0.02
        };
      });
      petals = [];
      settle();
    }

    // apply the current spring state; transforms only, so nothing repaints
    function render(sy, all) {
      var vh = window.innerHeight, mt = main.getBoundingClientRect().top + sy;
      sprigs.forEach(function (sp) {
        var screenY = sp.y + mt - sy;
        if (!all && (screenY < -500 || screenY > vh + 500)) return;
        sp.el.style.transform = (sp.side < 0 ? "scaleX(-1) " : "") + "rotate(" + sp.a.toFixed(2) + "deg)";
        sp.branches.forEach(function (b) { b.el.style.transform = "rotate(" + (sp.b * b.gain).toFixed(2) + "deg)"; });
        sp.blooms.forEach(function (f) { f.el.style.transform = "rotate(" + ((sy * 0.08 + f.off) * f.dir).toFixed(1) + "deg)"; });
      });
    }
    function spawnPetal(sy) {
      var vh = window.innerHeight, mt = main.getBoundingClientRect().top + sy, pool = [];
      sprigs.forEach(function (sp) {
        var screenY = sp.y + mt - sy;
        if (screenY > -100 && screenY < vh + 100) sp.src.forEach(function (f) { pool.push({ x: sp.x + sp.side * f.x, y: sp.y + f.y }); });
      });
      if (!pool.length || petals.length > 14) return;
      var src = pool[Math.floor(Math.random() * pool.length)], el = doc.createElement("i");
      el.className = "vine-petal" + (Math.random() < 0.4 ? " alt" : "");
      box.appendChild(el);
      petals.push({ el: el, x: src.x, y: src.y, vx: (Math.random() - 0.5) * 1.2, vy: 0.5 + Math.random() * 0.7, r: Math.random() * 360, vr: (Math.random() - 0.5) * 5, life: 0, max: 170 + Math.random() * 120, w: Math.random() * 6 });
    }
    function step() {
      var sy = window.pageYOffset, v = sy - lastY;
      lastY = sy;
      vel = vel * 0.75 + v * 0.25;
      var target = Math.max(-9, Math.min(9, vel * 0.32)), moving = Math.abs(vel) > 0.05;
      sprigs.forEach(function (sp) {
        // main stem: underdamped spring towards the breeze; branches follow the stem a beat later
        sp.va += (target - sp.a) * sp.k - sp.va * 0.16; sp.a += sp.va;
        sp.vb += (sp.a - sp.b) * 0.07 - sp.vb * 0.14; sp.b += sp.vb;
        if (Math.abs(sp.a) + Math.abs(sp.va) + Math.abs(sp.b) + Math.abs(sp.vb) > 0.01) moving = true;
      });
      if (Math.abs(vel) > 7 && performance.now() - lastSpawn > 110) { lastSpawn = performance.now(); spawnPetal(sy); }
      petals = petals.filter(function (p) {
        p.life++; p.x += p.vx + Math.sin((p.life + p.w * 20) / 22) * 0.7; p.y += p.vy; p.r += p.vr;
        var o = p.life < 20 ? p.life / 20 : Math.max(0, 1 - (p.life - p.max * 0.6) / (p.max * 0.4));
        p.el.style.transform = "translate3d(" + f1(p.x) + "px," + f1(p.y) + "px,0) rotate(" + f1(p.r) + "deg)";
        p.el.style.opacity = Math.min(1, o).toFixed(2);
        if (p.life >= p.max) { p.el.remove(); return false; }
        return true;
      });
      render(sy, false);
      raf = moving || petals.length ? requestAnimationFrame(step) : null;
      if (!raf) settle();
    }
    // at rest: snap springs to exactly zero so the artwork is perfectly still
    function settle() { sprigs.forEach(function (sp) { sp.a = sp.va = sp.b = sp.vb = 0; }); render(window.pageYOffset, true); }

    if (!reduceMotion) window.addEventListener("scroll", function () { if (!raf) raf = requestAnimationFrame(step); }, { passive: true });
    var t = null, lastW = 0, lastH = 0;
    function rebuild() {
      clearTimeout(t);
      t = setTimeout(function () {
        if (main.clientWidth === lastW && main.offsetHeight === lastH) return;
        lastW = main.clientWidth; lastH = main.offsetHeight; build();
      }, 160);
    }
    window.addEventListener("resize", rebuild);
    window.addEventListener("load", rebuild);
    if ("ResizeObserver" in window) new ResizeObserver(rebuild).observe(main);
    lastW = main.clientWidth; lastH = main.offsetHeight;
    build();
  })();

  /* ================================================================ scroll line drawing */
  // One continuous pen line down the page (inspired by Lemonade's Giveback page). As you scroll it
  // draws itself, and in the art bands ([data-scribble-art]) it sketches large line drawings:
  // a face in profile, long hair, a smile and a tooth. The pen lifts between strokes of a drawing.
  // It sits behind the content like the sprigs, with no tip marker.
  (function () {
    var ENABLED = false; // switched off for now; set to true (and ART_BANDS = True in build.py) to bring it back
    var main = $("main");
    if (!ENABLED || !main || !doc.createElementNS) return;
    // line art in a 300×400 box (M = pen down at a new spot, C/L = draw)
    var ART = {
      face: "M150 66C176 72 194 92 200 118C204 134 202 150 208 160C212 166 210 172 204 176C214 196 236 220 248 234C254 242 248 250 236 252C228 254 224 256 224 260C232 266 236 274 232 280C226 283 222 284 224 288C232 293 234 301 228 306C220 312 214 314 216 322C220 336 224 346 214 354C204 362 192 362 182 362C180 378 182 392 186 400M168 188C178 180 192 180 202 186M198 206C190 215 177 217 166 210M172 213L168 221M180 216L178 224M188 215L188 223M224 288C218 288 214 287 210 286M138 218C126 210 116 222 120 238C124 252 136 254 140 244C142 238 136 234 132 238M150 66C118 58 86 72 68 102C48 136 50 180 62 214C74 248 98 270 102 302C106 334 94 364 76 384M154 80C122 82 100 102 92 130C84 162 92 196 110 222C126 246 128 268 122 290M162 94C140 100 124 120 120 148C116 174 124 194 136 206M84 260C92 286 92 316 80 344M128 300C130 336 126 368 116 400",
      hair: "M92 124C92 70 120 40 150 40C180 40 208 70 208 124C214 164 224 192 218 222C212 252 230 276 242 302C254 330 246 356 228 372C220 380 222 390 234 392M92 124C86 164 76 192 82 222C88 252 70 276 58 302C46 330 54 356 72 372C80 380 78 390 66 392M150 40C140 92 122 140 128 192C134 244 112 292 122 334C128 360 116 376 104 384M150 40C160 92 178 140 172 192C166 244 188 292 178 334C172 360 184 376 196 384M120 62C104 116 96 168 104 220C112 272 90 312 96 354M180 62C196 116 204 168 196 220C188 272 210 312 204 354M30 340C50 322 62 316 74 314M226 314C238 316 250 322 270 340",
      smile: "M58 196C76 180 98 168 120 164C134 160 144 164 150 174C156 164 166 160 180 164C202 168 224 180 242 196C216 193 190 191 170 193C160 195 156 199 150 199C144 199 140 195 130 193C110 191 84 193 58 196C72 206 90 212 110 214L110 224M110 214C122 216 136 216 150 216L150 228M150 216C164 216 178 216 190 214L190 224M190 214C210 212 228 206 242 196C230 238 196 260 150 262C104 260 70 238 58 196M50 186C44 194 44 204 50 210M250 186C256 194 256 204 250 210",
      tooth: "M250 40C252 52 256 56 268 58C256 60 252 64 250 76C248 64 244 60 232 58C244 56 248 52 250 40M222 22C223 28 225 30 231 31C225 32 223 34 222 40C221 34 219 32 213 31C219 30 221 28 222 22M150 96C134 80 110 76 92 86C70 98 62 128 68 156C74 184 86 196 88 220C90 262 92 304 104 340C110 360 128 362 132 340C136 312 136 286 150 270C164 286 164 312 168 340C172 362 190 360 196 340C208 304 210 262 212 220C214 196 226 184 232 156C238 128 230 98 208 86C190 76 166 80 150 96M96 120C92 134 92 150 98 162M104 382C134 390 166 390 196 382"
    };
    var ORDER = ["face", "hair", "smile", "tooth"];
    var NS = "http://www.w3.org/2000/svg", svg = doc.createElementNS(NS, "svg");
    svg.setAttribute("class", "scribble");
    svg.setAttribute("aria-hidden", "true");
    main.appendChild(svg);
    var S = { x: [], y: [], len: [], ymax: [] }, total = 0, pieces = [], cur = 0, target = 0, raf = null;

    function f1(n) { return Math.round(n * 10) / 10; }
    // → list of strokes, each a list of cubic segments [p0, c1, c2, p1]
    function parse(d) {
      var t = d.match(/[MCL]|-?\d*\.?\d+/g), strokes = [], segs = null, at = null, cmd = "", i = 0;
      while (i < t.length) {
        if (/[MCL]/.test(t[i])) { cmd = t[i++]; continue; }
        if (cmd === "M") { at = [+t[i], +t[i + 1]]; segs = []; strokes.push(segs); i += 2; }
        else if (cmd === "L") { var e = [+t[i], +t[i + 1]]; segs.push([at, at, e, e]); at = e; i += 2; }
        else { var p = [+t[i + 4], +t[i + 5]]; segs.push([at, [+t[i], +t[i + 1]], [+t[i + 2], +t[i + 3]], p]); at = p; i += 6; }
      }
      return strokes;
    }
    var PARSED = {};
    ORDER.forEach(function (k) { PARSED[k] = parse(ART[k]); });
    function segD(sg) {
      var d = "M" + f1(sg[0][0][0]) + " " + f1(sg[0][0][1]);
      sg.forEach(function (s) { d += " C" + f1(s[1][0]) + " " + f1(s[1][1]) + " " + f1(s[2][0]) + " " + f1(s[2][1]) + " " + f1(s[3][0]) + " " + f1(s[3][1]); });
      return d;
    }
    function bez(s, t) {
      var u = 1 - t;
      return [u * u * u * s[0][0] + 3 * u * u * t * s[1][0] + 3 * u * t * t * s[2][0] + t * t * t * s[3][0],
              u * u * u * s[0][1] + 3 * u * u * t * s[1][1] + 3 * u * t * t * s[2][1] + t * t * t * s[3][1]];
    }
    // a soft connector that leaves and arrives travelling downwards
    function join(a, b) {
      var d = Math.max(40, b[1] - a[1]) * 0.5;
      return [[a, [a[0], a[1] + d], [b[0], b[1] - d], b]];
    }
    function lenAtY(y) {
      var lo = 0, hi = S.ymax.length - 1;
      while (lo < hi) { var mid = (lo + hi) >> 1; if (S.ymax[mid] < y) lo = mid + 1; else hi = mid; }
      return S.len[lo] || 0;
    }
    function place(name, cx, cy, z) {
      return PARSED[name].map(function (st) {
        return st.map(function (g) { return g.map(function (q) { return [(q[0] - 150) * z + cx, (q[1] - 200) * z + cy]; }); });
      });
    }

    function build() {
      var W = main.clientWidth, H = main.offsetHeight, mobile = W < 640;
      if (W < 50 || H < 400) return;
      var sy = window.pageYOffset, mt = main.getBoundingClientRect().top + sy, cx = W / 2;
      var startEl = $("[data-scribble-start]"), secs = $$("main > section:not(.art-band)");
      var start = startEl ? [cx, startEl.getBoundingClientRect().top + sy - mt] : [cx, secs[0].getBoundingClientRect().bottom + sy - mt - 10];
      var yEnd = H - 70, spots = [];
      var slots = $$("[data-scribble-art]");
      if (slots.length) {
        // each band reserves a box; the drawing fills it (300×400 art, never cropped)
        slots.forEach(function (el) {
          var r = el.getBoundingClientRect(), z = Math.min(r.height / 400, r.width / 300) * 0.96;
          spots.push({ art: el.getAttribute("data-scribble-art"), x: r.left - main.getBoundingClientRect().left + r.width / 2, y: r.top + sy - mt + r.height / 2, z: z });
        });
      } else {
        // fallback: open, padded space between sections, sized to fit
        var gaps = [];
        for (var gi = 1; gi < secs.length; gi++) {
          var pa = parseFloat(getComputedStyle(secs[gi - 1]).paddingBottom), pb = parseFloat(getComputedStyle(secs[gi]).paddingTop);
          if (pa < 32 || pb < 32) continue;
          var mid = secs[gi].getBoundingClientRect().top + sy - mt - pa + (pa + pb) / 2;
          if (mid > start[1] + 200 && mid < yEnd - 120) gaps.push({ y: mid, z: Math.min(mobile ? 0.8 : 1, (pa + pb + 60) / 400) });
        }
        for (var k = 0; k < ORDER.length && gaps.length; k++) {
          var want = start[1] + (k + 0.5) * (yEnd - start[1]) / ORDER.length, best = 0;
          gaps.forEach(function (g, i) { if (Math.abs(g.y - want) < Math.abs(gaps[best].y - want)) best = i; });
          spots.push({ y: gaps[best].y, z: gaps[best].z, x: cx + (k % 2 ? 1 : -1) * Math.min(90, W * 0.06) });
          gaps.splice(best, 1);
        }
        spots.sort(function (a, b) { return a.y - b.y; });
        spots.forEach(function (sp, i) { sp.art = ORDER[i]; });
      }

      var strokes = [], p = start;
      spots.forEach(function (sp) {
        var art = place(sp.art, sp.x, sp.y, sp.z);
        strokes.push({ segs: join(p, art[0][0][0]), lift: false });
        art.forEach(function (st, i) { strokes.push({ segs: st, lift: i > 0 }); });
        var last = art[art.length - 1];
        p = last[last.length - 1][3];
      });
      // finish just above the footer with a small curl
      var e = [cx, yEnd], c = mobile ? 14 : 20;
      strokes.push({ segs: join(p, e).concat([[e, [e[0], e[1] + c * 1.4], [e[0] + c * 1.6, e[1] + c * 1.6], [e[0] + c * 1.5, e[1] + c * 0.4]],
        [[e[0] + c * 1.5, e[1] + c * 0.4], [e[0] + c * 1.4, e[1] - c * 0.6], [e[0] + c * 0.3, e[1] - c * 0.2], [e[0] + c * 0.6, e[1] + c * 0.7]]]), lift: false });

      // measure once (10 samples per segment); a pen lift adds no length
      S = { x: [start[0]], y: [start[1]], len: [0], ymax: [start[1]] };
      pieces = [];
      strokes.forEach(function (stk) {
        var n0 = S.x.length;
        if (stk.lift) { var q0 = stk.segs[0][0]; S.x.push(q0[0]); S.y.push(q0[1]); S.len.push(S.len[n0 - 1]); S.ymax.push(Math.max(S.ymax[n0 - 1], q0[1])); }
        var from = S.len[S.len.length - 1];
        stk.segs.forEach(function (s) {
          for (var q = 1; q <= 10; q++) {
            var pt = bez(s, q / 10), n = S.x.length;
            S.len.push(S.len[n - 1] + Math.hypot(pt[0] - S.x[n - 1], pt[1] - S.y[n - 1]));
            S.x.push(pt[0]); S.y.push(pt[1]); S.ymax.push(Math.max(S.ymax[n - 1], pt[1]));
          }
        });
        pieces.push({ d: segD(stk.segs), from: from, to: S.len[S.len.length - 1] });
      });
      total = S.len[S.len.length - 1];

      svg.setAttribute("width", W); svg.setAttribute("height", H); svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      svg.style.width = W + "px"; svg.style.height = H + "px";
      svg.innerHTML = pieces.map(function (pc) { return '<path d="' + pc.d + '"/>'; }).join("");
      Array.prototype.forEach.call(svg.children, function (el, i) {
        var real = el.getTotalLength() || 1;
        el.style.strokeDasharray = real + " " + real; el.style.strokeDashoffset = real;
        pieces[i].el = el; pieces[i].real = real; pieces[i].state = -1;
      });
      target = cur = reduceMotion ? total : goal();
      paint();
    }
    function goal() {
      var sy = window.pageYOffset, vh = window.innerHeight, top = main.getBoundingClientRect().top + sy;
      if (sy + vh >= doc.documentElement.scrollHeight - 4) return total;
      return lenAtY(sy + vh * 0.62 - top);
    }
    function paint() {
      pieces.forEach(function (pc) {
        var k = cur >= pc.to ? 1 : (cur <= pc.from ? 0 : (cur - pc.from) / (pc.to - pc.from));
        if (k === pc.state && (k === 0 || k === 1)) return;
        pc.state = k;
        pc.el.style.strokeDashoffset = pc.real * (1 - k);
      });
    }
    function loop() {
      cur += (target - cur) * 0.1;
      if (Math.abs(target - cur) < 0.5) cur = target;
      paint();
      raf = cur !== target ? requestAnimationFrame(loop) : null;
    }
    if (!reduceMotion) window.addEventListener("scroll", function () { target = goal(); if (!raf) raf = requestAnimationFrame(loop); }, { passive: true });
    var t = null, lastW = 0, lastH = 0;
    function rebuild() {
      clearTimeout(t);
      t = setTimeout(function () {
        if (main.clientWidth === lastW && main.offsetHeight === lastH) return;
        lastW = main.clientWidth; lastH = main.offsetHeight; build();
      }, 160);
    }
    window.addEventListener("resize", rebuild);
    window.addEventListener("load", rebuild);
    if ("ResizeObserver" in window) new ResizeObserver(rebuild).observe(main);
    lastW = main.clientWidth; lastH = main.offsetHeight;
    build();
  })();

  /* ================================================================ the flying tooth */
  (function () {
    var ENABLED = true; // set to false to switch the flying tooth off on every page
    if (!ENABLED) return;
    var OFF_KEY = "ck-flyer-off";
    try { if (sessionStorage.getItem(OFF_KEY)) return; } catch (e) {}
    var FIRST = 9000, INTERVAL = 38000, WANDER = 14000;

    var el = doc.createElement("div");
    el.className = "flyer is-hidden";
    el.setAttribute("aria-live", "polite");
    el.innerHTML =
      '<div class="flyer-inner">' +
        '<button type="button" class="flyer-body" aria-label="Book a consultation">' +
          '<svg viewBox="0 0 120 100" aria-hidden="true">' +
            '<path class="wing wing-l" d="M45 47C31 30 9 28 2 36c10 2 16 6 20 10-10 0-16 4-18 10 12-2 22-2 30 0-4 4-4 8-2 10 6-6 10-12 12-16Z" fill="#f6efe2" stroke="#b39a6c" stroke-width="1.6" stroke-linejoin="round"/>' +
            '<path class="wing wing-r" d="M75 47c14-17 36-19 43-11-10 2-16 6-20 10 10 0 16 4 18 10-12-2-22-2-30 0 4 4 4 8 2 10-6-6-10-12-12-16Z" fill="#f6efe2" stroke="#b39a6c" stroke-width="1.6" stroke-linejoin="round"/>' +
            '<g transform="translate(40 22) scale(.625)"><path d="M18 6C8 6 4 14 5 22c1 8 5 12 6 22 1 10 2 22 8 22 5 0 6-12 8-18 1-3 3-4 5-4s4 1 5 4c2 6 3 18 8 18 6 0 7-12 8-22 1-10 5-14 6-22 1-8-3-16-13-16-6 0-9 3-14 3S24 6 18 6Z" fill="#fff" stroke="#435c3c" stroke-width="2.6" stroke-linejoin="round"/></g>' +
            '<circle cx="54.5" cy="40" r="1.7" fill="#24292b"/><circle cx="65.5" cy="40" r="1.7" fill="#24292b"/>' +
            '<path d="M56 45.5q4 3.2 8 0" fill="none" stroke="#24292b" stroke-width="1.4" stroke-linecap="round"/>' +
            '<ellipse cx="51" cy="44.5" rx="2.4" ry="1.4" fill="#e8b9a6" opacity=".55"/><ellipse cx="69" cy="44.5" rx="2.4" ry="1.4" fill="#e8b9a6" opacity=".55"/>' +
            '<path d="M80 18c.4 3 2.6 5.2 5.6 5.6-3 .4-5.2 2.6-5.6 5.6-.4-3-2.6-5.2-5.6-5.6 3-.4 5.2-2.6 5.6-5.6Z" fill="#c9b28a"/>' +
          "</svg>" +
        "</button>" +
        '<span class="string" aria-hidden="true"></span>' +
        '<div class="flyer-card">' +
          '<a class="compact" href="' + BOOK + '">Book a consultation <svg class="i text-[15px] text-moss" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>' +
          '<div class="full">' +
            '<button type="button" class="flyer-close" aria-label="Dismiss">' + '<svg class="i text-[15px]" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg></button>' +
            '<p class="label !text-moss-600">Clinique K</p>' +
            '<p class="mt-2 font-display text-[1.3rem] leading-[1.15] text-ink">Ready for a brighter smile?</p>' +
            '<p class="mt-2 text-[15px] leading-snug text-muted">Doctor-led care for face, hair &amp; smile in Kavuri Hills.</p>' +
            '<a href="' + BOOK + '" class="btn-moss mt-4 w-full !py-3 !text-[15px]" data-flyer-book>Book a consultation</a>' +
            '<a href="https://wa.me/918374623067" target="_blank" rel="noopener noreferrer" class="mt-2.5 block text-center text-[14px] font-semibold text-ink-2 hover:text-moss">or chat on WhatsApp</a>' +
          "</div>" +
        "</div>" +
      "</div>";
    doc.body.appendChild(el);
    var inner = $(".flyer-inner", el), card = $(".flyer-card", el), body = $(".flyer-body", el);

    var state = "hidden", x = -200, y = 200, vx = 0, vy = 0, tx = 0, ty = 0, phase = Math.random() * 6, wanderUntil = 0, holdUntil = 0, timer = null, raf = null, lastT = 0;
    var isTouch = !finePointer;

    function vw() { return window.innerWidth; }
    function vhgt() { return window.innerHeight; }
    function size() { return { w: inner.offsetWidth || 120, h: inner.offsetHeight || 120 }; }
    function pickTarget() {
      var s = size(), m = 24, top = 110;
      tx = m + Math.random() * Math.max(10, vw() - s.w - m * 2);
      ty = top + Math.random() * Math.max(10, vhgt() * (isTouch ? 0.42 : 0.62) - top);
    }
    function blocked() {
      if (doc.hidden) return true;
      if (menu && menu.classList.contains("is-open")) return true;
      if (overlay && !overlay.classList.contains("hidden")) return true;
      if (header && header.classList.contains("mega-open")) return true;
      var a = doc.activeElement; if (a && /input|textarea|select/i.test(a.tagName)) return true;
      var f = $("#appointmentForm"); if (f) { var r = f.getBoundingClientRect(); if (r.top < vhgt() * 0.8 && r.bottom > vhgt() * 0.2) return true; }
      return false;
    }
    function schedule(ms) { clearTimeout(timer); timer = setTimeout(appear, ms); }
    function appear() {
      if (blocked()) { schedule(8000); return; }
      var s = size(), fromLeft = Math.random() < 0.5;
      x = fromLeft ? -s.w - 20 : vw() + 20; y = 120 + Math.random() * vhgt() * 0.3;
      vx = fromLeft ? 3 : -3; vy = 0;
      if (reduceMotion) { x = vw() - s.w - 24; y = vhgt() - s.h - 110; }
      pickTarget();
      el.classList.remove("is-hidden", "is-holding");
      state = "wander"; wanderUntil = performance.now() + WANDER;
      start();
    }
    function leave() {
      if (state === "hidden" || state === "leave") return;
      state = "leave"; el.classList.remove("is-holding");
      var s = size();
      tx = x + s.w / 2 < vw() / 2 ? -s.w - 160 : vw() + 160;
      ty = Math.max(-200, y - 260);
    }
    function hold() {
      if (state === "hidden" || state === "leave") return;
      state = "hold"; el.classList.add("is-holding"); holdUntil = performance.now() + 9000;
      // keep the opened card fully on screen
      requestAnimationFrame(function () {
        var r = card.getBoundingClientRect(), s = size();
        if (r.right > vw() - 12) x -= r.right - vw() + 12;
        if (r.left < 12) x += 12 - r.left;
        if (r.bottom > vhgt() - 12) y -= r.bottom - vhgt() + 12;
        if (y < 90) y = 90;
        x = Math.max(8, Math.min(x, vw() - s.w - 8));
      });
    }
    function start() { lastT = performance.now(); if (!raf) raf = requestAnimationFrame(tick); }
    function tick(t) {
      var dt = Math.min(48, t - lastT) / 16.67; lastT = t; phase += 0.05 * dt;
      var s = size();
      if (state === "wander") {
        var dx = tx - x, dy = ty - y, d = Math.hypot(dx, dy);
        if (d < 40) pickTarget();
        var sp = reduceMotion ? 0 : 2.3;
        vx += ((dx / (d || 1)) * sp - vx) * 0.03 * dt; vy += ((dy / (d || 1)) * sp - vy) * 0.03 * dt;
        if (!reduceMotion) { x += vx * dt; y += vy * dt; }
        if (t > wanderUntil && !blocked()) leave();
        if (blocked() && t > wanderUntil - WANDER + 1500) leave();
      } else if (state === "hold") {
        vx *= 0.85; vy *= 0.85; x += vx * dt; y += vy * dt;
        if (isTouch && t > holdUntil) leave();
      } else if (state === "leave") {
        var lx = tx - x, ly = ty - y, ld = Math.hypot(lx, ly) || 1;
        vx += ((lx / ld) * 9 - vx) * 0.06 * dt; vy += ((ly / ld) * 9 - vy) * 0.06 * dt;
        x += vx * dt; y += vy * dt;
        if (x < -s.w - 120 || x > vw() + 120 || y < -s.h - 60 || reduceMotion) {
          state = "hidden"; el.classList.add("is-hidden"); raf = null;
          schedule(INTERVAL);
          return;
        }
      }
      var bob = state === "hold" ? Math.sin(phase * 1.4) * 3 : Math.sin(phase * 2) * 5;
      var tilt = Math.max(-14, Math.min(14, vx * 4));
      el.style.transform = "translate3d(" + x.toFixed(1) + "px," + (y + bob).toFixed(1) + "px,0)";
      body.style.transform = "rotate(" + tilt.toFixed(1) + "deg)";
      card.style.transform = state === "hold" ? "none" : "rotate(" + (-tilt * 0.6).toFixed(1) + "deg)";
      raf = requestAnimationFrame(tick);
    }

    inner.addEventListener("mouseenter", function () { if (finePointer) hold(); });
    inner.addEventListener("mouseleave", function () { if (finePointer && state === "hold") leave(); });
    body.addEventListener("click", function () { if (state === "hold") { if (isTouch) leave(); } else hold(); });
    $(".flyer-close", el).addEventListener("click", function (e) {
      e.stopPropagation(); leave(); clearTimeout(timer);
      try { sessionStorage.setItem(OFF_KEY, "1"); } catch (er) {}
      INTERVAL = 1e9;
    });
    $$("a", el).forEach(function (a) { a.addEventListener("click", function () { setTimeout(leave, 150); }); });
    doc.addEventListener("pointerdown", function (e) { if (isTouch && state === "hold" && !el.contains(e.target)) leave(); });
    window.addEventListener("resize", function () { if (state === "wander") pickTarget(); });
    window.__ckFlyer = { appear: appear, hold: hold, leave: leave, state: function () { return state; } };
    schedule(FIRST);
  })();

  /* ================================================================ misc */
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
  $$("[data-to-top]").forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }); }); });
  window.filterServices = function () {};
  onScroll();
})();
