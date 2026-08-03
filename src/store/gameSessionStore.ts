import { create } from "zustand";
import { socket } from "../socket";
import type { GameSettings, GameType, RecipeOption, Role } from "../types/game";

const DEFAULT_GAME_SETTINGS: GameSettings = {
  gameTimeMinutes: 20,
  startingPoints: 100,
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
  createGame: (gameType: GameType) => void;
  joinGame: (username: string, gameid: string) => void;
  clearUsernameTaken: () => void;
  updateRecipeSelection: (recipe: RecipeOption[]) => void;
  updateGameSettings: (settings: GameSettings) => void;
  leaveGame: () => void;
  startGame: () => void;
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

  return {
    gameid: null,
    gameType: null,
    username: null,
    role: null,
    players: [],
    usernameTaken: false,
    selectedRecipe: [],
    gameSettings: DEFAULT_GAME_SETTINGS,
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
  };
});
