/* =========================================================================
   AQUVA Analytics (first-party, consent-based). Sends to our own server only (api/collect.php).

   Nothing is sent and nothing is stored unless the visitor allowed "Analytics" in the cookie settings
   (consent.js, disclosure version 2 or later). Global Privacy Control and Do Not Track count as "no".
   Withdrawing consent stops sending at once and removes the two identifiers below.

   Stored in the browser after consent:
     aquva-a-v  (localStorage)   random visitor id, replaced every calendar month
     aquva-a-s  (sessionStorage) random session id, ends after 30 minutes without activity
   Sent: page path (no query string; shop routes such as /shop/#/still), page title, language, the
   referring page's address (the server keeps only its domain), utm_* tags of the landing page,
   whether the device is a touch Mac (iPad), visible time on the page, and these events: newsletter
   sign-up submitted / accepted, button, email and Instagram clicks, shop add-to-cart and demo checkout.
   Never: form contents, email addresses, names, IP addresses (the server does not store them).
   The endpoint comes from js/newsletter-config.js ("" on the GitHub test site = nothing is ever sent).
   ========================================================================= */
(function () {
  "use strict";

  var A = window.AQUVA, C = window.AQUVA_CONSENT;
  var CFG = window.AQUVA_NEWSLETTER || {};
  var ENDPOINT = String(CFG.analyticsEndpoint || "").trim();
  if (!A || !C) return;

  var DISCLOSURE = 2;                       // consent given after the analytics description existed
  var SESSION_MS = 30 * 60 * 1000;
  var K_V = "aquva-a-v", K_S = "aquva-a-s";
  var on = false, pvId = null, engaged = 0, visibleSince = 0, lastSent = 0, memSession = null;

  function rid() {
    var a = new Uint8Array(16), c = window.crypto || window.msCrypto;
    if (c && c.getRandomValues) c.getRandomValues(a);
    else for (var i = 0; i < 16; i++) a[i] = Math.floor(Math.random() * 256);
    return Array.prototype.map.call(a, function (b) { return (b < 16 ? "0" : "") + b.toString(16); }).join("");
  }
  function allowed() {
    if (!ENDPOINT) return false;
    if (navigator.globalPrivacyControl === true || navigator.doNotTrack === "1" || window.doNotTrack === "1") return false;
    var s = C.get();
    return !!(s && s.analytics === true && (s.d || 0) >= DISCLOSURE);
  }
  function month() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1); }
  function visitor() {
    try {
      var v = JSON.parse(localStorage.getItem(K_V) || "null");
      if (v && /^[a-f0-9]{32}$/.test(v.id) && v.m === month()) return v.id;
      v = { id: rid(), m: month() };
      localStorage.setItem(K_V, JSON.stringify(v));
      return v.id;
    } catch (e) { return rid(); }
  }
  function session() {
    var now = Date.now();
    try {
      var s = JSON.parse(sessionStorage.getItem(K_S) || "null");
      if (!s || !/^[a-f0-9]{32}$/.test(s.id) || now - s.t > SESSION_MS) s = { id: rid(), t: now };
      s.t = now;
      sessionStorage.setItem(K_S, JSON.stringify(s));
      return s.id;
    } catch (e) { return memSession || (memSession = rid()); }
  }
  function forget() { try { localStorage.removeItem(K_V); sessionStorage.removeItem(K_S); } catch (e) {} memSession = null; }

  function send(data, beacon) {
    data.c = DISCLOSURE;
    data.s = session();
    var body = JSON.stringify(data);
    if (beacon && navigator.sendBeacon) {
      try { if (navigator.sendBeacon(ENDPOINT, new Blob([body], { type: "text/plain" }))) return; } catch (e) {}
    }
    try { fetch(ENDPOINT, { method: "POST", body: body, headers: { "Content-Type": "text/plain" }, keepalive: true, credentials: "omit" }).catch(function () {}); } catch (e) {}
  }

  function route() { return /^\/shop\//.test(location.pathname) ? (location.hash.match(/^#\/([a-z0-9\-]+)/) || [])[1] || "" : ""; }
  function path() { var r = route(); return location.pathname + (r ? "#/" + r : ""); }
  function utm() {
    var o = {}, q;
    try { q = new URLSearchParams(location.search); } catch (e) { return o; }
    ["source", "medium", "campaign", "content"].forEach(function (k) { var v = q.get("utm_" + k); if (v) o[k] = v.slice(0, 80); });
    return o;
  }

  /* visible time of the current page view (sent when the page is hidden or left) */
  function tick() { if (visibleSince) { engaged += Date.now() - visibleSince; visibleSince = 0; } }
  function flush() {
    if (!on || !pvId) return;
    tick();
    if (document.visibilityState === "visible") visibleSince = Date.now();
    var ms = Math.round(engaged);
    if (ms >= 1000 && ms !== lastSent) { lastSent = ms; send({ t: "eng", pv: pvId, ms: ms }, true); }
  }

  function pageview(first) {
    flush();
    pvId = rid(); engaged = 0; lastSent = 0;
    visibleSince = document.visibilityState === "visible" ? Date.now() : 0;
    send({ t: "pv", id: pvId, v: visitor(), p: path(), ti: document.title.slice(0, 120), l: A.lang(),
      r: first ? document.referrer : "", u: first ? utm() : {},
      tp: navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent) });
  }
  function track(name, label) {
    if (!on || !name) return;
    send({ t: "ev", id: rid(), v: visitor(), n: name, lb: String(label || "").toLowerCase().slice(0, 60), p: path(), l: A.lang() });
  }

  function start() { if (on || !allowed()) return; on = true; setTimeout(function () { if (on) pageview(true); }, 0); }
  function stop() { flush(); on = false; pvId = null; forget(); }

  // other scripts report conversions without depending on this file: dispatch "aquva:track" { name, label }
  document.addEventListener("aquva:track", function (e) { var d = e.detail || {}; track(d.name, d.label); });

  document.addEventListener("click", function (e) {
    if (!on) return;
    var el = e.target && e.target.closest ? e.target.closest("a, button") : null;
    if (!el) return;
    var href = el.getAttribute("href") || "";
    if (/^mailto:/i.test(href)) { track("email_click", "mailto"); return; }
    if (/instagram\.com/i.test(href)) { track("social_click", "instagram"); return; }
    if (el.hasAttribute("data-add")) { track("add_to_cart", route()); return; }
    if (el.classList.contains("btn") && !el.closest("form, dialog, .consent")) {
      var key = el.querySelector("[data-i18n]");
      track("cta_click", key ? key.getAttribute("data-i18n") : (href.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "button"));
    }
  }, true);

  window.addEventListener("hashchange", function () {
    if (!on || !/^\/shop\//.test(location.pathname)) return;
    setTimeout(function () {                // after shop.js has rendered the route and set its title
      pageview(false);
      var r = route();
      if (r === "checkout") track("checkout_view");
      if (r === "confirmation") track("checkout_submit");
    }, 0);
  });
  document.addEventListener("visibilitychange", function () {
    if (!on) return;
    if (document.visibilityState === "hidden") flush(); else visibleSince = Date.now();
  });
  window.addEventListener("pagehide", flush);

  C.onChange(function () { if (allowed()) start(); else stop(); });
  start();
})();
