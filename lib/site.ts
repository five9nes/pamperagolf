/**
 * Where the current run stands. Flip `phase` and the copy across the site follows:
 *   preorder      — covers reserved ahead; production starts when a run fills or by the deadline
 *   in-production — the run is being made; remaining covers can still be ordered and ship with it
 * Sold-out sizes offer a waitlist for the next run in every phase.
 */
export const run = {
  phase: "in-production" as "preorder" | "in-production",
  /** Production began (2026-12-08). Every design is being made in full, five covers each. */
  started: "December 8",
  /** Committed ship date for the first run (moved up from December 22 on 2026-12-08). */
  shipBy: "December 18",
  /** Buy button label per phase. */
  get buyLabel() {
    return this.phase === "preorder" ? "Pre-order" : "Add to bag";
  },
};

export const site = {
  name: "Pampera",
  tagline: "The loom before the links",
  description:
    "Golf headcovers cut from handwoven Argentine cloth and finished by hand. Made in editions of five — when the cloth is gone, the run is over.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.pamperagolf.com",
  email: "hello@pamperagolf.com",
  instagram: { handle: "pamperagolf", url: "https://www.instagram.com/pamperagolf" },
  collection: {
    title: "Las Pampas",
    eyebrow: "The Founding Collection",
  },
  /** Every cut is released as one edition: 3 driver covers + 2 fairway wood covers. */
  edition: { driver: 3, fairway: 2 },
  /** Short delivery line for the footer, menu, cart and buy button. Follows `run.phase`. */
  leadTime: run.phase === "preorder" ? "Pre-order — ships in about 3–4 weeks" : `In production — ships by ${run.shipBy}`,
  shipping: "Free US shipping · Ships to Canada",
} as const;

/** Fit notes per size, keyed by the Shopify "Size" option value. */
export const sizeGuide: Record<string, { fits: string; dimensions: string }> = {
  Driver: {
    fits: "Fits 400–460cc drivers",
    dimensions: "Approx. 27 cm tall, 16 cm opening",
  },
  "Fairway Wood": {
    fits: "Fits all fairway woods",
    dimensions: "Approx. 24 cm tall, 15 cm opening",
  },
};

/** Specification of the founding cloth, from the brand book. */
export const clothSpec = [
  ["Cloth", "Wool 45% · Alpaca 20% · Mohair 20% · Polyamide 15%"],
  ["Width", "138 cm"],
  ["Abrasion", "50,000 Martindale"],
  ["Finish", "Brushed after weaving"],
  ["Lining", "Pile sherpa"],
  ["Trim", "Guarda Pampa ribbon, 1 in"],
  ["Closure", "Internal elastic, no hardware"],
  ["Run", "Varies, dependent on harvest"],
] as const;

export const SIZE_OPTION = "Size";

export const materials = [
  ["Cloth", "Handwoven in Argentina on wooden looms"],
  ["Lining", "Pile sherpa"],
  ["Trim", "Guarda Pampa ribbon, 1 in"],
  ["Closure", "Internal elastic, no hardware"],
  ["Run", "Edition of five per cut — 3 driver, 2 fairway wood"],
] as const;

export function sizeOf(variant: { title: string; selectedOptions: { name: string; value: string }[] }) {
  return variant.selectedOptions.find((o) => o.name === SIZE_OPTION)?.value ?? variant.title;
}

export function editionSizeFor(size: string): number | undefined {
  if (size === "Driver") return site.edition.driver;
  if (size === "Fairway Wood") return site.edition.fairway;
  return undefined;
}

/** Shared copy for the product page, home page and shipping page, per phase. */
export const preorder = {
  /** Production started on this date at the latest, whether or not every run had filled. */
  deadline: "November 30",
  steps: [
    ["Reserve", "Pre-order now to claim one of the five covers in this run. You pay today."],
    [
      "Production begins",
      "As soon as all five are reserved — and by November 30 at the latest, full or not — the cloth is cut and every cover is made by hand.",
    ],
    ["It ships", "Most orders arrive in about 3–4 weeks. We'll email you when your run goes into production."],
  ],
} as const;

