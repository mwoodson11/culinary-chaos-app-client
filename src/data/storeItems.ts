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

// The Design Game shares the tools above but not these.
const BAKING_GAME_TOOLS: StoreItem[] = [
  ...BAKING_TOOLS,
  { id: "baking-pan", name: "Baking Pan", category: "tool", price: 15 },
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

// Mirrors the server's storeCatalog.ts TOOL_CATALOG stock values — tools are
// a finite, shared pool per room (e.g. only one Rolling Pin), unlike
// ingredients which all share the flat DEFAULT_STOCK.
export const TOOL_STOCK: Record<string, number> = {
  "mixing-bowl": 3,
  whisk: 5,
  "rolling-pin": 1,
  "stand-mixer": 2,
  "oven-mitts": 3,
  "baking-pan": 10,
  "parchment-paper": 10,
  sieve: 10,
  "kitchen-towel": 10,
  "cocktail-shaker": 2,
  jigger: 4,
  muddler: 3,
  strainer: 3,
  "bar-spoon": 4,
};

export function getDefaultStock(item: StoreItem): number {
  if (item.category === "tool") return TOOL_STOCK[item.id] ?? DEFAULT_STOCK;
  return DEFAULT_STOCK;
}
