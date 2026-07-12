// Pure baker's-percentage math: weights, hydration and scaling.
// Imports NOTHING from React or the Cloudflare runtime — this module is the
// correctness-critical core covered by src/core/__tests__/hydration.test.ts.

import type { IngredientKind } from './types';

export type { IngredientKind };

export interface RecipeIngredientInput {
  name: string;
  kind: IngredientKind;
  bakerPercent: number; // relative to total flour = 100%
}

export interface RecipeFormula {
  ingredients: RecipeIngredientInput[];
  levainHydrationPercent?: number; // default 100 (half flour / half water)
}

export type CalcBasis =
  | { kind: 'flourWeight'; grams: number } // total flour weight target
  | { kind: 'doughWeight'; grams: number }; // total dough weight target

export interface IngredientWeight {
  name: string;
  kind: IngredientKind;
  bakerPercent: number;
  grams: number;
}

export interface RecipeCalculation {
  ingredients: IngredientWeight[];
  totalFlourGrams: number; // includes flour contributed by levain
  totalWaterGrams: number; // includes water contributed by levain
  totalDoughGrams: number;
  hydrationPercent: number; // totalWater / totalFlour * 100
}

const FLOUR_SUM_EPSILON = 1e-3;
const FLOUR_MIN = 1e-9;

/**
 * Validate that a formula has a usable flour base. Throws when there is no
 * flour, when flour percentages do not sum to 100, or when any percentage is
 * missing/negative (guards the "zero or missing flour" edge case, FR-017).
 */
export function validateFormula(formula: RecipeFormula): void {
  const ingredients = formula.ingredients;
  if (!ingredients || ingredients.length === 0) {
    throw new Error('Recipe must include at least one ingredient');
  }
  for (const ing of ingredients) {
    if (!ing.name || ing.name.length === 0) {
      throw new Error('Every ingredient must have a name');
    }
    if (!Number.isFinite(ing.bakerPercent) || ing.bakerPercent < 0) {
      throw new Error(`Ingredient "${ing.name}" has an invalid baker's percentage`);
    }
  }
  const flour = ingredients.filter((i) => i.kind === 'flour');
  const flourSum = flour.reduce((sum, i) => sum + i.bakerPercent, 0);
  if (flour.length === 0 || flourSum <= 0) {
    throw new Error('Recipe must include at least one flour ingredient with a positive percentage');
  }
  if (Math.abs(flourSum - 100) > FLOUR_SUM_EPSILON) {
    throw new Error(`Flour percentages must sum to 100 (got ${flourSum})`);
  }
  const levainHydration = formula.levainHydrationPercent ?? 100;
  if (!Number.isFinite(levainHydration) || levainHydration < 0) {
    throw new Error('Levain hydration percent must be zero or greater');
  }
}

/**
 * Compute per-ingredient weights, totals and overall hydration from a formula
 * and a chosen basis (flour weight OR dough weight). Deterministic and pure.
 */
export function calculateRecipe(formula: RecipeFormula, basis: CalcBasis): RecipeCalculation {
  validateFormula(formula);
  if (!Number.isFinite(basis.grams) || basis.grams <= 0) {
    throw new Error('Basis weight must be greater than zero');
  }

  const levainHydration = formula.levainHydrationPercent ?? 100;
  const totalPercent = formula.ingredients.reduce((sum, i) => sum + i.bakerPercent, 0);

  let flourBaseGrams: number;
  if (basis.kind === 'flourWeight') {
    flourBaseGrams = basis.grams;
  } else {
    if (totalPercent <= 0) {
      throw new Error('Total baker percentage must be greater than zero');
    }
    flourBaseGrams = (basis.grams * 100) / totalPercent;
  }

  const ingredients: IngredientWeight[] = formula.ingredients.map((i) => ({
    name: i.name,
    kind: i.kind,
    bakerPercent: i.bakerPercent,
    grams: (flourBaseGrams * i.bakerPercent) / 100,
  }));

  let totalFlourGrams = 0;
  let totalWaterGrams = 0;
  let totalDoughGrams = 0;
  for (const ing of ingredients) {
    if (ing.grams < 0) {
      throw new Error(`Computed a negative weight for "${ing.name}"`);
    }
    totalDoughGrams += ing.grams;
    if (ing.kind === 'flour') {
      totalFlourGrams += ing.grams;
    } else if (ing.kind === 'water') {
      totalWaterGrams += ing.grams;
    } else if (ing.kind === 'levain') {
      // A levain of weight L at hydration h% contributes L*100/(100+h) flour
      // and L*h/(100+h) water. Default h=100 => half flour, half water.
      const flourPart = (ing.grams * 100) / (100 + levainHydration);
      const waterPart = (ing.grams * levainHydration) / (100 + levainHydration);
      totalFlourGrams += flourPart;
      totalWaterGrams += waterPart;
    }
  }

  if (totalFlourGrams <= FLOUR_MIN) {
    throw new Error('Total flour must be greater than zero');
  }

  const hydrationPercent = (totalWaterGrams / totalFlourGrams) * 100;

  return {
    ingredients,
    totalFlourGrams,
    totalWaterGrams,
    totalDoughGrams,
    hydrationPercent,
  };
}

/**
 * Scale an existing calculation by a factor (> 0). All weights change
 * proportionally; percentages and hydration are unchanged.
 */
export function scaleCalculation(calc: RecipeCalculation, factor: number): RecipeCalculation {
  if (!Number.isFinite(factor) || factor <= 0) {
    throw new Error('Scale factor must be greater than zero');
  }
  return {
    ingredients: calc.ingredients.map((i) => ({ ...i, grams: i.grams * factor })),
    totalFlourGrams: calc.totalFlourGrams * factor,
    totalWaterGrams: calc.totalWaterGrams * factor,
    totalDoughGrams: calc.totalDoughGrams * factor,
    hydrationPercent: calc.hydrationPercent,
  };
}
