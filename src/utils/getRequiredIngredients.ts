import { RECIPE_INGREDIENTS } from "../data/recipeIngredients";
import type { Ingredient } from "../types/game";

export function getRequiredIngredients(recipeIds: string[]): Ingredient[] {
  const byId = new Map<string, Ingredient>();
  for (const recipeId of recipeIds) {
    for (const ingredient of RECIPE_INGREDIENTS[recipeId] ?? []) {
      byId.set(ingredient.id, ingredient);
    }
  }
  return [...byId.values()];
}
