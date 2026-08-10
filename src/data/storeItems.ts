import type { GameType, StoreItem } from "../types/game";

// Flat price for every ingredient — ingredient identity is recipe-driven
// (see recipeIngredients.ts) so per-ingredient pricing isn't worth the
// added catalog complexity for this feature.
export const INGREDIENT_PRICE = 15;

// Mirrors the server's storeCatalog.ts DEFAULT_STOCK; used to treat an
// item with no purchases yet as fully stocked rather than sold out.
export const DEFAULT_STOCK = 10;

const BAKING_TOOLS: StoreItem[] = [
  { id: "mixing-bowl", name: "Mixing Bowl", category: "tool", price: 20 },
  { id: "whisk", name: "Whisk", category: "tool", price: 15 },
  { id: "rolling-pin", name: "Rolling Pin", category: "tool", price: 15 },
  { id: "stand-mixer", name: "Stand Mixer", category: "tool", price: 40 },
  { id: "oven-mitts", name: "Oven Mitts", category: "tool", price: 10 },
];

const MIXING_TOOLS: StoreItem[] = [
  { id: "cocktail-shaker", name: "Cocktail Shaker", category: "tool", price: 20 },
  { id: "jigger", name: "Jigger", category: "tool", price: 10 },
  { id: "muddler", name: "Muddler", category: "tool", price: 15 },
  { id: "strainer", name: "Strainer", category: "tool", price: 15 },
  { id: "bar-spoon", name: "Bar Spoon", category: "tool", price: 10 },
];

const TOOLS_BY_GAME_TYPE: Record<GameType, StoreItem[]> = {
  baking: BAKING_TOOLS,
  design: BAKING_TOOLS,
  mixing: MIXING_TOOLS,
};

export function getToolsForGameType(gameType: GameType): StoreItem[] {
  return TOOLS_BY_GAME_TYPE[gameType];
}
