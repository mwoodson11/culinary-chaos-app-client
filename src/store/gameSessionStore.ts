import { create } from "zustand";
import { DESIGN_PRICE, ICING_PRICE } from "../data/designSteps";
import { EFFECTS_OFF_TEXT } from "../data/buffsDebuffs";
import { restoreTarget } from "../session/restoreTarget";
import {
  clearStoredSession,
  readStoredSession,
  writeStoredSession,
} from "../session/storedSession";
import { socket } from "../socket";
import {
  CHALLENGE_RESET,
  createChallengeSlice,
  restoreChallenge,
  type ChallengeActions,
  type ChallengeState,
} from "./challengeSlice";
import type {
  ActiveEffect,
  CustomItemDefinition,
  ActiveMinigame,
  DisconnectedSeats,
  EventLogEntry,
  GameResults,
  GameSettings,
  GameType,
  HostPlayerStatus,
  MinigameConfig,
  MinigameId,
  MinigameResult,
  NumberGuessFeedback,
  PlayerUnlocks,
  RecipeOption,
  RejoinSnapshot,
  Role,
  RulesStep,
  StoreItem,
  StoreItemConfig,
  TimerPayload,
  TimerState,
  TriviaFeedback,
  ViewingEyeInfo,
} from "../types/game";
import { DEFAULT_GAME_MINUTES, defaultGameMinutes } from "../data/gameTime";
import { hagglerPrice } from "../utils/hagglerPrice";
import { recordServerTime, serverNow } from "../utils/serverClock";

const DEFAULT_GAME_SETTINGS: GameSettings = {
  gameTimeMinutes: DEFAULT_GAME_MINUTES,
  startingPoints: 100,
};

const DEFAULT_TIMER_STATE: TimerState = {
  timeRemaining: 0,
  isRunning: false,
};

const DEFAULT_UNLOCKS: PlayerUnlocks = {
  ingredients: [],
  designs: [],
  icing: false,
};

interface GameEventMessage {
  message: string;
  id: number;
}

interface RoomUpdatePayload {
  gameid: string;
  gameType: GameType;
  players: string[];
  recipe: RecipeOption[];
  recipeCount?: number;
  gameSettings: GameSettings;
}

