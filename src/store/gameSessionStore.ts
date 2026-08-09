import { create } from "zustand";
import { socket } from "../socket";
import type {
  GameSettings,
  GameType,
  PlayerUnlocks,
  RecipeOption,
  Role,
  RulesStep,
  TimerState,
} from "../types/game";

const DEFAULT_GAME_SETTINGS: GameSettings = {
  gameTimeMinutes: 20,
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

interface RoomUpdatePayload {
  gameid: string;
  gameType: GameType;
  players: string[];
  recipe: RecipeOption[];
  gameSettings: GameSettings;
}

interface GameSessionState {
  gameid: string | null;
  gameType: GameType | null;
  username: string | null;
  role: Role | null;
  players: string[];
  usernameTaken: boolean;
  selectedRecipe: RecipeOption[];
  gameSettings: GameSettings;
  gameStarted: boolean;
  rulesStep: RulesStep;
  gameLive: boolean;
  points: number;
  playerPoints: Record<string, number>;
  timerState: TimerState;
  unlocks: PlayerUnlocks;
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
  toggleIngredientCollected: (ingredientId: string) => void;
}

export const useGameSessionStore = create<GameSessionState>((set, get) => {
  socket.on("roomUpdate", (payload: RoomUpdatePayload) => {
    set({
      gameid: payload.gameid,
      gameType: payload.gameType,
      players: payload.players,
      selectedRecipe: payload.recipe,
      gameSettings: payload.gameSettings,
    });
  });

  socket.on("usernameTaken", () => {
    set({ usernameTaken: true });
  });

  socket.on("gameStart", () => {
    set({ gameStarted: true, rulesStep: "intro", gameLive: false });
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

  socket.on("timerUpdate", (payload: TimerState) => {
    set({ timerState: payload });
  });

  socket.on("timerState", (payload: TimerState) => {
    set({ timerState: payload });
  });

  socket.on("timerExpired", () => {
    set((state) => ({
      timerState: { ...state.timerState, isRunning: false },
    }));
  });

  socket.on("pointsUpdate", (payload: { username: string; points: number }) => {
    set((state) => ({
      playerPoints: { ...state.playerPoints, [payload.username]: payload.points },
      points: payload.username === state.username ? payload.points : state.points,
    }));
  });

  socket.on("playerStatus", (payload: Record<string, number>) => {
    set((state) => ({
      playerPoints: payload,
      points: state.username ? (payload[state.username] ?? state.points) : state.points,
    }));
  });

  return {
    gameid: null,
    gameType: null,
    username: null,
    role: null,
    players: [],
    usernameTaken: false,
    selectedRecipe: [],
    gameSettings: DEFAULT_GAME_SETTINGS,
    gameStarted: false,
    rulesStep: "intro",
    gameLive: false,
    points: 0,
    playerPoints: {},
    timerState: DEFAULT_TIMER_STATE,
    unlocks: DEFAULT_UNLOCKS,
    createGame: (gameType) => {
      set({ role: "host", usernameTaken: false });
      socket.emit("createGame", { gameType });
    },
    joinGame: (username, gameid) => {
      set({ username, role: "player", usernameTaken: false });
      socket.emit("joinGame", { username, gameid });
    },
    clearUsernameTaken: () => set({ usernameTaken: false }),
    updateRecipeSelection: (recipe) => {
      const { gameid, gameSettings } = get();
      set({ selectedRecipe: recipe });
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
      set({
        gameid: null,
        gameType: null,
        username: null,
        role: null,
        players: [],
        selectedRecipe: [],
        gameSettings: DEFAULT_GAME_SETTINGS,
        unlocks: DEFAULT_UNLOCKS,
      });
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
    // Temporary debug trigger standing in for real Store purchasing (feature 08).
    toggleIngredientCollected: (ingredientId) => {
      set((state) => {
        const collected = state.unlocks.ingredients.includes(ingredientId);
        return {
          unlocks: {
            ...state.unlocks,
            ingredients: collected
              ? state.unlocks.ingredients.filter((id) => id !== ingredientId)
              : [...state.unlocks.ingredients, ingredientId],
          },
        };
      });
    },
  };
});
