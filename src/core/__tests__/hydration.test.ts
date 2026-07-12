import { describe, it, expect } from 'vitest';
import {
  calculateRecipe,
  scaleCalculation,
  validateFormula,
  type RecipeFormula,
} from '../hydration';

const anchorFormula: RecipeFormula = {
  levainHydrationPercent: 100,
  ingredients: [
    { name: 'Bread flour', kind: 'flour', bakerPercent: 100 },
    { name: 'Water', kind: 'water', bakerPercent: 70 },
    { name: 'Salt', kind: 'salt', bakerPercent: 2 },
    { name: 'Levain', kind: 'levain', bakerPercent: 20 },
  ],
};

describe('validateFormula', () => {
  it('accepts a valid formula', () => {
    expect(() => validateFormula(anchorFormula)).not.toThrow();
  });

  it('rejects an empty ingredient list', () => {
    expect(() => validateFormula({ ingredients: [] })).toThrow();
  });

  it('rejects a formula with no flour', () => {
    expect(() =>
      validateFormula({
        ingredients: [{ name: 'Water', kind: 'water', bakerPercent: 100 }],
      }),
    ).toThrow();
  });

  it('rejects flour that does not sum to 100', () => {
    expect(() =>
      validateFormula({
        ingredients: [{ name: 'Flour', kind: 'flour', bakerPercent: 80 }],
      }),
    ).toThrow();
  });

  it('rejects a negative baker percentage', () => {
    expect(() =>
      validateFormula({
        ingredients: [{ name: 'Flour', kind: 'flour', bakerPercent: -100 }],
      }),
    ).toThrow();
  });

  it('accepts split flours summing to 100', () => {
    expect(() =>
      validateFormula({
        ingredients: [
          { name: 'Bread flour', kind: 'flour', bakerPercent: 80 },
          { name: 'Whole wheat', kind: 'flour', bakerPercent: 20 },
          { name: 'Water', kind: 'water', bakerPercent: 75 },
        ],
      }),
    ).not.toThrow();
  });
});

describe('calculateRecipe — flourWeight basis (anchor)', () => {
  const calc = calculateRecipe(anchorFormula, { kind: 'flourWeight', grams: 500 });

  it('computes per-ingredient weights', () => {
    const byName = Object.fromEntries(calc.ingredients.map((i) => [i.name, i.grams]));
    expect(byName['Bread flour']).toBeCloseTo(500, 6);
    expect(byName['Water']).toBeCloseTo(350, 6);
    expect(byName['Salt']).toBeCloseTo(10, 6);
    expect(byName['Levain']).toBeCloseTo(100, 6);
  });

  it('includes levain flour + water in the hydration totals', () => {
    // Levain 100g @ 100% => 50g flour + 50g water.
    expect(calc.totalFlourGrams).toBeCloseTo(550, 6);
    expect(calc.totalWaterGrams).toBeCloseTo(400, 6);
  });

  it('computes total dough weight', () => {
    expect(calc.totalDoughGrams).toBeCloseTo(960, 6);
  });

  it('computes overall hydration ≈ 72.7%', () => {
    expect(calc.hydrationPercent).toBeCloseTo(72.7272727, 4);
  });
});

describe('calculateRecipe — doughWeight basis', () => {
  it('solves flour so total dough matches the target', () => {
    const calc = calculateRecipe(anchorFormula, { kind: 'doughWeight', grams: 960 });
    expect(calc.totalDoughGrams).toBeCloseTo(960, 6);
    const flour = calc.ingredients.find((i) => i.name === 'Bread flour');
    expect(flour?.grams).toBeCloseTo(500, 6);
    expect(calc.hydrationPercent).toBeCloseTo(72.7272727, 4);
  });
});

describe('levain hydration split', () => {
  it('splits a stiff (50%) levain into 2/3 flour, 1/3 water', () => {
    const calc = calculateRecipe(
      {
        levainHydrationPercent: 50,
        ingredients: [
          { name: 'Flour', kind: 'flour', bakerPercent: 100 },
          { name: 'Levain', kind: 'levain', bakerPercent: 30 },
        ],
      },
      { kind: 'flourWeight', grams: 100 },
    );
    // Levain 30g @ 50% => flour 30*100/150 = 20g, water 30*50/150 = 10g.
    expect(calc.totalFlourGrams).toBeCloseTo(120, 6);
    expect(calc.totalWaterGrams).toBeCloseTo(10, 6);
  });

  it('defaults levain hydration to 100 when omitted', () => {
    const calc = calculateRecipe(
      {
        ingredients: [
          { name: 'Flour', kind: 'flour', bakerPercent: 100 },
          { name: 'Levain', kind: 'levain', bakerPercent: 20 },
        ],
      },
      { kind: 'flourWeight', grams: 100 },
    );
    expect(calc.totalFlourGrams).toBeCloseTo(110, 6);
    expect(calc.totalWaterGrams).toBeCloseTo(10, 6);
  });
});

describe('scaleCalculation', () => {
  const base = calculateRecipe(anchorFormula, { kind: 'flourWeight', grams: 500 });

  it('scales all weights proportionally and keeps hydration', () => {
    const doubled = scaleCalculation(base, 2);
    expect(doubled.totalFlourGrams).toBeCloseTo(base.totalFlourGrams * 2, 6);
    expect(doubled.totalWaterGrams).toBeCloseTo(base.totalWaterGrams * 2, 6);
    expect(doubled.totalDoughGrams).toBeCloseTo(base.totalDoughGrams * 2, 6);
    expect(doubled.hydrationPercent).toBeCloseTo(base.hydrationPercent, 6);
    for (const ing of doubled.ingredients) {
      const original = base.ingredients.find((i) => i.name === ing.name)!;
      expect(ing.grams).toBeCloseTo(original.grams * 2, 6);
    }
  });

  it('handles extreme small scaling proportionally', () => {
    const tiny = scaleCalculation(base, 0.001);
    expect(tiny.totalDoughGrams).toBeCloseTo(base.totalDoughGrams * 0.001, 9);
    expect(tiny.hydrationPercent).toBeCloseTo(base.hydrationPercent, 6);
  });

  it('rejects a non-positive scale factor', () => {
    expect(() => scaleCalculation(base, 0)).toThrow();
    expect(() => scaleCalculation(base, -1)).toThrow();
  });
});

describe('guards', () => {
  it('throws when calculating a flour-less recipe', () => {
    expect(() =>
      calculateRecipe(
        { ingredients: [{ name: 'Water', kind: 'water', bakerPercent: 100 }] },
        { kind: 'flourWeight', grams: 500 },
      ),
    ).toThrow();
  });

  it('throws on a non-positive basis weight', () => {
    expect(() => calculateRecipe(anchorFormula, { kind: 'flourWeight', grams: 0 })).toThrow();
    expect(() => calculateRecipe(anchorFormula, { kind: 'doughWeight', grams: -10 })).toThrow();
  });
});

describe('determinism', () => {
  it('produces identical results for identical inputs', () => {
    const a = calculateRecipe(anchorFormula, { kind: 'flourWeight', grams: 500 });
    const b = calculateRecipe(anchorFormula, { kind: 'flourWeight', grams: 500 });
    expect(a).toEqual(b);
  });
});
