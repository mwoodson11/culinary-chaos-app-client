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
  // Optional: absent means off (automated-challenges spec).
  automatedChallenges?: AutomatedChallengesSettings;
  // Lobby store setup (custom-items spec); absent means catalog defaults.
  storeConfig?: Record<string, StoreItemConfig>;
  customItems?: CustomItemDefinition[];
}

export type AutomationMode = "time" | "purchases";

// One row of the host's schedule: `at` is a minute in time mode, a purchase
// count in purchases mode.
export interface ScheduledChallenge {
  at: number;
  game: ChallengeGame;
  reward: ChallengeReward;
}

export interface AutomatedChallengesSettings {
  enabled: boolean;
  mode: AutomationMode;
  schedule: ScheduledChallenge[];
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
  // Buffs and debuffs are off (final-minutes spec).
  effectsLocked?: boolean;
  // Seconds of play until players can use debuffs; 0 once they can.
  debuffsOpenIn?: number;
  // The server's clock when it sent this (countdowns spec).
  serverTime?: number;
}

export interface PlayerStats {
  pointsEarned: number;
  buffsUsed: number;
  debuffsApplied: number;
  debuffsAffectedBy: number;
  pointsStolen: number;
  debuffsDeflected: number;
  // Optional so results from before feature 12 still render (as 0).
  minigamesPlayed?: number;
  // Optional so results from before feature 11 still render (as 0).
  challengesWon?: number;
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
  // Custom item id -> how many this player has bought, used or not.
  custom?: Record<string, number>;
}

export type StoreItemCategory = "ingredient" | "tool" | "buff" | "debuff" | "custom";

// A host-defined, in-person store item (custom-items spec): no automatic
// effect, the host honors it in the room.
export interface CustomItemDefinition {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  // Most one player can buy.
  limit: number;
}

export interface HeldCustomItem {
  id: string;
  name: string;
  count: number;
}

export interface StoreItem {
  id: string;
  name: string;
  category: StoreItemCategory;
  price: number;
}

export interface ActiveEffect {
  item: StoreItem;
  // null = no timed expiry (lasts until triggered: immunity)
  expiresAt: number | null;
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
  // Custom items the player holds (custom-items spec).
  customItems?: HeldCustomItem[];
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
  customItems?: CustomItemDefinition[];
  results: GameResults | null;
  hostConnected: boolean;
  challenge?: Challenge | null;
  challengeConfig?: ChallengeDisplayConfig | null;
  // This player's state in the Standard Game being played; null otherwise.
  challengePlay?: ChallengePlaySnapshot | null;
  // The player this one has a Viewing Eye on, if any.
  viewingEye?: ViewingEyeInfo | null;
  pastChallenges?: Challenge[];
  self: {
    points: number;
    inventory: StoreItem[];
    unlocks: PlayerUnlocks;
    activeBuffs: Record<string, ActiveEffect>;
    activeDebuffs: Record<string, ActiveEffect>;
    protectedUntil?: number | null;
  } | null;
}

// Durations, not timestamps: this device's clock may be off.
export interface ChallengePlaySnapshot {
  elapsedMs: number;
  secondsLeft: number | null;
  // Left of the wait after a wrong answer; no question comes with it.
  lockedMs: number;
  mathProblem: string | null;
  colorQuestion: ColorQuestion | null;
  reflexPrompt: ReflexPrompt | null;
  reflexEarly: boolean;
  reflexResult: ReflexRoundResult | null;
}

export interface DisconnectedSeats {
  gameid: string;
  started: boolean;
  players: { username: string; points: number }[];
  hostAvailable: boolean;
}

// ---- Minigames (minigames spec): values always come from the server ----

export type MinigameId = "quickClick" | "memoryMatch" | "numberGuess" | "trivia";

