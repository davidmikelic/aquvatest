/* =========================================================================
   AQUVA 2027 — site core (no dependencies)
   Forked from js/main.js: same window.AQUVA API (used by shop, cart, consent, newsletter),
   same i18n / language menu / mobile menu / privacy / pre-launch behaviour.
   New: the pre-launch screen is also the loading gate (real progress), and scrolling to
   anchors goes through AQUVA.scrollTo so the 3D experience can take it over (smooth scroll).
   ========================================================================= */
(function () {
  "use strict";

  var doc = document.documentElement;
  var I18N = window.AQUVA_I18N || {};
  var LANGS = ["hr", "en", "it", "de"];
  var DEFAULT_LANG = "hr";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var NAV_BP = 1100;   // below this the chapter links live in the full-screen menu

  var $ = function (s, ctx) { return (ctx || document).querySelector(s); };
  var $$ = function (s, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(s)); };
  var store = {
    get: function (k, s) { try { return (s ? sessionStorage : localStorage).getItem(k); } catch (e) { return null; } },
    set: function (k, v, s) { try { (s ? sessionStorage : localStorage).setItem(k, v); } catch (e) {} }
  };

  /* ---------------------------------------------------------------------
     I18N
     --------------------------------------------------------------------- */
  var currentLang = DEFAULT_LANG;
  function t(key) {
    var dict = I18N[currentLang] || {};
    if (dict[key] != null) return dict[key];
    var fallback = I18N[DEFAULT_LANG] || {};
    return fallback[key] != null ? fallback[key] : null;
  }
  function resolveLang() {
    var boot = window.AQUVA_BOOT;
    if (boot && LANGS.indexOf(boot.lang) > -1) return boot.lang;
    var fromUrl = null;
    try { fromUrl = new URLSearchParams(location.search).get("lang"); } catch (e) {}
    if (fromUrl && LANGS.indexOf(fromUrl) > -1) return fromUrl;
    var saved = store.get("aquva-lang");
    return saved && LANGS.indexOf(saved) > -1 ? saved : DEFAULT_LANG;
  }
  function setMeta(selector, attr, value) { var el = $(selector); if (el && value) el.setAttribute(attr, value); }

  var LOCALES = { hr: "hr-HR", en: "en-GB", it: "it-IT", de: "de-DE" };
  var LANG_NAMES = { hr: "Hrvatski", en: "English", it: "Italiano", de: "Deutsch" };

  function translate(root) {
    root = root || document;
    $$("[data-i18n]", root).forEach(function (el) {
      var v = t(el.getAttribute("data-i18n"));
      if (v != null) el.textContent = v;
    });
    $$("[data-i18n-attr]", root).forEach(function (el) {
      el.getAttribute("data-i18n-attr").split(";").forEach(function (pair) {
        var i = pair.indexOf(":"), name = pair.slice(0, i).trim(), key = pair.slice(i + 1).trim();
        var v = t(key);
        if (name && v != null) el.setAttribute(name, v);
      });
    });
  }

  var SECTION_TITLES = { products: "nav.products", philosophy: "nav.philosophy", sustainability: "nav.sustainability", business: "nav.business", contact: "nav.contact" };
  function syncSectionTitle() {
    if (document.body.hasAttribute("data-title-key")) return;
    var key = SECTION_TITLES[(location.hash || "").replace(/^#/, "")];
    document.title = key ? "AQUVA D.P. d.o.o. | " + t(key) : t("meta.title");
  }
  window.addEventListener("hashchange", syncSectionTitle);

  function applyLang(lang, persist) {
    if (LANGS.indexOf(lang) < 0) lang = DEFAULT_LANG;
    currentLang = lang;
    doc.lang = lang;
    translate(document);
    var titleKey = document.body.getAttribute("data-title-key") || "meta.title";
    var descKey = document.body.getAttribute("data-desc-key") || "meta.description";
    document.title = t(titleKey);
    syncSectionTitle();
    setMeta('meta[name="description"]', "content", t(descKey));
    setMeta('meta[property="og:title"]', "content", t(titleKey));
    setMeta('meta[property="og:description"]', "content", t(descKey));
    setMeta('meta[property="og:locale"]', "content", t("meta.ogLocale"));
    setMeta('meta[name="twitter:title"]', "content", t(titleKey));
    setMeta('meta[name="twitter:description"]', "content", t(descKey));
    syncGlobe();
    syncBurgerLabel();
    if (persist) store.set("aquva-lang", lang);
    // a language from ?lang= (or chosen by hand) stays for the whole visit, also on links without ?lang=
    if (persist || (window.AQUVA_BOOT && window.AQUVA_BOOT.source === "url")) store.set("aquva-lang-visit", lang, true);
    doc.classList.remove("i18n-pending");
    document.dispatchEvent(new CustomEvent("aquva:langchange", { detail: { lang: lang } }));
  }

  /* ---------------------------------------------------------------------
     Globe language selector (disclosure pattern)
     --------------------------------------------------------------------- */
  var globes = $$("[data-globe]");
  function syncGlobe() {
    globes.forEach(function (g) {
      var btn = $(".globe__btn", g), code = $(".globe__code", g);
      if (code) code.textContent = currentLang.toUpperCase();
      if (btn) btn.setAttribute("aria-label", (t("a11y.language") || "Language") + ": " + LANG_NAMES[currentLang]);
      $$("[data-lang]", g).forEach(function (o) { o.setAttribute("aria-pressed", String(o.getAttribute("data-lang") === currentLang)); });
    });
    $$("[data-lang-inline]").forEach(function (o) { o.setAttribute("aria-pressed", String(o.getAttribute("data-lang-inline") === currentLang)); });
  }
  function closeGlobes(except, returnFocus) {
    globes.forEach(function (g) {
      if (g === except || !g.classList.contains("is-open")) return;
      g.classList.remove("is-open");
      var btn = $(".globe__btn", g);
      btn.setAttribute("aria-expanded", "false");
      if (returnFocus) btn.focus();
    });
  }
  function chooseLang(l) {
    applyLang(l, true);
    if (location.search.indexOf("lang=") > -1 && history.replaceState) history.replaceState(null, "", location.pathname + location.hash);
  }
  globes.forEach(function (g) {
    var btn = $(".globe__btn", g);
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = !g.classList.contains("is-open");
      closeGlobes(g);
      g.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
      if (open) { var cur = $('[aria-pressed="true"]', g); if (cur) setTimeout(function () { cur.focus({ preventScroll: true }); }, 60); }
    });
    $$("[data-lang]", g).forEach(function (o) {
      o.addEventListener("click", function () { chooseLang(o.getAttribute("data-lang")); closeGlobes(null, true); });
    });
  });
  // Inline language switch (menu, gate): same behaviour without a popup
  $$("[data-lang-inline]").forEach(function (o) {
    o.addEventListener("click", function () { chooseLang(o.getAttribute("data-lang-inline")); });
  });
  document.addEventListener("click", function (e) { if (!e.target.closest || !e.target.closest("[data-globe]")) closeGlobes(null, false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && $("[data-globe].is-open")) { e.stopImmediatePropagation(); closeGlobes(null, true); }
  }, true);
  document.addEventListener("focusin", function (e) { if (!e.target.closest("[data-globe]")) closeGlobes(null, false); });

  /* ---------------------------------------------------------------------
     Header: scrolled state, hide on scroll down, active section
     --------------------------------------------------------------------- */
  var header = $("#header");
  var lastY = 0, headerReady = false, ticking = false;
  function updateHeader(y) {
    if (!header) return;
    if (!headerReady) { lastY = y; headerReady = true; }
    var scrolled = y > 12;
    header.classList.toggle("is-scrolled", scrolled);
    var goingDown = y > lastY + 4, goingUp = y < lastY - 4;
    if (!doc.classList.contains("menu-open")) {
      if (goingDown && y > window.innerHeight * 0.6) header.classList.add("is-hidden");
      else if (goingUp || !scrolled) header.classList.remove("is-hidden");
    }
    if (goingDown || goingUp) lastY = y;
  }
  function requestTick() { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; updateHeader(window.scrollY); }); } }
  window.addEventListener("scroll", requestTick, { passive: true });

  var navLinks = $$(".nav__link, .menu__link");
  if ("IntersectionObserver" in window) {
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = entry.target.id;
        navLinks.forEach(function (a) {
          var href = a.getAttribute("href") || "";
          var hash = href.indexOf("#") > -1 ? href.slice(href.indexOf("#")) : "";
          if (hash && (href.charAt(0) === "#" || href.indexOf("/#") === 0)) a.classList.toggle("is-active", hash === "#" + id);
        });
        document.dispatchEvent(new CustomEvent("aquva:section", { detail: { id: id } }));
      });
    }, { rootMargin: "-48% 0px -48% 0px" });
    $$("main section[id]").forEach(function (s) { sectionObserver.observe(s); });
  }

  /* ---------------------------------------------------------------------
     Mobile / full-screen menu
     --------------------------------------------------------------------- */
  var burger = $("#burger"), menu = $("#menu"), menuTimer;
  function syncBurgerLabel() {
    if (!burger) return;
    var open = doc.classList.contains("menu-open");
    var label = t(open ? "a11y.menuClose" : "a11y.menuOpen");
    if (label) burger.setAttribute("aria-label", label);
  }
  var menuGlobe = header ? $("[data-globe]", header) : null;
  function inMenuScope(el) { return el === burger || (menu && menu.contains(el)) || (menuGlobe && menuGlobe.contains(el)); }
  function menuFocusables() {
    var g = menuGlobe ? $$(menuGlobe.classList.contains("is-open") ? ".globe__btn, [data-lang]" : ".globe__btn", menuGlobe) : [];
    return g.concat([burger]).concat($$("a, button", menu)).filter(Boolean);
  }
  function openMenu() {
    clearTimeout(menuTimer);
    menu.hidden = false;
    void menu.offsetWidth;
    doc.classList.add("menu-open");
    if (header) header.classList.remove("is-hidden");
    burger.setAttribute("aria-expanded", "true");
    syncBurgerLabel();
    document.dispatchEvent(new CustomEvent("aquva:menu", { detail: { open: true } }));
    var first = $(".menu__link", menu);
    if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 380);
  }
  function closeMenu(returnFocus) {
    if (!doc.classList.contains("menu-open")) return;
    doc.classList.remove("menu-open");
    burger.setAttribute("aria-expanded", "false");
    syncBurgerLabel();
    document.dispatchEvent(new CustomEvent("aquva:menu", { detail: { open: false } }));
    menuTimer = setTimeout(function () { menu.hidden = true; }, 800);
    if (returnFocus) burger.focus();
  }
  if (burger && menu) {
    burger.addEventListener("click", function () { doc.classList.contains("menu-open") ? closeMenu(false) : openMenu(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeMenu(true);
      if (e.key === "Tab" && doc.classList.contains("menu-open")) {
        var f = menuFocusables();
        if (!f.length) return;
        var i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); }
      }
    });
    document.addEventListener("focusin", function (e) {
      if (!doc.classList.contains("menu-open") || inMenuScope(e.target)) return;
      var f = menuFocusables();
      if (f[0]) f[0].focus({ preventScroll: true });
    });
    window.addEventListener("resize", function () { if (window.innerWidth >= NAV_BP) closeMenu(false); });
  }

  /* ---------------------------------------------------------------------
     In-page navigation. AQUVA.scrollTo is replaced by the experience (smooth scroll);
     the default is native scrolling.
     --------------------------------------------------------------------- */
  function nativeScrollTo(target) {
    // scroll-margin-top keeps headings clear of the fixed header (legal pages); it is 0 on the homepage chapters
    var top = target === 0 || !target ? 0 : target.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(target).scrollMarginTop) || 0);
    window.scrollTo({ top: top, behavior: reduceMotion ? "auto" : "smooth" });
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var href = a.getAttribute("href");
    var onHome = !!$("#home");
    var hash = href.charAt(0) === "#" ? href : (onHome && href.indexOf("/#") === 0 ? href.slice(1) : null);
    if (!hash) return;
    if (hash === "#main" && !onHome) { e.preventDefault(); closeMenu(false); window.AQUVA.scrollTo(0); return; }
    var id = decodeURIComponent(hash.slice(1));
    var target = id === "home" || id === "" ? 0 : document.getElementById(id);
    if (target === null) return;
    e.preventDefault();
    closeMenu(false);
    window.AQUVA.scrollTo(target);
    if (history.replaceState) history.replaceState(null, "", id === "home" || !id ? location.pathname + location.search : "#" + id);
    syncSectionTitle();
  });

  /* ---------------------------------------------------------------------
     Scroll reveals (fallback for content the experience does not animate, and the shop)
     --------------------------------------------------------------------- */
  var revealObserver = null;
  if ("IntersectionObserver" in window && !reduceMotion) {
    revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("is-in"); revealObserver.unobserve(entry.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  }
  function observeReveals(root) {
    $$("[data-reveal]", root).forEach(function (el) {
      if (el.classList.contains("is-in")) return;
      if (revealObserver) revealObserver.observe(el); else el.classList.add("is-in");
    });
  }
  observeReveals(document);

  /* ---------------------------------------------------------------------
     Bubbles + tilt (shop product cards)
     --------------------------------------------------------------------- */
  function makeBubbles(root) {
    if (reduceMotion) return;
    var boxes = $$("[data-bubbles]", root);
    if (!boxes.length) return;
    var vw = window.innerWidth;
    var meta = boxes.map(function (box) { return { box: box, h: box.clientHeight || 600, n: parseInt(box.getAttribute("data-bubbles"), 10) || 12 }; });
    meta.forEach(function (m) {
      var n = vw < 700 ? Math.ceil(m.n * 0.6) : m.n, frag = document.createDocumentFragment();
      for (var i = 0; i < n; i++) {
        var b = document.createElement("span"), s = 3 + Math.random() * 11;
        b.className = "bubble";
        b.style.setProperty("--x", (Math.random() * 100).toFixed(1) + "%");
        b.style.setProperty("--s", s.toFixed(1) + "px");
        b.style.setProperty("--t", (6 + Math.random() * 9).toFixed(2) + "s");
        b.style.setProperty("--dl", (-Math.random() * 14).toFixed(2) + "s");
        b.style.setProperty("--dx", ((Math.random() - 0.5) * 60).toFixed(0) + "px");
        b.style.setProperty("--rise", -(m.h + 40) + "px");
        frag.appendChild(b);
      }
      m.box.textContent = "";
      m.box.appendChild(frag);
    });
  }
  function bindTilt(root) {
    if (!finePointer || reduceMotion) return;
    $$("[data-tilt]", root).forEach(function (card) {
      if (card._tilt) return; card._tilt = true;
      var stage = $(".product__stage", card);
      if (!stage) return;
      card.addEventListener("pointermove", function (e) {
        var r = stage.getBoundingClientRect();
        stage.style.setProperty("--ry", (((e.clientX - r.left) / r.width - 0.5) * 6).toFixed(2) + "deg");
        stage.style.setProperty("--rx", (-((e.clientY - r.top) / r.height - 0.5) * 6).toFixed(2) + "deg");
      });
      card.addEventListener("pointerleave", function () { stage.style.setProperty("--ry", "0deg"); stage.style.setProperty("--rx", "0deg"); });
    });
  }

  /* ---------------------------------------------------------------------
     Privacy dialog
     --------------------------------------------------------------------- */
  var dialog = $("#privacy"), privacyOpen = $("#privacyOpen"), privacyClose = $("#privacyClose");
  function openPrivacy() {
    if (!dialog || dialog.open) return;
    if (typeof dialog.showModal === "function") dialog.showModal(); else dialog.setAttribute("open", "");
  }
  function closePrivacy() { if (typeof dialog.close === "function") dialog.close(); else dialog.removeAttribute("open"); }
  if (dialog) {
    if (privacyOpen) privacyOpen.addEventListener("click", openPrivacy);
    document.addEventListener("click", function (e) {
      var el = e.target.closest && e.target.closest("[data-privacy-open]");
      if (el) { e.preventDefault(); openPrivacy(); }
    });
    if (privacyClose) privacyClose.addEventListener("click", closePrivacy);
    dialog.addEventListener("click", function (e) { if (e.target === dialog) closePrivacy(); });
  }
  var year = $("#year");
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------------------------------------------------------------------
     Public API (unchanged from main.js, plus scrollTo / stage hooks)
     --------------------------------------------------------------------- */
  window.AQUVA = {
    lang: function () { return currentLang; },
    locale: function () { return LOCALES[currentLang]; },
    setLang: function (l) { applyLang(l, true); },
    t: t,
    tp: function (key, n) {
      var cat = "other";
      try { cat = new Intl.PluralRules(LOCALES[currentLang]).select(n); } catch (e) {}
      var v = t(key + "." + cat);
      return v != null ? v : t(key + ".other");
    },
    translate: translate,
    enhance: function (root) { translate(root); observeReveals(root); makeBubbles(root); bindTilt(root); },
    reduceMotion: reduceMotion,
    openPrivacy: openPrivacy,
    isBusy: function () {
      return doc.classList.contains("menu-open") || doc.classList.contains("drawer-open") ||
        doc.classList.contains("consent-open") || doc.classList.contains("launch-lock") || !!$("dialog[open]");
    },
    viewerSlots: function () { return $$("[data-viewer-slot]"); },
    scrollTo: nativeScrollTo,
    entered: false,
    /* The 3D stage reports its loading progress (0..1) to the gate. */
    stageProgress: function (p) { gate.stage = Math.max(gate.stage, Math.min(1, p)); },
    stageExpected: function () { gate.expectStage = true; }
  };

  /* ---------------------------------------------------------------------
     Pre-launch screen = loading gate.
     The <head> script sets html.launch-on + .launch-lock on every fresh visit and reload. The counter
     shows real progress (page load + 3D stage); the CTA appears when everything is ready (or after a
     safety timeout). Until the CTA the website is inert, exactly as before.
     --------------------------------------------------------------------- */
  var launch = $("#launch");
  var launchEntered = false;
  // Pages with a 3D stage (body[data-stage]) wait for it; the experience reports progress or 1 when it cannot run.
  var gate = { page: document.readyState === "complete" ? 1 : 0.15, stage: 0, expectStage: document.body.hasAttribute("data-stage"), shown: 0, start: performance.now(), ready: false };
  var gateCount = launch ? $("[data-gate-count]", launch) : null;
  var gateBar = launch ? $("[data-gate-bar]", launch) : null;
  function siteParts() { return [$(".skip-link"), header, $("#menu"), $("#main"), $(".footer"), $(".to-top")].filter(Boolean); }
  function setSiteInert(on) { siteParts().forEach(function (el) { if (on) el.setAttribute("inert", ""); else el.removeAttribute("inert"); }); }
  function keepFocusInLaunch(e) {
    var el = e.target;
    if (!launch || launch.contains(el) || (el.closest && el.closest(".consent, dialog"))) return;
    launch.focus({ preventScroll: true });
  }
  function gateTarget() {
    var page = gate.page, stage = gate.expectStage ? gate.stage : 1;
    return gate.expectStage ? page * 0.35 + stage * 0.65 : page;
  }
  function gateTick() {
    if (!launch || gate.ready) return;
    var elapsed = performance.now() - gate.start;
    var target = gateTarget();
    if (elapsed > 9000) target = 1;                       // never hold the visitor on a slow connection
    gate.shown += (target - gate.shown) * (reduceMotion ? 1 : 0.08);
    if (target - gate.shown < 0.004) gate.shown = target;
    var pct = Math.round(gate.shown * 100);
    if (gateCount) gateCount.textContent = ("00" + pct).slice(-3);
    if (gateBar) gateBar.style.transform = "scaleX(" + gate.shown.toFixed(4) + ")";
    if (gate.shown >= 1 && elapsed > (reduceMotion ? 0 : 1500)) {
      gate.ready = true;
      doc.classList.add("launch-ready");
      document.dispatchEvent(new CustomEvent("aquva:gateready"));
      return;
    }
    requestAnimationFrame(gateTick);
  }
  window.addEventListener("load", function () { gate.page = 1; });
  // the 3D can is not there yet: its photo stands in until it is
  function standIn() { if (document.body.hasAttribute("data-stage") && !$("#stage.is-3d")) doc.classList.add("stage-late"); }
  function enterSite() {
    if (!launch || launchEntered) return;
    standIn();
    launchEntered = true;
    store.set("aquva-entered", "1", true);
    document.removeEventListener("focusin", keepFocusInLaunch, true);
    setSiteInert(false);
    doc.classList.remove("launch-lock");
    var id = location.hash.length > 1 ? decodeURIComponent(location.hash.slice(1)) : "";
    var target = id && id !== "home" ? document.getElementById(id) : null;
    if (target) target.scrollIntoView(); else window.scrollTo(0, 0);
    launch.classList.add("is-leaving");
    var main = $("#main");
    if (main) main.focus({ preventScroll: true });
    window.AQUVA.entered = true;
    document.dispatchEvent(new CustomEvent("aquva:enter", { detail: { fromGate: true } }));
    setTimeout(function () {
      doc.classList.remove("launch-on", "launch-in");
      if (launch.parentNode) launch.parentNode.removeChild(launch);
    }, reduceMotion ? 0 : 1300);
  }
  function initLaunch() {
    if (!launch) { window.AQUVA.entered = true; return; }
    if (!doc.classList.contains("launch-on")) {
      launch.parentNode.removeChild(launch); launch = null;
      standIn();
      window.AQUVA.entered = true;
      return;
    }
    setSiteInert(true);
    document.addEventListener("focusin", keepFocusInLaunch, true);
    var cta = $("[data-launch-enter]", launch), finger = null;
    cta.addEventListener("click", enterSite);                                 // mouse, keyboard, assistive technology
    // Finger or pen: lifting it on (or right next to) the button is enough. Browsers drop the "click" when the finger slipped a little.
    cta.addEventListener("pointerdown", function (e) { finger = e.pointerType === "mouse" ? null : e.pointerId; });
    cta.addEventListener("pointercancel", function () { finger = null; });
    cta.addEventListener("pointerup", function (e) {
      if (finger === null || e.pointerId !== finger) return;
      finger = null;
      var r = cta.getBoundingClientRect(), m = 24;
      if (e.clientX < r.left - m || e.clientX > r.right + m || e.clientY < r.top - m || e.clientY > r.bottom + m) return;
      launch.style.pointerEvents = "auto";                                   // the click that follows must not reach the page underneath
      setTimeout(function () { if (launch) launch.style.pointerEvents = ""; }, 450);
      enterSite();
    });
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    var holdTop = function () {
      if (!launchEntered && (window.scrollX || window.scrollY)) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    };
    requestAnimationFrame(holdTop);                       // reading the scroll position now would force the whole layout into this task
    window.addEventListener("scroll", holdTop, { passive: true });
    window.addEventListener("hashchange", holdTop);
    requestAnimationFrame(function () { doc.classList.add("launch-in"); launch.focus({ preventScroll: true }); });
    // The 3D stage announces itself synchronously after this script (module script); give it one frame.
    setTimeout(function () { requestAnimationFrame(gateTick); }, 60);
  }

  /* ---------------------------------------------------------------------
     Back-to-top button
     --------------------------------------------------------------------- */
  var toTop = $(".to-top");
  var toTopShown = false, footerLinksVisible = false;
  function syncToTop(y) {
    if (!toTop) return;
    var show = y > Math.max(600, window.innerHeight * 0.9) && !footerLinksVisible &&
      !doc.classList.contains("menu-open") && !doc.classList.contains("drawer-open") && !doc.classList.contains("consent-open");
    if (show === toTopShown) return;
    toTopShown = show;
    if (show) { toTop.hidden = false; requestAnimationFrame(function () { toTop.classList.add("is-visible"); }); }
    else { toTop.classList.remove("is-visible"); setTimeout(function () { if (!toTopShown) toTop.hidden = true; }, 500); }
  }
  if (toTop) {
    toTop.addEventListener("click", function () {
      window.AQUVA.scrollTo(0);
      var target = $("#main") || document.body;
      if (target.focus) target.focus({ preventScroll: true });
    });
    window.addEventListener("scroll", function () { syncToTop(window.scrollY); }, { passive: true });
    // never over the newsletter form or the last row of links
    var footParts = $$(".footer-nl, .footer__bottom"), footSeen = [];
    if (footParts.length && "IntersectionObserver" in window) {
      var footObserver = new IntersectionObserver(function (en) {
        en.forEach(function (e) { footSeen[footParts.indexOf(e.target)] = e.isIntersecting; });
        footerLinksVisible = footSeen.some(Boolean); syncToTop(window.scrollY);
      });
      footParts.forEach(function (el) { footObserver.observe(el); });
    }
    new MutationObserver(function () { requestAnimationFrame(function () { syncToTop(window.scrollY); }); }).observe(doc, { attributes: true, attributeFilter: ["class"] });
  }

  /* ---------------------------------------------------------------------
     Boot
     --------------------------------------------------------------------- */
  applyLang(resolveLang(), false);
  makeBubbles(document);
  initLaunch();
  requestTick();
  requestAnimationFrame(function () { syncToTop(window.scrollY); });
})();
