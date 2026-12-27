import type { RecipeOption } from "../types/game";

export const DEFAULT_GAME_MINUTES = 20;

// Recipes that need their own game time (game-settings spec).
const RECIPE_MINUTES: Partial<Record<string, number>> = { "yule-log": 90 };

export function defaultGameMinutes(recipe: RecipeOption[]): number {
  return RECIPE_MINUTES[recipe[0]?.id ?? ""] ?? DEFAULT_GAME_MINUTES;
}