interface GameSessionState extends ChallengeState, ChallengeActions {
  gameid: string | null;
  gameType: GameType | null;
  username: string | null;
  role: Role | null;
  players: string[];
  usernameTaken: boolean;
  selectedRecipe: RecipeOption[];
  // How many recipes the host picked — known to players before the names are.
  recipeCount: number;
  gameSettings: GameSettings;
  gameStarted: boolean;
  rulesStep: RulesStep;
  gameLive: boolean;
  points: number;
  playerPoints: Record<string, number>;
  timerState: TimerState;
  unlocks: PlayerUnlocks;
  inventory: StoreItem[];
  storeQuantities: Record<string, number>;
  activeBuffs: Record<string, ActiveEffect>;
  activeDebuffs: Record<string, ActiveEffect>;
  lastGameEvent: GameEventMessage | null;
  viewingEyeInfo: ViewingEyeInfo | null;
  gameEnded: boolean;
  // The clock hit zero; the game is paused for the host to extend or end.
  timeUp: boolean;
  // Buffs and debuffs are off; always the server's word, never worked out here.
  effectsLocked: boolean;
  // Seconds of play until players can use debuffs; 0 once they can.
  debuffsOpenIn: number;
  // Safe from other players' debuffs until then, by the server's clock.
  protectedUntil: number | null;
  // Frozen when the host ends the game.
  gameResults: GameResults | null;
  // session-restore: false while the host is disconnected (players see a banner).
  hostConnected: boolean;
  // True while a stored session's rejoinGame is awaiting an answer.
  restoring: boolean;
  // This tab's seat has no connection; cleared once it's back in the seat.
  connectionLost: boolean;
  // Where SessionRestore should navigate after a successful rejoin.
  restoreRoute: string | null;
  // One-off message for the user (e.g. their seat was taken over).
  notice: string | null;
  // Join screen: the take-over list for a game code, and the last join error.
  seatList: DisconnectedSeats | null;
  // Minigames (minigames spec). Config comes from the server; cooldowns are
  // local ready-at timestamps converted from the server's remaining ms.
  minigameConfig: MinigameConfig | null;
  minigameReadyAt: Partial<Record<MinigameId, number>>;
  activeMinigame: ActiveMinigame | null;
  lastMinigameResult: MinigameResult | null;
  numberGuessFeedback: NumberGuessFeedback[];
  triviaFeedback: TriviaFeedback | null;
  minigameNotice: string | null;
  joinError: string | null;
  storeConfig: Record<string, StoreItemConfig>;
  // Host-only state (populated only on the host's client).
  hostPlayers: HostPlayerStatus[];
  eventLog: EventLogEntry[];
  createGame: (gameType: GameType) => void;
  joinGame: (username: string, gameid: string) => void;
  clearUsernameTaken: () => void;
  updateRecipeSelection: (recipe: RecipeOption[]) => void;
  updateGameSettings: (settings: GameSettings) => void;
  leaveGame: () => void;
  startGame: () => void;
  advanceToRules: () => void;
  advanceToCountdown: () => void;
  requestTimerState: () => void;
  requestPlayerStatus: () => void;
  requestStoreState: () => void;
  purchaseItem: (item: StoreItem) => void;
  purchaseIcing: () => void;
  purchaseDesign: (designId: string) => void;
  useItem: (item: StoreItem) => void;
  // Spend one held custom item; the host honors it in person.
  useCustomItem: (itemId: string) => void;
  // This game's custom items, from storeUpdate.
  customItems: CustomItemDefinition[];
  applyDebuff: (target: string, debuff: StoreItem) => void;
  // Ends this player's Dirty Hands.
  confirmHandsWashed: () => void;
  endGame: () => void;
  adjustTimer: (delta: number) => void;
  pauseTimer: () => void;
  resumeTimer: () => void;
  requestHostPlayers: () => void;
  requestEventLog: () => void;
  adjustPlayerPoints: (username: string, delta: number) => void;
  hostAddBuff: (username: string, buffId: string) => void;
  hostAddDebuff: (username: string, debuffId: string) => void;
  hostRemoveBuff: (username: string, buffId: string) => void;
  hostRemoveDebuff: (username: string, debuffId: string) => void;
  updateStoreConfig: (
    itemId: string,
    itemName: string,
    patch: { enabled?: boolean; price?: number },
  ) => void;
  addTime: (seconds: number) => void;
  requestGameResults: () => void;
  endSession: () => void;
  // Emits rejoinGame for the stored session; false when there is none.
  rejoinStoredSession: () => boolean;
  clearRestoreRoute: () => void;
  clearNotice: () => void;
  requestDisconnectedSeats: (gameid: string) => void;
  claimSeat: (gameid: string, seat: string) => void;
  clearJoinState: () => void;
  requestMinigameState: () => void;
  startMinigame: (game: MinigameId) => void;
  completeMinigame: (result: { clicks?: number; solved?: boolean }) => void;
  submitGuess: (guess: number) => void;
  submitTriviaAnswer: (questionIndex: number, answerIndex: number) => void;
  cancelMinigame: () => void;
  clearMinigameResult: () => void;
}

const MINIGAME_REJECT_MESSAGES: Record<string, string> = {
  frozen: "You're frozen — hands up! No minigames until it wears off.",
  dirtyHands: "Wash your hands first! No minigames until you've confirmed it.",
  inactive: "Minigames are closed right now.",
  cooldown: "That minigame is cooling down.",
};

// Over as soon as they land, so they're never active effects.
const INSTANT_DEBUFF_IDS = ["steal-points", "steal-item"];

const SEAT_TAKEN_NOTICE = "Your seat was taken over on another device.";

function describeRefusedPurchase(reason: string, name: string): string {
  switch (reason) {
    case "soldOut":
      return `${name} is sold out.`;
    case "limitReached":
      return `You can't buy any more of ${name}.`;
    case "unavailable":
      return `${name} isn't available right now.`;
    case "notEnoughPoints":
      return `You don't have enough points for ${name}.`;
    case "storeClosed":
      return "The store is closed for you right now.";
    case "effectsLocked":
      return EFFECTS_OFF_TEXT;
    case "frozen":
      return "You're frozen. You can't buy anything until it wears off.";
    case "dirtyHands":
      return "Wash your hands first. You can't buy anything until you've confirmed it.";
    default:
      return `You couldn't buy ${name}.`;
  }
}