export const production = {
  /** Timeline on the product page and home page; `done` steps are ticked, `now` is highlighted. */
  steps: [
    { step: "Woven", body: "The cloth came off the looms in Argentina and was counted, length by length.", state: "done" },
    {
      step: "Cut and made",
      body: `Since ${run.started}, every cover in the run is being cut, lined and finished by hand. Order now and yours is made with it.`,
      state: "now",
    },
    { step: "Ships", body: `By ${run.shipBy}. We'll email you a tracking link.`, state: "next" },
  ],
} as const;

/** How many of a design's edition (3 driver + 2 fairway) have been reserved, from remaining stock. */
export function editionProgress(variants: { quantityAvailable: number | null }[]) {
  const total = site.edition.driver + site.edition.fairway;
  if (variants.some((v) => v.quantityAvailable === null)) return null;
  const left = variants.reduce((n, v) => n + Math.max(v.quantityAvailable ?? 0, 0), 0);
  return { total, reserved: Math.min(Math.max(total - left, 0), total) };
}

/*
 * Thank-you card offer, printed in every shipping box. The code itself lives in Shopify
 * (Discounts): 15% off, returning customers only, one use per customer. Keep these in sync.
 */
export const completeTheSet = {
  code: "COMPLETETHESET",
  percent: 15,
  path: "/set",
} as const;

/*
 * Friends & family offer, shared privately by link. The code lives in Shopify (Discounts):
 * Buy X get Y — buy 1 Las Pampas cover, get 1 at 15% off (Shopify discounts the cheaper one,
 * so a driver + fairway takes 15% off the fairway), once per order, dates matching the window below. Shopify's end date is what
 * actually stops the code; `ends` here only switches the page to "offer ended". Keep in sync.
 */
export const friendsAndFamily = {
  code: "FAMILIA-HPKMK",
  percent: 15,
  path: "/familia-92rsc8fq",
  starts: "2026-12-10T00:00:00-05:00",
  /** Five days: December 10–14, through 11:59 pm Eastern. */
  ends: "2026-12-14T23:59:59-05:00",
  endsLabel: "December 14",
} as const;


/*
 * Referral links. Any link to the site with ?src=<name> (e.g. pamperagolf.com/?src=jake) is
 * remembered for 30 days and rides along to Shopify on the order (Additional details → src).
 * Whoever's link sells `goal` covers earns a free cover; GET /api/referrals has the tally.
 *
 * Creators also get a code for their audience: arriving through their link puts it in the bag,
 * and an order using the code counts for them even without the link. Each code lives in Shopify
 * (Discounts → Amount off order): 15% off, one use per customer, no end date. Add a creator here AND in Shopify.
 */
export const referrals = {
  goal: 5,
  creatorPercent: 15,
  /** src (lowercase, the bit after ?src=) → the creator's audience code. */
  creators: {
    // Cat Ong (@missongstergolfs), Montreal. Added 2026-12-15.
    catong: "CATONG15",
    // SBS social account. Added 2026-12-15.
    sbs: "SBS15",
  } as Record<string, string>,
};

/** Cleans a ?src value; null if it isn't a usable name. */
export function cleanSrc(raw: string | null | undefined) {
  const src = (raw ?? "").trim().toLowerCase();
  return /^[a-z0-9_-]{1,40}$/.test(src) ? src : null;
}

/** Whose sale an order is: its link first, then a creator code it used. */
export function referralFor(src: string | null | undefined, codes: string[]) {
  const fromLink = cleanSrc(src);
  if (fromLink) return fromLink;
  const used = new Set(codes.map((c) => c.toUpperCase()));
  return Object.entries(referrals.creators).find(([, code]) => used.has(code.toUpperCase()))?.[0] ?? null;
}
