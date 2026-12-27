import type { GameType, RecipeCatalogEntry } from "../types/game";
import { assetUrl } from "../utils/assetUrl";

// Recipes without a real photo yet point at this placeholder (see
// context/backlog.md). Photo sources are in client/IMAGE_CREDITS.md.
export const PLACEHOLDER_RECIPE_IMAGE = "/recipe-images/placeholder.svg";

export const RECIPE_OPTIONS: Record<GameType, RecipeCatalogEntry[]> = {
  baking: [
    { id: "layer-cake", name: "Layer Cake", image: PLACEHOLDER_RECIPE_IMAGE },
    { id: "gingerbread-house", name: "Gingerbread House", image: PLACEHOLDER_RECIPE_IMAGE },
    { id: "cheesecake", name: "Cheesecake", image: PLACEHOLDER_RECIPE_IMAGE },
    { id: "macaron-tower", name: "Macaron Tower", image: PLACEHOLDER_RECIPE_IMAGE },
    { id: "yule-log", name: "Yule Log", image: "/recipe-images/yule-log.jpg" },
    { id: "creme-brulee", name: "Crème Brûlée", image: PLACEHOLDER_RECIPE_IMAGE },
  ],
  mixing: [
    { id: "cosmopolitan", name: "Cosmopolitan", image: PLACEHOLDER_RECIPE_IMAGE },
    { id: "margarita", name: "Margarita", image: PLACEHOLDER_RECIPE_IMAGE },
    { id: "mojito", name: "Mojito", image: PLACEHOLDER_RECIPE_IMAGE },
    { id: "old-fashioned", name: "Old Fashioned", image: PLACEHOLDER_RECIPE_IMAGE },
    { id: "pina-colada", name: "Piña Colada", image: PLACEHOLDER_RECIPE_IMAGE },
    { id: "negroni", name: "Negroni", image: PLACEHOLDER_RECIPE_IMAGE },
  ],
  design: [
    { id: "snowman", name: "Snowman", image: PLACEHOLDER_RECIPE_IMAGE },
    { id: "christmas-tree", name: "Christmas Tree", image: PLACEHOLDER_RECIPE_IMAGE },
    { id: "3d-christmas-tree", name: "3D Christmas Tree", image: PLACEHOLDER_RECIPE_IMAGE },
    { id: "santa", name: "Santa", image: PLACEHOLDER_RECIPE_IMAGE },
    { id: "reindeer", name: "Reindeer", image: PLACEHOLDER_RECIPE_IMAGE },
    { id: "gingerbread-man", name: "Gingerbread Man", image: PLACEHOLDER_RECIPE_IMAGE },
    { id: "star", name: "Star", image: PLACEHOLDER_RECIPE_IMAGE },
    { id: "ornament", name: "Ornament", image: PLACEHOLDER_RECIPE_IMAGE },
    { id: "snowflake", name: "Snowflake", image: PLACEHOLDER_RECIPE_IMAGE },
  ],
};

export const RECIPE_SELECTION_LIMIT: Record<GameType, number> = {
  baking: 1,
  mixing: 1,
  design: 3,
};

export const RECIPE_SELECTION_DESCRIPTION: Record<GameType, string> = {
  baking: "Choose one — players race to bake this.",
  mixing: "Choose one — players race to mix this.",
  design: "Choose up to 3 — players decorate these.",
};

export function getRecipeImage(gameType: GameType, recipeId: string): string {
  const entry = RECIPE_OPTIONS[gameType].find((option) => option.id === recipeId);
  return assetUrl(entry?.image ?? PLACEHOLDER_RECIPE_IMAGE);
}
