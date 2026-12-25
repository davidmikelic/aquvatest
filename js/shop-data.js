/* =========================================================================
   AQUVA — central product & price data (single source of truth)

   To change a price, edit PACKS below. Prices are stored in euro CENTS
   (integers) so totals never suffer from floating-point rounding.
   The same packaging options and prices apply to every product.
   Names and descriptions live in js/i18n.js (keys listed per product).
   ========================================================================= */
window.AQUVA_SHOP = (function () {
  "use strict";

  var CURRENCY = "EUR";
  var CAN_ML = 330;

  /* Prices are temporarily NOT shown anywhere in the shop (product page, cards, cart,
     checkout). The price data below and all calculations stay intact: set this back to
     true to show prices again. */
  var SHOW_PRICES = false;

  /* Packaging options — id is used in variant IDs, key in translations.
     Only these two are sold: a single can and a six-pack. */
  var PACKS = [
    { id: "1",  key: "single", cans: 1,  priceCents: 99 },    // 1 × 330 ml  — €0.99
    { id: "6",  key: "six",    cans: 6,  priceCents: 549 }    // 6 × 330 ml  — €5.49
  ];

  var PRODUCTS = [
    {
      id: "still",
      index: "01",
      name: "AQUVA Still",
      shortName: "STILL",
      typeKey: "still.type",
      taglineKey: "still.tagline",
      descKey: "still.desc",
      shopDescKey: "shop.still.short",
      altKey: "alt.still",
      image: { tiny: "/assets/img/can-still-280.webp", small: "/assets/img/can-still-420.webp", mid: "/assets/img/can-still-520.webp", large: "/assets/img/can-still-760.webp" },
      available: true
    },
    {
      id: "sparkling",
      index: "02",
      name: "AQUVA Sparkling",
      shortName: "SPARKLING",
      typeKey: "sparkling.type",
      taglineKey: "sparkling.tagline",
      descKey: "sparkling.desc",
      shopDescKey: "shop.sparkling.short",
      altKey: "alt.sparkling",
      image: { tiny: "/assets/img/can-sparkling-280.webp", small: "/assets/img/can-sparkling-420.webp", mid: "/assets/img/can-sparkling-520.webp", large: "/assets/img/can-sparkling-760.webp" },
      available: true
    }
  ];

  /* Build the six variants: <productId>-<packId>, e.g. "still-6" */
  var VARIANTS = {};
  PRODUCTS.forEach(function (p) {
    p.variants = PACKS.map(function (pk) {
      var v = {
        id: p.id + "-" + pk.id,
        productId: p.id,
        packId: pk.id,
        packKey: pk.key,
        cans: pk.cans,
        volumeMl: pk.cans * CAN_ML,
        priceCents: pk.priceCents,
        available: p.available
      };
      VARIANTS[v.id] = v;
      return v;
    });
  });

  function locale() { return (window.AQUVA && AQUVA.locale()) || "hr-HR"; }

  return {
    currency: CURRENCY,
    canMl: CAN_ML,
    showPrices: SHOW_PRICES,
    packs: PACKS,
    products: PRODUCTS,
    product: function (id) { for (var i = 0; i < PRODUCTS.length; i++) if (PRODUCTS[i].id === id) return PRODUCTS[i]; return null; },
    variant: function (id) { return VARIANTS[id] || null; },

    /* Localised formatting */
    formatPrice: function (cents) {
      return new Intl.NumberFormat(locale(), { style: "currency", currency: CURRENCY, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(cents / 100);
    },
    formatLitres: function (ml) {
      return new Intl.NumberFormat(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(ml / 1000) + " L";
    },
    formatNumber: function (n) { return n < 1000 ? String(n) : new Intl.NumberFormat(locale()).format(n); }   // whole numbers; Intl is slow to start
  };
})();
