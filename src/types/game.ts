export type GameType = "baking" | "mixing" | "design";

export type Role = "host" | "player";

export interface GameTypeOption {
  value: GameType;
  name: string;
  description: string;
}

export interface GameSettings {
  gameTimeMinutes: number;
  startingPoints: number;
}

export interface RecipeOption {
  id: string;
  name: string;
}

export interface RecipeCatalogEntry extends RecipeOption {
  image: string;
}

export type RulesStep = "intro" | "rules" | "countdown";

export interface TimerState {
  timeRemaining: number;
  isRunning: boolean;
}

export interface Ingredient {
  id: string;
  name: string;
  quantity: string;
}

export interface PlayerUnlocks {
  ingredients: string[];
  designs: string[];
  icing: boolean;
}

export type StoreItemCategory = "ingredient" | "tool" | "buff" | "debuff";

export interface StoreItem {
  id: string;
  name: string;
  category: StoreItemCategory;
  price: number;
}

export interface ActiveEffect {
  item: StoreItem;
  // null = no timed expiry (single-use trigger buffs: immunity, debuff-reflect)
  expiresAt: number | null;
  // Client-only enrichment from the debuffApplied payload — not persisted
  // server-side, so it won't survive a rejoin (feature 13).
  sender?: string;
}

export interface ViewingEyeInfo {
  username: string;
  points: number;
  inventory: StoreItem[];
  unlocks: PlayerUnlocks;
  expiresAt: number | null;
}

export const GAME_TYPE_OPTIONS: GameTypeOption[] = [
  {
    value: "baking",
    name: "Baking Game",
    description: "Race to bake a recipe before the timer runs out.",
  },
  {
    value: "mixing",
    name: "Mixing Game",
    description: "Race to mix a cocktail recipe before the timer runs out.",
  },
  {
    value: "design",
    name: "Design Game",
    description: "Bake a recipe and unlock cake designs to decorate it.",
  },
];