const DEFAULT_SESSION_RESET = {
  gameid: null,
  gameType: null,
  username: null,
  role: null,
  players: [],
  selectedRecipe: [],
  recipeCount: 0,
  gameSettings: DEFAULT_GAME_SETTINGS,
  gameStarted: false,
  rulesStep: "intro" as RulesStep,
  gameLive: false,
  gameEnded: false,
  timeUp: false,
  effectsLocked: false,
  debuffsOpenIn: 0,
  protectedUntil: null as number | null,
  gameResults: null,
  hostConnected: true,
  restoring: false,
  connectionLost: false,
  restoreRoute: null as string | null,
  minigameConfig: null as MinigameConfig | null,
  minigameReadyAt: {},
  activeMinigame: null as ActiveMinigame | null,
  lastMinigameResult: null as MinigameResult | null,
  numberGuessFeedback: [] as NumberGuessFeedback[],
  triviaFeedback: null as TriviaFeedback | null,
  minigameNotice: null as string | null,
  points: 0,
  playerPoints: {},
  timerState: DEFAULT_TIMER_STATE,
  unlocks: DEFAULT_UNLOCKS,
  inventory: [],
  storeQuantities: {},
  storeConfig: {},
  customItems: [] as CustomItemDefinition[],
  activeBuffs: {},
  activeDebuffs: {},
  lastGameEvent: null,
  viewingEyeInfo: null,
  hostPlayers: [],
  eventLog: [],
  ...CHALLENGE_RESET,
};

