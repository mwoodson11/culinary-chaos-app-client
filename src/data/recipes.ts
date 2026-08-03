import type { GameType, RecipeOption } from "../types/game";

export const RECIPE_OPTIONS: Record<GameType, RecipeOption[]> = {
  baking: [
    { id: "layer-cake", name: "Layer Cake" },
    { id: "gingerbread-house", name: "Gingerbread House" },
    { id: "cheesecake", name: "Cheesecake" },
    { id: "macaron-tower", name: "Macaron Tower" },
    { id: "yule-log", name: "Yule Log" },
    { id: "creme-brulee", name: "Crème Brûlée" },
  ],
  mixing: [
    { id: "cosmopolitan", name: "Cosmopolitan" },
    { id: "margarita", name: "Margarita" },
    { id: "mojito", name: "Mojito" },
    { id: "old-fashioned", name: "Old Fashioned" },
    { id: "pina-colada", name: "Piña Colada" },
    { id: "negroni", name: "Negroni" },
  ],
  design: [
    { id: "snowman", name: "Snowman" },
    { id: "christmas-tree", name: "Christmas Tree" },
    { id: "3d-christmas-tree", name: "3D Christmas Tree" },
    { id: "santa", name: "Santa" },
    { id: "reindeer", name: "Reindeer" },
    { id: "gingerbread-man", name: "Gingerbread Man" },
    { id: "star", name: "Star" },
    { id: "ornament", name: "Ornament" },
    { id: "snowflake", name: "Snowflake" },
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
