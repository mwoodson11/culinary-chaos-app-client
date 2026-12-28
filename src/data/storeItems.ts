import type { GameType, StoreItem } from "../types/game";

// Flat price for every ingredient — ingredient identity is recipe-driven
// (see recipeIngredients.ts) so per-ingredient pricing isn't worth the
// added catalog complexity for this feature.
export const INGREDIENT_PRICE = 15;

// Prices mirror the server's TOOL_CATALOG. A player can own one of each tool,
// and only one bowl.
export const BOWL_IDS = ["small-bowl", "medium-bowl", "large-bowl"];

const BAKING_TOOLS: StoreItem[] = [
  { id: "small-bowl", name: "Small Bowl", category: "tool", price: 10 },
  { id: "medium-bowl", name: "Medium Bowl", category: "tool", price: 20 },
  { id: "large-bowl", name: "Large Bowl", category: "tool", price: 35 },
  { id: "whisk", name: "Whisk", category: "tool", price: 15 },
  { id: "rolling-pin", name: "Rolling Pin", category: "tool", price: 15 },
  { id: "oven-mitts", name: "Oven Mitts", category: "tool", price: 10 },
];

// The Design Game shares the tools above but not these.
const BAKING_GAME_TOOLS: StoreItem[] = [
  ...BAKING_TOOLS,
  { id: "station", name: "Station", category: "tool", price: 50 },
  { id: "baking-pan", name: "Baking Pan", category: "tool", price: 20 },
  { id: "parchment-paper", name: "Parchment Paper", category: "tool", price: 5 },
  { id: "sieve", name: "Sieve", category: "tool", price: 10 },
  { id: "kitchen-towel", name: "Kitchen Towel", category: "tool", price: 5 },
];

const MIXING_TOOLS: StoreItem[] = [
  { id: "cocktail-shaker", name: "Cocktail Shaker", category: "tool", price: 20 },
  { id: "jigger", name: "Jigger", category: "tool", price: 10 },
  { id: "muddler", name: "Muddler", category: "tool", price: 15 },
  { id: "strainer", name: "Strainer", category: "tool", price: 15 },
  { id: "bar-spoon", name: "Bar Spoon", category: "tool", price: 10 },
];

const TOOLS_BY_GAME_TYPE: Record<GameType, StoreItem[]> = {
  baking: BAKING_GAME_TOOLS,
  design: BAKING_TOOLS,
  mixing: MIXING_TOOLS,
};

export function getToolsForGameType(gameType: GameType): StoreItem[] {
  return TOOLS_BY_GAME_TYPE[gameType];
}