export const useGameSessionStore = create<GameSessionState>((set, get) => {
  // Haggler covers everything but debuffs.
  const canAfford = (price: number, category?: StoreItem["category"]) =>
    get().points >=
    (category === "debuff" ? price : hagglerPrice(price, get().activeBuffs.haggler, serverNow()));

  socket.on("roomUpdate", (payload: RoomUpdatePayload) => {
    set({
      gameid: payload.gameid,
      gameType: payload.gameType,
      players: payload.players,
      // Empty for players until the game starts (recipe-reveal); the count
      // still tells them how many recipes the host picked.
      selectedRecipe: payload.recipe,
      recipeCount: payload.recipeCount ?? payload.recipe.length,
      gameSettings: payload.gameSettings,
    });
  });

  socket.on("usernameTaken", () => {
    set({ usernameTaken: true });
  });

  // gameStart is where players first learn the recipe names.
  socket.on("gameStart", (payload?: { recipe?: RecipeOption[] }) => {
    set((state) => {
      const recipe = payload?.recipe ?? state.selectedRecipe;
      return {
        gameStarted: true,
        rulesStep: "intro",
        gameLive: false,
        selectedRecipe: recipe,
        recipeCount: recipe.length,
      };
    });
  });

  socket.on("hostNavigatingToRules", () => {
    set({ rulesStep: "rules" });
  });

  socket.on("hostNavigatingToRecipeDisplay", () => {
    set({ rulesStep: "countdown" });
  });

  socket.on("moveToGame", () => {
    set({ gameLive: true });
  });

  function applyTimerPayload(payload: TimerPayload) {
    recordServerTime(payload.serverTime);
    set({
      timerState: { timeRemaining: payload.timeRemaining, isRunning: payload.isRunning },
      timeUp: payload.timeUp ?? false,
      effectsLocked: payload.effectsLocked ?? false,
      debuffsOpenIn: payload.debuffsOpenIn ?? 0,
    });
  }

  socket.on("timerUpdate", applyTimerPayload);
  socket.on("timerState", applyTimerPayload);

  socket.on("timerExpired", () => {
    set((state) => ({
      timerState: { ...state.timerState, isRunning: false },
      timeUp: true,
      activeMinigame: null,
    }));
  });

  socket.on("pointsUpdate", (payload: { username: string; points: number }) => {
    set((state) => ({
      playerPoints: { ...state.playerPoints, [payload.username]: payload.points },
      points: payload.username === state.username ? payload.points : state.points,
      hostPlayers: state.hostPlayers.map((player) =>
        player.username === payload.username ? { ...player, points: payload.points } : player,
      ),
    }));
  });

  socket.on("gameEnded", (payload?: { results?: GameResults }) => {
    set((state) => ({
      gameEnded: true,
      timeUp: false,
      activeMinigame: null,
      gameResults: payload?.results ?? state.gameResults,
      timerState: { ...state.timerState, isRunning: false },
    }));
  });

  // ---- minigames ----

  socket.on("minigameState", (payload: { config: MinigameConfig; cooldowns: Record<MinigameId, number> }) => {
    // Only games actually cooling down get a ready-at time, on the same clock
    // as useNow, which the menu compares it with.
    const now = serverNow();
    const readyAt = Object.fromEntries(
      Object.entries(payload.cooldowns)
        .filter(([, remainingMs]) => remainingMs > 0)
        .map(([game, remainingMs]) => [game, now + remainingMs]),
    ) as Partial<Record<MinigameId, number>>;
    set({ minigameConfig: payload.config, minigameReadyAt: readyAt });
  });

  socket.on("minigameStarted", (payload: ActiveMinigame) => {
    set({
      activeMinigame: payload,
      lastMinigameResult: null,
      numberGuessFeedback: [],
      triviaFeedback: null,
      minigameNotice: null,
    });
  });

  socket.on("minigameRejected", (payload: { reason: string }) => {
    set({ minigameNotice: MINIGAME_REJECT_MESSAGES[payload.reason] ?? "You can't play that right now." });
  });

  socket.on("numberGuessFeedback", (payload: NumberGuessFeedback) => {
    set((state) =>
      state.activeMinigame?.playId === payload.playId
        ? { numberGuessFeedback: [...state.numberGuessFeedback, payload] }
        : {},
    );
  });

  socket.on("triviaFeedback", (payload: TriviaFeedback) => {
    set((state) => (state.activeMinigame?.playId === payload.playId ? { triviaFeedback: payload } : {}));
  });

  socket.on("minigameResult", (payload: MinigameResult) => {
    set((state) => ({
      lastMinigameResult: payload,
      activeMinigame: state.activeMinigame?.playId === payload.playId ? null : state.activeMinigame,
    }));
  });

  socket.on("minigameCancelled", (payload: { playId: string; reason: string }) => {
    set((state) =>
      state.activeMinigame?.playId === payload.playId
        ? {
            activeMinigame: null,
            minigameNotice: payload.reason === "cancelled" ? null : (MINIGAME_REJECT_MESSAGES[payload.reason] ?? null),
          }
        : {},
    );
  });

  socket.on("gameResults", (payload: { results: GameResults }) => {
    set({ gameResults: payload.results });
  });

  // The host closed the room; it no longer exists server-side, so reset
  // without emitting leaveGame.
  socket.on("sessionEnded", () => {
    clearStoredSession();
    set(DEFAULT_SESSION_RESET);
  });

  // ---- session-restore ----

  socket.on(
    "sessionIssued",
    (payload: { gameid: string; token: string; role: Role; username: string | null }) => {
      writeStoredSession({ gameid: payload.gameid, token: payload.token, role: payload.role });
    },
  );

  socket.on("rejoinSuccess", (snapshot: RejoinSnapshot) => {
    // Before anything timed in the snapshot is used.
    recordServerTime(snapshot.timer.serverTime);
    const target = restoreTarget(snapshot);
    set({
      gameid: snapshot.gameid,
      gameType: snapshot.gameType,
      role: snapshot.role,
      username: snapshot.username,
      players: snapshot.players,
      selectedRecipe: snapshot.recipe,
      recipeCount: snapshot.recipeCount,
      gameSettings: snapshot.gameSettings,
      gameStarted: target.gameStarted,
      rulesStep: target.rulesStep,
      gameLive: target.gameLive,
      gameEnded: snapshot.gameEnded,
      gameResults: snapshot.results,
      timerState: {
        timeRemaining: snapshot.timer.timeRemaining,
        isRunning: snapshot.timer.isRunning,
      },
      timeUp: snapshot.timer.timeUp ?? false,
      effectsLocked: snapshot.timer.effectsLocked ?? false,
      debuffsOpenIn: snapshot.timer.debuffsOpenIn ?? 0,
      protectedUntil: snapshot.self?.protectedUntil ?? null,
      playerPoints: snapshot.playerPoints,
      points: snapshot.self?.points ?? 0,
      inventory: snapshot.self?.inventory ?? [],
      unlocks: snapshot.self?.unlocks ?? DEFAULT_UNLOCKS,
      activeBuffs: snapshot.self?.activeBuffs ?? {},
      activeDebuffs: snapshot.self?.activeDebuffs ?? {},
      storeQuantities: snapshot.storeQuantities,
      storeConfig: snapshot.storeConfig,
      customItems: snapshot.customItems ?? [],
      hostConnected: snapshot.hostConnected,
      viewingEyeInfo: snapshot.viewingEye ?? null,
      ...restoreChallenge(snapshot),
      restoring: false,
      connectionLost: false,
      restoreRoute: target.route,
    });
  });

  socket.on("rejoinFailed", (payload?: { reason?: "gameGone" | "seatTaken" }) => {
    clearStoredSession();
    set({
      ...DEFAULT_SESSION_RESET,
      restoreRoute: "/",
      notice:
        payload?.reason === "seatTaken" ? SEAT_TAKEN_NOTICE : "That game is no longer available.",
    });
  });

  const onConnectionLost = () => {
    if (get().gameid !== null || readStoredSession() !== null) set({ connectionLost: true });
  };
  socket.on("disconnect", onConnectionLost);
  // A reload while the server can't be reached never connects at all.
  socket.on("connect_error", onConnectionLost);

  socket.on("purchaseRejected", (payload: { reason: string; name: string }) => {
    set({ notice: describeRefusedPurchase(payload.reason, payload.name) });
  });

  socket.on("viewingEyeUpdate", (payload: { viewingEye: ViewingEyeInfo | null }) => {
    set({ viewingEyeInfo: payload.viewingEye });
  });

  socket.on("seatTakenOver", () => {
    clearStoredSession();
    set({
      ...DEFAULT_SESSION_RESET,
      restoreRoute: "/",
      notice: SEAT_TAKEN_NOTICE,
    });
  });

  socket.on("disconnectedPlayersList", (payload: DisconnectedSeats) => {
    set({ seatList: payload, joinError: null });
  });

  socket.on("claimFailed", (payload: { gameid: string }) => {
    set({ joinError: "That seat was just taken. Pick another." });
    socket.emit("getDisconnectedPlayers", { gameid: payload.gameid });
  });

  socket.on("error", (payload: { message?: string; code?: string }) => {
    set((state) => ({
      joinError: payload?.message ?? "Something went wrong.",
      // A refused name says nothing about the game's open seats.
      seatList: payload?.code === "name" ? state.seatList : null,
    }));
  });

  socket.on("hostConnectionChanged", (payload: { connected: boolean }) => {
    set({ hostConnected: payload.connected });
  });

  socket.on(
    "activeEffectsUpdate",
    (payload: {
      activeBuffs: Record<string, ActiveEffect>;
      activeDebuffs: Record<string, ActiveEffect>;
    }) => {
      set({ activeBuffs: payload.activeBuffs, activeDebuffs: payload.activeDebuffs });
    },
  );

  socket.on("hostPlayersUpdate", (payload: { players: HostPlayerStatus[] }) => {
    set({ hostPlayers: payload.players });
  });

  socket.on("eventLog", (payload: { entries: EventLogEntry[] }) => {
    set({ eventLog: payload.entries });
  });

  socket.on("eventLogEntry", (payload: { entry: EventLogEntry }) => {
    set((state) => ({ eventLog: [...state.eventLog, payload.entry] }));
  });

  socket.on("playerStatus", (payload: Record<string, number>) => {
    set((state) => ({
      playerPoints: payload,
      points: state.username ? (payload[state.username] ?? state.points) : state.points,
    }));
  });

  socket.on(
    "storeUpdate",
    (payload: {
      quantities: Record<string, number>;
      config?: Record<string, StoreItemConfig>;
      customItems?: CustomItemDefinition[];
    }) => {
      set({
        storeQuantities: payload.quantities,
        storeConfig: payload.config ?? {},
        customItems: payload.customItems ?? [],
      });
    },
  );

  socket.on("customItemUsed", (payload: { name: string }) => {
    set({ lastGameEvent: { message: `You used ${payload.name} — show the host!`, id: Date.now() } });
  });

  socket.on(
    "inventoryUpdate",
    (payload: { username: string; inventory: StoreItem[]; unlocks: PlayerUnlocks }) => {
      set({ inventory: payload.inventory, unlocks: payload.unlocks });
    },
  );

  socket.on("icingUnlocked", (payload: { username: string; unlocks: PlayerUnlocks }) => {
    set({ unlocks: payload.unlocks });
  });

  socket.on("designUnlocked", (payload: { username: string; unlocks: PlayerUnlocks }) => {
    set({ unlocks: payload.unlocks });
  });

  socket.on(
    "buffApplied",
    (payload: {
      activeBuffs: Record<string, ActiveEffect>;
      activeDebuffs: Record<string, ActiveEffect>;
    }) => {
      set({ activeBuffs: payload.activeBuffs, activeDebuffs: payload.activeDebuffs });
    },
  );

  socket.on(
    "debuffApplied",
    (payload: {
      debuff: StoreItem;
      outcome: "applied" | "blocked" | "reflected";
      expiresAt: number | null;
      protectedUntil?: number | null;
    }) => {
      if (payload.protectedUntil !== undefined) set({ protectedUntil: payload.protectedUntil });
      // 'blocked' means no effect landed on this player — the gameEvent
      // notification covers it, there's no active-effect state to add.
      if (payload.outcome === "blocked" || INSTANT_DEBUFF_IDS.includes(payload.debuff.id)) return;
      set((state) => ({
        activeDebuffs: {
          ...state.activeDebuffs,
          [payload.debuff.id]: {
            item: payload.debuff,
            expiresAt: payload.expiresAt,
          },
        },
      }));
    },
  );

  socket.on("gameEvent", (payload: { message: string }) => {
    set({ lastGameEvent: { message: payload.message, id: Date.now() } });
  });

  socket.on("viewingEyePlayerInfo", (payload: ViewingEyeInfo) => {
    set({ viewingEyeInfo: payload });
  });

  const challengeActions = createChallengeSlice(set, get);

  return {
    ...DEFAULT_SESSION_RESET,
    ...challengeActions,
    usernameTaken: false,
    notice: null,
    seatList: null,
    joinError: null,
    createGame: (gameType) => {
      set({ role: "host", usernameTaken: false });
      socket.emit("createGame", { gameType });
    },
    joinGame: (username, gameid) => {
      set({ username, role: "player", usernameTaken: false, joinError: null });
      socket.emit("joinGame", { username, gameid });
    },
    clearUsernameTaken: () => set({ usernameTaken: false }),
    updateRecipeSelection: (recipe) => {
      const { gameid, selectedRecipe, gameSettings: current } = get();
      // A time the host typed is kept; the old recipe's own time isn't.
      const isDefaultTime = [DEFAULT_GAME_MINUTES, defaultGameMinutes(selectedRecipe)].includes(current.gameTimeMinutes);
      const gameSettings = isDefaultTime ? { ...current, gameTimeMinutes: defaultGameMinutes(recipe) } : current;
      set({ selectedRecipe: recipe, recipeCount: recipe.length, gameSettings });
      socket.emit("updateLobbySelection", { gameid, recipe, gameSettings });
    },
    updateGameSettings: (settings) => {
      const { gameid, selectedRecipe } = get();
      set({ gameSettings: settings });
      socket.emit("updateLobbySelection", {
        gameid,
        recipe: selectedRecipe,
        gameSettings: settings,
      });
    },
    leaveGame: () => {
      const { gameid } = get();
      socket.emit("leaveGame", { gameid });
      clearStoredSession();
      set(DEFAULT_SESSION_RESET);
    },
    startGame: () => {
      const { gameid, selectedRecipe, gameSettings } = get();
      socket.emit("startGame", {
        gameid,
        recipe: selectedRecipe,
        settings: gameSettings,
      });
    },
    advanceToRules: () => {
      socket.emit("hostNavigatingToRules", { gameid: get().gameid });
    },
    advanceToCountdown: () => {
      socket.emit("hostNavigatingToRecipeDisplay", { gameid: get().gameid });
    },
    requestTimerState: () => {
      socket.emit("requestTimerState", { gameid: get().gameid });
    },
    requestPlayerStatus: () => {
      socket.emit("getPlayerStatus", { gameid: get().gameid });
    },
    requestStoreState: () => {
      socket.emit("requestStoreState", { gameid: get().gameid });
    },
    purchaseItem: (item) => {
      const { gameid, username, storeQuantities, storeConfig } = get();
      // Only custom items run out.
      const soldOut = item.category === "custom" && storeQuantities[item.id] === 0;
      if (!canAfford(item.price, item.category) || soldOut) return;
      if (storeConfig[item.id]?.enabled === false) return;
      socket.emit("purchaseItem", { gameid, username, item });
    },
    purchaseIcing: () => {
      const { gameid, username, unlocks } = get();
      if (!canAfford(ICING_PRICE) || unlocks.icing) return;
      socket.emit("purchaseIcing", { gameid, username });
    },
    purchaseDesign: (designId) => {
      const { gameid, username, unlocks } = get();
      if (!canAfford(DESIGN_PRICE) || unlocks.designs.includes(designId)) return;
      socket.emit("purchaseDesign", { gameid, username, designId });
    },
    useItem: (item) => {
      const { gameid, username } = get();
      socket.emit("useItem", { gameid, username, item });
    },
    useCustomItem: (itemId) => {
      socket.emit("useCustomItem", { gameid: get().gameid, itemId });
    },
    confirmHandsWashed: () => {
      socket.emit("confirmHandsWashed", { gameid: get().gameid });
    },
    applyDebuff: (target, debuff) => {
      const { gameid } = get();
      socket.emit("applyDebuff", { gameid, target, debuff });
    },
    endGame: () => {
      socket.emit("endGame", { gameid: get().gameid });
    },
    adjustTimer: (delta) => {
      socket.emit("adjustTimer", { gameid: get().gameid, delta });
    },
    pauseTimer: () => {
      socket.emit("pauseTimer", { gameid: get().gameid });
    },
    resumeTimer: () => {
      socket.emit("resumeTimer", { gameid: get().gameid });
    },
    requestHostPlayers: () => {
      socket.emit("requestHostPlayers", { gameid: get().gameid });
    },
    requestEventLog: () => {
      socket.emit("getEventLog", { gameid: get().gameid });
    },
    adjustPlayerPoints: (username, delta) => {
      socket.emit("adjustPlayerPoints", { gameid: get().gameid, username, delta });
    },
    hostAddBuff: (username, buffId) => {
      socket.emit("hostAddBuff", { gameid: get().gameid, username, buffId });
    },
    hostAddDebuff: (username, debuffId) => {
      socket.emit("hostAddDebuff", { gameid: get().gameid, username, debuffId });
    },
    hostRemoveBuff: (username, buffId) => {
      socket.emit("hostRemoveBuff", { gameid: get().gameid, username, buffId });
    },
    hostRemoveDebuff: (username, debuffId) => {
      socket.emit("hostRemoveDebuff", { gameid: get().gameid, username, debuffId });
    },
    updateStoreConfig: (itemId, itemName, patch) => {
      socket.emit("updateStoreConfig", { gameid: get().gameid, itemId, itemName, ...patch });
    },
    addTime: (seconds) => {
      socket.emit("addTime", { gameid: get().gameid, seconds });
    },
    requestGameResults: () => {
      socket.emit("getGameResults", { gameid: get().gameid });
    },
    endSession: () => {
      socket.emit("endSession", { gameid: get().gameid });
    },
    rejoinStoredSession: () => {
      const stored = readStoredSession();
      if (!stored) return false;
      set({ restoring: true });
      socket.emit("rejoinGame", { gameid: stored.gameid, token: stored.token });
      return true;
    },
    clearRestoreRoute: () => set({ restoreRoute: null }),
    clearNotice: () => set({ notice: null }),
    requestDisconnectedSeats: (gameid) => {
      socket.emit("getDisconnectedPlayers", { gameid });
    },
    claimSeat: (gameid, seat) => {
      set({ joinError: null });
      socket.emit("claimSeat", { gameid, seat });
    },
    clearJoinState: () => set({ seatList: null, joinError: null }),
    requestMinigameState: () => {
      socket.emit("getMinigameState", { gameid: get().gameid });
    },
    startMinigame: (game) => {
      set({ minigameNotice: null });
      socket.emit("minigameStart", { gameid: get().gameid, game });
    },
    completeMinigame: (result) => {
      const { gameid, activeMinigame } = get();
      if (!activeMinigame) return;
      socket.emit("minigameComplete", { gameid, playId: activeMinigame.playId, result });
    },
    submitGuess: (guess) => {
      const { gameid, activeMinigame } = get();
      if (!activeMinigame) return;
      socket.emit("numberGuess", { gameid, playId: activeMinigame.playId, guess });
    },
    submitTriviaAnswer: (questionIndex, answerIndex) => {
      const { gameid, activeMinigame } = get();
      if (!activeMinigame) return;
      socket.emit("triviaAnswer", { gameid, playId: activeMinigame.playId, questionIndex, answerIndex });
    },
    cancelMinigame: () => {
      const { gameid, activeMinigame } = get();
      if (!activeMinigame) return;
      socket.emit("minigameCancel", { gameid, playId: activeMinigame.playId });
      set({ activeMinigame: null });
    },
    clearMinigameResult: () => set({ lastMinigameResult: null }),
  };
});
