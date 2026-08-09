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

export type RulesStep = "intro" | "rules" | "countdown";

export interface TimerState {
  timeRemaining: number;
  isRunning: boolean;
}

export interface Ingredient {
  id: string;
  name: string;
}

export interface PlayerUnlocks {
  ingredients: string[];
  designs: string[];
  icing: boolean;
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
