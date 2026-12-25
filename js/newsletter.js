/* =========================================================================
   AQUVA newsletter: one system for the timed popup and the footer form.
   Provider connection lives in js/newsletter-config.js.
   Explicit opt-in: the consent checkbox is never pre-ticked and is required.
   ========================================================================= */
(function () {
  "use strict";

  var A = window.AQUVA;
  if (!A) return;
  var CFG = window.AQUVA_NEWSLETTER || {};
  var ENDPOINT = String(CFG.endpoint || "").trim();
  var DELAY = CFG.popupDelayMs || 30000;
  var COOLDOWN = (CFG.popupCooldownHours || 24) * 36e5;
  var K_SUB = "aquva-nl";                 // UI hint only (set after the server confirmed a sign-up)
  var K_SHOWN_AT = "aquva-nl-shown-at";   // localStorage: when the popup was last displayed
  var K_DOI = "aquva-nl-doi";            // sessionStorage: server says double opt-in is active ("1") or not ("0")
  var EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var store = {
    get: function (k, s) { try { return (s ? sessionStorage : localStorage).getItem(k); } catch (e) { return null; } },
    set: function (k, v, s) { try { (s ? sessionStorage : localStorage).setItem(k, v); } catch (e) {} }
  };

  var MAIL_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3.8 7.3 12 13.2l8.2-5.9"/></svg>';

  // Double opt-in must be obvious BEFORE signing up: the popup shows a short information box,
  // the footer a one-line notice. Both sit right above the email field and are read with it.
  // They are shown only when the server confirms that double opt-in is active (public health check
  // ?health=1, double_opt_in_effective), so the site never promises a confirmation email that is not sent.
  // GitHub test site (no endpoint, nothing can be signed up): shown as a design preview.
  var doiNotice = ENDPOINT ? null : true;   // null = not known yet (hidden)
  function noticeHTML(id, compact) {
    if (compact) {
      return '<p class="nl-notice nl-notice--compact" id="nl-notice-' + id + '" hidden>' + MAIL_ICON + '<span data-i18n="nl.noticeCompact"></span></p>';
    }
    return '<div class="nl-notice" id="nl-notice-' + id + '" role="note" hidden>' +
      '<span class="nl-notice__icon">' + MAIL_ICON + '</span>' +
      '<div class="nl-notice__body"><p class="nl-notice__title" data-i18n="nl.noticeTitle"></p>' +
      '<p class="nl-notice__text"><span data-i18n="nl.noticeText"></span> <strong data-i18n="nl.noticeStrong"></strong></p></div>' +
    '</div>';
  }

  // compact (footer): same fields, same consent wording and backend; the privacy note is just the link
  function formHTML(id, source, compact) {
    return '<form class="nl-form" novalidate data-nl-form data-source="' + source + '" data-i18n-attr="aria-label:nl.label">' +
      noticeHTML(id, compact) +
      '<div class="nl-form__row">' +
        '<label class="sr-only" for="nl-email-' + id + '" data-i18n="nl.emailLabel"></label>' +
        '<input class="nl-form__input" id="nl-email-' + id + '" name="email" type="email" autocomplete="email" inputmode="email" spellcheck="false" required aria-describedby="nl-msg-' + id + '" data-i18n-attr="placeholder:nl.placeholder">' +
        '<button type="submit" class="btn btn--primary nl-form__btn"><span data-nl-label data-i18n="nl.button"></span></button>' +
      '</div>' +
      // Honeypot for bots: hidden from people and assistive tech, must stay empty
      '<input class="nl-form__hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<label class="check nl-form__consent"><input type="checkbox" name="consent" required aria-describedby="nl-msg-' + id + '">' +
        '<span class="check__box" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>' +
        '<span data-i18n="nl.consent"></span></label>' +
      '<p class="nl-form__msg" id="nl-msg-' + id + '" role="status" aria-live="polite"></p>' +
      '<p class="nl-form__note">' + (compact ? '' : '<span data-i18n="nl.privacy"></span> ') + '<button type="button" class="link-btn" data-privacy-open data-i18n="footer.privacy"></button></p>' +
    '</form>';
  }

  // Shown after a successful "pending" sign-up (double opt-in): the address is not active yet.
  // The email is masked (a•••z@domain) so it can be recognised without being shown in full.
  function maskEmail(v) {
    var at = v.lastIndexOf("@");
    if (at < 1) return "";
    var u = v.slice(0, at);
    return u.charAt(0) + "•••" + (u.length > 2 ? u.charAt(u.length - 1) : "") + v.slice(at);
  }
  function doneHTML(id, compact, withEmail) {
    var tag = compact ? "p" : "h2";
    return '<div class="nl-done' + (compact ? ' nl-done--compact' : '') + '" role="status" tabindex="-1" data-nl-done>' +
      '<span class="nl-done__icon">' + MAIL_ICON + '</span>' +
      '<' + tag + ' class="nl-done__title" id="nl-done-title-' + id + '" data-i18n="nl.doneTitle"></' + tag + '>' +
      (withEmail ? '<p class="nl-done__email"><span class="sr-only" data-i18n="nl.emailLabel"></span> <span data-nl-masked></span></p>' : '') +
      '<p class="nl-done__text" data-i18n="' + (compact ? 'nl.doneFooterText' : 'nl.doneText') + '"></p>' +
      (compact ? '' : '<p class="nl-done__pending" data-i18n="nl.donePending"></p>') +
      '<p class="nl-done__spam" data-i18n="' + (compact ? 'nl.doneFooterSpam' : 'nl.doneSpam') + '"></p>' +
    '</div>';
  }

  // Popup: the confirmation stays up for exactly 15 s after it has fully appeared, then closes
  // (no redirect). X / Esc / backdrop close it at once. One timer only, cleared on every close.
  var DONE_MS = 15000, doneTimer = null;
  function clearDoneTimer() { clearTimeout(doneTimer); doneTimer = null; popup.removeAttribute("data-nl-autoclose"); }
  function showDone(form, value) {
    var inPopup = popup.contains(form);
    var box = document.createElement("div");
    box.innerHTML = doneHTML(inPopup ? "popup" : "footer", !inPopup, inPopup);
    var panel = box.firstChild, masked = $("[data-nl-masked]", panel);
    if (masked) masked.textContent = maskEmail(value);         // text only, never HTML
    A.translate(panel);
    form.parentNode.replaceChild(panel, form);
    if (inPopup) { popup.classList.add("is-done"); popup.setAttribute("aria-labelledby", "nl-done-title-popup"); }
    try { panel.focus({ preventScroll: true }); } catch (e) { panel.focus(); }
    if (!inPopup || !popup.open) return;                       // footer: stays until the visitor leaves
    var started = false;
    var start = function () {
      if (started) return;
      started = true;
      panel.removeEventListener("animationend", onEnd);
      if (!popup.open) return;                                 // closed meanwhile: nothing to count down
      clearDoneTimer();
      popup.setAttribute("data-nl-autoclose", String(Date.now() + DONE_MS));
      doneTimer = setTimeout(function () { doneTimer = null; closePopup(); }, DONE_MS);
    };
    var onEnd = function (e) { if (e.target === panel) start(); };
    // "Fully visible" = the panel's own entrance animation (.45 s) has finished, however late it ran
    var anims = !A.reduceMotion && typeof panel.getAnimations === "function" ? panel.getAnimations() : [];
    if (anims.length && anims[0].finished) { anims[0].finished.then(start, start); return; }
    if (A.reduceMotion) { start(); return; }
    panel.addEventListener("animationend", onEnd);             // older browsers: the animation's end event
    setTimeout(start, 1500);                                   // ... or at the latest 1.5 s if it never runs
  }

  // Show or hide every notice on the page; a hidden notice is also removed from the field's description.
  function applyNotice() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-nl-form]"), function (f) {
      var n = $(".nl-notice", f), input = f.elements.email;
      if (!n || !input) return;
      n.hidden = doiNotice !== true;
      input.setAttribute("aria-describedby", (doiNotice === true ? n.id + " " : "") + "nl-msg-" + input.id.replace("nl-email-", ""));
    });
  }
  function loadDoiState() {
    if (!ENDPOINT) { applyNotice(); return; }
    var cached = store.get(K_DOI, true);
    if (cached === "1" || cached === "0") { doiNotice = cached === "1"; applyNotice(); return; }
    fetch(ENDPOINT + (ENDPOINT.indexOf("?") < 0 ? "?" : "&") + "health=1", { credentials: "same-origin", cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (!j || typeof j.double_opt_in_effective !== "boolean") return;   // unknown: stay hidden
        doiNotice = j.double_opt_in_effective;
        store.set(K_DOI, doiNotice ? "1" : "0", true);
        applyNotice();
      })
      .catch(function () {});
  }
  // Conversions for AQUVA Analytics (js/analytics.js decides whether anything is sent: consent only)
  function track(name, label) {
    try { document.dispatchEvent(new CustomEvent("aquva:track", { detail: { name: name, label: label } })); } catch (e) {}
  }

  function setMsg(form, key, kind) {
    var m = $(".nl-form__msg", form);
    m.className = "nl-form__msg" + (kind ? " is-" + kind : "");
    if (key) { m.setAttribute("data-msg-key", key); m.textContent = A.t(key); }
    else { m.removeAttribute("data-msg-key"); m.textContent = ""; }
  }

  function submit(form) {
    var email = form.elements.email, consent = form.elements.consent;
    var value = email.value.trim();
    email.setAttribute("aria-invalid", "false");
    if (!EMAIL_RX.test(value)) {
      email.setAttribute("aria-invalid", "true"); email.focus();
      setMsg(form, "err.email", "error"); return;
    }
    if (!consent.checked) { consent.focus(); setMsg(form, "nl.errorConsent", "error"); return; }

    if (!ENDPOINT) {                       // honest: no provider connected, nothing is saved
      setMsg(form, "nl.unavailable", "info");
      return;
    }

    var source = form.getAttribute("data-source");
    track("nl_submit", source);
    var btn = $(".nl-form__btn", form), label = $("[data-nl-label]", form);
    btn.disabled = true; label.setAttribute("data-i18n", "nl.sending"); label.textContent = A.t("nl.sending");
    setMsg(form, null);
    var consentText = consent.parentNode.textContent.trim();
    fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: value, language: A.lang(), source: form.getAttribute("data-source"), consent: true, consentVersion: CFG.consentVersion || "v1", consentText: consentText, page: location.pathname, website: form.elements.website.value })
    }).then(function (res) {
      // No PHP backend on this host (GitHub Pages, static test server): say so honestly, nothing was saved
      if (res.status === 404 || res.status === 405 || res.status === 501) { setMsg(form, "nl.unavailable", "info"); return; }
      if (res.status === 429) { setMsg(form, "nl.errorRate", "error"); return; }
      if (res.status === 422) {
        return res.json().catch(function () { return {}; }).then(function (j) {
          setMsg(form, j && j.error === "consent_required" ? "nl.errorConsent" : "err.email", "error");
        });
      }
      if (!res.ok) throw new Error("HTTP " + res.status);      // 403/415/5xx: "please try again"
      // Success only when the PHP endpoint itself confirms the record was saved. A static host
      // that answers 200 with the raw .php file (no PHP) is treated as "not open yet".
      return res.json().catch(function () { return null; }).then(function (j) {
        if (!j || j.ok !== true || (j.status !== "subscribed" && j.status !== "pending")) { setMsg(form, "nl.unavailable", "info"); return; }
        store.set(K_SUB, "1");               // only a UI hint so the popup is not shown again; the data lives on the server
        // "pending" = double opt-in: the server emailed a confirmation link, the sign-up is NOT active yet
        if (j.status === "pending") { track("nl_pending", source); showDone(form, value); return; }
        track("nl_subscribed", source);
        // "subscribed" = active right away (double opt-in switched off)
        form.reset();
        setMsg(form, "nl.successDirect", "ok");
        if (popup.contains(form)) setTimeout(function () { closePopup(false); }, 2600);
      });
    }).catch(function () {
      setMsg(form, "nl.errorNetwork", "error");
    }).then(function () {
      btn.disabled = false; label.setAttribute("data-i18n", "nl.button"); label.textContent = A.t("nl.button");
    });
  }

  document.addEventListener("submit", function (e) {
    var form = e.target.closest && e.target.closest("[data-nl-form]");
    if (!form) return;
    e.preventDefault();
    submit(form);
  });
  // Re-translate visible messages when the language changes
  document.addEventListener("aquva:langchange", function () {
    Array.prototype.forEach.call(document.querySelectorAll(".nl-form__msg[data-msg-key]"), function (m) {
      m.textContent = A.t(m.getAttribute("data-msg-key"));
    });
  });

  /* ---------- Footer form ---------- */
  var footerSlot = $('[data-newsletter="footer"]');
  if (footerSlot) { footerSlot.innerHTML = formHTML("footer", "footer", true); A.translate(footerSlot); }

  /* ---------- Timed popup ---------- */
  var popup = document.createElement("dialog");
  popup.className = "dialog nl-pop";
  popup.setAttribute("aria-labelledby", "nl-pop-title");
  popup.innerHTML =
    '<div class="dialog__inner">' +
      '<button class="dialog__close" type="button" data-nl-close data-i18n-attr="aria-label:a11y.close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
      '<img class="nl-pop__mark" src="/assets/img/aquva-mark-320.webp" srcset="/assets/img/aquva-mark-160.webp 160w, /assets/img/aquva-mark-320.webp 320w" sizes="54px" alt="" width="320" height="256" loading="lazy">' +
      '<h2 class="nl-pop__title" id="nl-pop-title" data-i18n="nl.title"></h2>' +
      '<p class="nl-pop__text" data-i18n="nl.text"></p>' +
      formHTML("popup", "popup") +
    '</div>';
  document.body.appendChild(popup);
  A.translate(popup);
  loadDoiState();

  function closePopup() {
    clearDoneTimer();
    if (!popup.open) return;
    var finish = function () { popup.classList.remove("is-closing"); if (typeof popup.close === "function") popup.close(); else popup.removeAttribute("open"); };
    if (A.reduceMotion) finish(); else { popup.classList.add("is-closing"); setTimeout(finish, 220); }
  }
  popup.addEventListener("click", function (e) {
    if (e.target === popup || (e.target.closest && e.target.closest("[data-nl-close]"))) closePopup(true);
  });
  popup.addEventListener("cancel", function (e) { e.preventDefault(); closePopup(true); }); // Esc
  popup.addEventListener("close", clearDoneTimer);                      // closed in any other way: no stray timer

  // Last time the popup was actually DISPLAYED (ms). Missing, non-numeric, zero/negative or
  // future values (clock changes, tampering) are ignored, so they can never block or spam.
  function lastShown() {
    var t = Number(store.get(K_SHOWN_AT));
    return (isFinite(t) && t > 0 && t <= Date.now() + 6e4) ? t : 0;
  }
  // Never after a successful sign-up; otherwise at most once per COOLDOWN (24 h), across refreshes,
  // pages and later visits. Closing the popup does not change anything: the clock starts when it is shown.
  function popupAllowed() {
    if (document.body.classList.contains("page-legal")) return false;    // never on Impressum / privacy policy
    if (store.get(K_SUB) === "1") return false;
    var t = lastShown();
    return !t || Date.now() - t >= COOLDOWN;
  }
  function importantFlow() {                                             // never interrupt checkout
    return /\/shop\//.test(location.pathname) && /checkout|confirmation/.test(location.hash);
  }

  var timer = null;                                                      // one pending timer per page, never more
  function schedule(ms) { clearTimeout(timer); timer = setTimeout(tryShow, ms); }
  function tryShow() {
    clearTimeout(timer); timer = null;
    if (popup.open || !popupAllowed()) return;                          // re-checked: another tab may have shown it
    if (A.isBusy() || importantFlow() || document.hidden) {
      schedule(1500);                                                    // wait while the cookie banner etc. is shown
      return;
    }
    store.set(K_SHOWN_AT, String(Date.now()));                           // the 24 h cooldown starts now
    if (typeof popup.showModal === "function") popup.showModal(); else popup.setAttribute("open", "");
  }
  if (popupAllowed()) schedule(DELAY);                                   // 30 s after the page loads

  window.AQUVA_NEWSLETTER_UI = { open: function () { tryShow(); }, configured: !!ENDPOINT };
})();