export interface MinigameConfig {
  cooldownMs: number;
  graceMs: number;
  games: {
    quickClick: { name: string; durationMs: number; pointsPerClick: number; maxClicks: number; roundDownTo: number };
    memoryMatch: { name: string; durationMs: number; pairs: number; reward: number; minSolveMs: number };
    numberGuess: {
      name: string;
      min: number;
      max: number;
      maxGuesses: number;
      firstGuessReward: number;
      penaltyPerGuess: number;
      minReward: number;
    };
    trivia: { name: string; questionCount: number; secondsPerQuestion: number; pointsPerCorrect: number };
  };
}

export interface TriviaPrompt {
  prompt: string;
  options: string[];
}

export interface ActiveMinigame {
  playId: string;
  game: MinigameId;
  min?: number;
  max?: number;
  maxGuesses?: number;
  questions?: TriviaPrompt[];
  secondsPerQuestion?: number;
}

export interface MinigameResult {
  playId: string;
  game: MinigameId;
  points: number;
}

export interface NumberGuessFeedback {
  playId: string;
  guess: number;
  hint: "higher" | "lower" | "correct";
  guessesLeft: number;
  secret?: number;
}

export interface TriviaFeedback {
  playId: string;
  questionIndex: number;
  correct: boolean;
  correctIndex: number;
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

// ---- Challenges (challenges spec) ----

export type ChallengeType = "standard" | "inPerson";

export type ChallengeGame = "alphabet" | "quickMaths" | "reflex" | "colorScheme";

export type ChallengeStatus = "open" | "countdown" | "running" | "judging" | "complete" | "cancelled";

export type ChallengeReward =
  | { kind: "points"; amount: number }
  | { kind: "buff"; id: string }
  | { kind: "debuff"; id: string };

export interface ParticipantProgress {
  score: number;
  finished: boolean;
  finishedAt?: number;
  reachedScoreAt?: number;
  out?: boolean;
}

export interface Challenge {
  id: string;
  type: ChallengeType;
  game?: ChallengeGame;
  name: string;
  description: string;
  reward: ChallengeReward;
  status: ChallengeStatus;
  participants: string[];
  progress: Record<string, ParticipantProgress>;
  startedAt?: number;
  endsAt?: number;
  winners: string[];
  createdAt: number;
  cancelReason?: "host" | "timeUp" | "gameEnded" | "notEnoughPlayers" | "effectsLocked";
  // Ended while buffs and debuffs were off, so its reward wasn't given.
  rewardVoided?: boolean;
  // Opened by the schedule; it starts on its own at autoStartsAt.
  automated?: boolean;
  autoStartsAt?: number;
}

// The game's display values from the server's CHALLENGE_CONFIG.
export interface ChallengeDisplayConfig {
  name: string;
  description: string;
  countdownSeconds: number;
  timeLimitMs?: number;
  winsNeeded?: number;
}

export interface ChallengeMessage {
  challenge: Challenge | null;
  config: ChallengeDisplayConfig | null;
}

// The host form's choices, from the server's CHALLENGE_CONFIG.
export interface ChallengeFormOptions {
  defaultPointsReward: number;
  maxPointsReward: number;
  maxNameLength: number;
  maxDescriptionLength: number;
  minParticipants: Record<ChallengeType, number>;
  maxScheduledChallenges: number;
  joinWindowMs: number;
  games: { id: ChallengeGame; name: string }[];
}

// What the host's form sends with activateChallenge.
export interface ChallengeDraft {
  type: ChallengeType;
  game?: ChallengeGame;
  name?: string;
  description?: string;
  reward: ChallengeReward;
}

export interface ColorWord {
  word: string;
  ink: string;
}

export interface ColorQuestion {
  words: ColorWord[];
}

export interface ReflexPrompt {
  round: number;
  state: "wait" | "go";
}

// winner is null when nobody pressed in time, or everyone pressed early.
export interface ReflexRoundResult {
  round: number;
  winner: string | null;
  ms: number | null;
}
