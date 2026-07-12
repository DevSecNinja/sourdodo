// Curated library of well-known, credible sourdough starter methods a baker can
// choose to follow. This is factual reference data (feeding ratios, intervals,
// flour types) with short original summaries and links to each source — no
// third-party text is reproduced. Selecting a method pre-fills a new starter's
// flour type and feeding interval and powers the "suggested feeding" helper.

export interface StarterMethod {
  id: string;
  name: string;
  /** Attribution — the baker, book, or brand behind the method. */
  source: string;
  url: string;
  /** Default flour to seed a starter following this method. */
  flourType: string;
  /** Recommended time between feedings, in minutes. */
  feedingIntervalMinutes: number;
  /** Feeding ratio by weight — starter : fresh flour : water. */
  ratio: { starter: number; flour: number; water: number };
  /** One-line, original summary of the approach. */
  summary: string;
  /** A few short, practical pointers (paraphrased, not quoted). */
  tips: string[];
}

export const STARTER_METHODS: StarterMethod[] = [
  {
    id: 'king-arthur',
    name: 'King Arthur Sourdough Starter',
    source: 'King Arthur Baking',
    url: 'https://www.kingarthurbaking.com/recipes/sourdough-starter-recipe',
    flourType: 'Unbleached all-purpose (whole wheat to start)',
    feedingIntervalMinutes: 1440,
    ratio: { starter: 1, flour: 1, water: 1 },
    summary: 'A dependable equal-weights starter fed once a day at room temperature.',
    tips: [
      'Feed equal weights of starter, flour, and water (1:1:1).',
      'Begin with whole-grain flour, then transition to all-purpose.',
      'Once lively, keep it in the fridge and feed weekly.',
    ],
  },
  {
    id: 'perfect-loaf',
    name: 'The Perfect Loaf Starter',
    source: 'Maurizio Leo — The Perfect Loaf',
    url: 'https://www.theperfectloaf.com/7-easy-steps-making-incredible-sourdough-starter-scratch/',
    flourType: '50/50 whole wheat & white',
    feedingIntervalMinutes: 1440,
    ratio: { starter: 1, flour: 5, water: 5 },
    summary: 'A high-ratio daily feed (1:5:5) that keeps a mild, strong culture.',
    tips: [
      'Keep only a little starter and feed it five parts flour and water.',
      'A 50/50 whole wheat and white blend gives balanced activity.',
      'Warmth (24–26°C) speeds fermentation noticeably.',
    ],
  },
  {
    id: 'tartine',
    name: 'Tartine Country Levain',
    source: 'Chad Robertson — Tartine Bread',
    url: 'https://tartinebakery.com/',
    flourType: '50/50 white & whole wheat',
    feedingIntervalMinutes: 1440,
    ratio: { starter: 1, flour: 5, water: 5 },
    summary: 'The classic Tartine approach: discard most, feed a small keep daily.',
    tips: [
      'Discard all but a spoonful before each feeding.',
      'Use a 50/50 white and whole-wheat blend at ~78% water.',
      'Feed when it smells ripe and sweet, not sharply sour.',
    ],
  },
  {
    id: 'forkish',
    name: 'Forkish Levain (FWSY)',
    source: 'Ken Forkish — Flour Water Salt Yeast',
    url: 'https://kensartisan.com/',
    flourType: '80/20 white & whole wheat',
    feedingIntervalMinutes: 720,
    ratio: { starter: 1, flour: 4, water: 5 },
    summary: 'A twice-daily levain (1:4:5) built for reliable, vigorous rises.',
    tips: [
      'Feed roughly every 12 hours to keep it at peak strength.',
      'Slightly wetter than flour (about 125% water) keeps it active.',
      'Build a fresh levain the night before you bake.',
    ],
  },
  {
    id: 'rye-sour',
    name: 'Classic Rye Sour',
    source: 'Traditional rye method',
    url: 'https://www.theperfectloaf.com/an-introduction-to-rye-sourdough-baking/',
    flourType: 'Whole rye',
    feedingIntervalMinutes: 1440,
    ratio: { starter: 1, flour: 2, water: 2 },
    summary: 'A whole-rye sour with a tangy, robust character for dark breads.',
    tips: [
      'Rye ferments fast — watch it and feed before it collapses.',
      'A 1:2:2 feed suits its thirsty, active nature.',
      'Expect a looser, stickier culture than wheat starters.',
    ],
  },
];

export function getMethod(id: string | null | undefined): StarterMethod | undefined {
  if (!id) return undefined;
  return STARTER_METHODS.find((m) => m.id === id);
}

export function formatRatio(method: StarterMethod): string {
  const { starter, flour, water } = method.ratio;
  return `${starter}:${flour}:${water}`;
}

/**
 * Suggested feeding amounts (grams) for a given amount of kept starter, using
 * the method's by-weight ratio. E.g. a 1:5:5 method keeping 20 g → 100 g flour
 * and 100 g water.
 */
export function suggestFeeding(
  method: StarterMethod,
  keepGrams = 20,
): { flourGrams: number; waterGrams: number } {
  const { starter, flour, water } = method.ratio;
  return {
    flourGrams: Math.round((keepGrams * flour) / starter),
    waterGrams: Math.round((keepGrams * water) / starter),
  };
}
