import type { RecipeOption } from "../types/game";

export function formatRecipeNames(recipe: RecipeOption[]): string {
  if (recipe.length <= 1) return recipe[0]?.name ?? "";
  const names = recipe.map((option) => option.name);
  return `${names.slice(0, -1).join(", ")} & ${names[names.length - 1]}`;
}
