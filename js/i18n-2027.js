/* =========================================================================
   AQUVA 2027 redesign — additional strings (merged into js/i18n.js data).
   Only new keys live here; every existing string stays in js/i18n.js.
   No product claims beyond the facts already on the site.
   ========================================================================= */
(function () {
  "use strict";
  var add = {
    hr: {
      "hero2.l1": "Novi val",
      "hero2.l2": "svježine.",
      "nav.business": "Partneri",
      "gate.loading": "Učitavanje",
      "prod.variant": "Odaberite vrstu",
      "prod.drag": "Povucite za okretanje",
      "prod.cursor": "Okreni",
      "prod.slim": "Slim limenka",
      "sustain.count": "Četiri razloga",
      "biz.eyebrow": "Poslovna suradnja",
      "biz.title1": "Limenka za",
      "biz.title2": "svaki stol.",
      "biz.lead": "Za hotele, restorane i barove, distributere i trgovine: pišite nam o veleprodaji i poslovnoj suradnji. AQUVA stiže početkom 2027.",
      "biz.s1": "Hoteli",
      "biz.s2": "Restorani i barovi",
      "biz.s3": "Distributeri",
      "biz.s4": "Trgovine",
      "biz.cta": "Pošaljite poslovni upit",
      "biz.mailto": "mailto:info@aquva.hr?subject=Poslovni%20upit%20%E2%80%94%20AQUVA",
      "contact.or": "ili nas pratite",
      "footer.line": "Novi val svježine."
    },
    en: {
      "hero2.l1": "A new wave",
      "hero2.l2": "of freshness.",
      "nav.business": "Partners",
      "gate.loading": "Loading",
      "prod.variant": "Choose a variant",
      "prod.drag": "Drag to rotate",
      "prod.cursor": "Drag",
      "prod.slim": "Slim can",
      "sustain.count": "Four reasons",
      "biz.eyebrow": "Business",
      "biz.title1": "A can for",
      "biz.title2": "every table.",
      "biz.lead": "For hotels, restaurants and bars, distributors and retailers: write to us about wholesale and business partnerships. AQUVA launches in early 2027.",
      "biz.s1": "Hotels",
      "biz.s2": "Restaurants & bars",
      "biz.s3": "Distributors",
      "biz.s4": "Retail",
      "biz.cta": "Send a business enquiry",
      "biz.mailto": "mailto:info@aquva.hr?subject=Business%20enquiry%20%E2%80%94%20AQUVA",
      "contact.or": "or follow us",
      "footer.line": "A new wave of freshness."
    },
    it: {
      "hero2.l1": "Una nuova ondata",
      "hero2.l2": "di freschezza.",
      "nav.business": "Partner",
      "gate.loading": "Caricamento",
      "prod.variant": "Scelga la variante",
      "prod.drag": "Trascini per ruotare",
      "prod.cursor": "Ruota",
      "prod.slim": "Lattina slim",
      "sustain.count": "Quattro motivi",
      "biz.eyebrow": "Collaborazioni",
      "biz.title1": "Una lattina per",
      "biz.title2": "ogni tavola.",
      "biz.lead": "Per hotel, ristoranti e bar, distributori e negozi: ci scriva per la vendita all'ingrosso e le collaborazioni commerciali. AQUVA arriva all'inizio del 2027.",
      "biz.s1": "Hotel",
      "biz.s2": "Ristoranti e bar",
      "biz.s3": "Distributori",
      "biz.s4": "Negozi",
      "biz.cta": "Invii una richiesta commerciale",
      "biz.mailto": "mailto:info@aquva.hr?subject=Richiesta%20commerciale%20%E2%80%94%20AQUVA",
      "contact.or": "oppure ci segua",
      "footer.line": "Una nuova ondata di freschezza."
    },
    de: {
      "hero2.l1": "Eine neue Welle",
      "hero2.l2": "der Frische.",
      "nav.business": "Partner",
      "gate.loading": "Wird geladen",
      "prod.variant": "Sorte wählen",
      "prod.drag": "Zum Drehen ziehen",
      "prod.cursor": "Drehen",
      "prod.slim": "Slim-Dose",
      "sustain.count": "Vier Gründe",
      "biz.eyebrow": "Geschäftskunden",
      "biz.title1": "Eine Dose für",
      "biz.title2": "jeden Tisch.",
      "biz.lead": "Für Hotels, Restaurants und Bars, Händler und den Einzelhandel: Schreiben Sie uns zu Großhandel und geschäftlicher Zusammenarbeit. AQUVA startet Anfang 2027.",
      "biz.s1": "Hotels",
      "biz.s2": "Restaurants & Bars",
      "biz.s3": "Händler",
      "biz.s4": "Einzelhandel",
      "biz.cta": "Geschäftsanfrage senden",
      "biz.mailto": "mailto:info@aquva.hr?subject=Gesch%C3%A4ftsanfrage%20%E2%80%94%20AQUVA",
      "contact.or": "oder folgen Sie uns",
      "footer.line": "Eine neue Welle der Frische."
    }
  };
  var I = window.AQUVA_I18N = window.AQUVA_I18N || {};
  Object.keys(add).forEach(function (l) {
    I[l] = I[l] || {};
    Object.keys(add[l]).forEach(function (k) { I[l][k] = add[l][k]; });
  });
})();
