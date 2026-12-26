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

// Server timer payload (timerUpdate/timerState). timeUp = the clock hit zero
// and the game is paused for the host to extend or end.
export interface TimerPayload extends TimerState {
  timeUp?: boolean;
}

export interface PlayerStats {
  pointsEarned: number;
  buffsUsed: number;
  debuffsApplied: number;
  debuffsAffectedBy: number;
  pointsStolen: number;
  debuffsDeflected: number;
}

export interface PlayerResult {
  username: string;
  points: number;
  stats: PlayerStats;
}

export interface GameResults {
  players: PlayerResult[];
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
  // Who caused the effect: the sending player, or "Host" for host grants.
  sender?: string;
}

export interface ViewingEyeInfo {
  username: string;
  points: number;
  inventory: StoreItem[];
  unlocks: PlayerUnlocks;
  expiresAt: number | null;
}

// Typed as string rather than a closed union so entries from categories a
// newer server adds (e.g. challenge, minigame) still render.
export type EventLogCategory = "purchase" | "buff" | "debuff" | "host" | "system" | (string & {});

export interface EventLogEntry {
  id: number;
  message: string;
  timestamp: number;
  category: EventLogCategory;
}

export interface StoreItemConfig {
  enabled?: boolean;
  price?: number;
}

export interface HostPlayerStatus {
  username: string;
  points: number;
  // false while the player is disconnected mid-game (shown as "Offline").
  isConnected?: boolean;
  activeBuffs: Record<string, ActiveEffect>;
  activeDebuffs: Record<string, ActiveEffect>;
}

export type GamePhase = "lobby" | "intro" | "rules" | "countdown" | "playing";

// rejoinSuccess payload (session-restore spec): everything needed to land back
// on the exact screen after a reload, reconnect, or seat takeover.
export interface RejoinSnapshot {
  gameid: string;
  gameType: GameType;
  role: Role;
  username: string | null;
  phase: GamePhase;
  gameStarted: boolean;
  gameEnded: boolean;
  players: string[];
  recipe: RecipeOption[];
  recipeCount: number;
  gameSettings: GameSettings;
  timer: TimerPayload;
  playerPoints: Record<string, number>;
  storeQuantities: Record<string, number>;
  storeConfig: Record<string, StoreItemConfig>;
  results: GameResults | null;
  hostConnected: boolean;
  self: {
    points: number;
    inventory: StoreItem[];
    unlocks: PlayerUnlocks;
    activeBuffs: Record<string, ActiveEffect>;
    activeDebuffs: Record<string, ActiveEffect>;
  } | null;
}

export interface DisconnectedSeats {
  gameid: string;
  started: boolean;
  players: { username: string; points: number }[];
  hostAvailable: boolean;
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
