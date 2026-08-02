import { create } from "zustand";
import { socket } from "../socket";
import type { GameType, Role } from "../types/game";

interface RoomUpdatePayload {
  gameid: string;
  gameType: GameType;
  players: string[];
}

interface GameSessionState {
  gameid: string | null;
  gameType: GameType | null;
  username: string | null;
  role: Role | null;
  players: string[];
  usernameTaken: boolean;
  createGame: (gameType: GameType) => void;
  joinGame: (username: string, gameid: string) => void;
  clearUsernameTaken: () => void;
}

export const useGameSessionStore = create<GameSessionState>((set) => {
  socket.on("roomUpdate", (payload: RoomUpdatePayload) => {
    set({
      gameid: payload.gameid,
      gameType: payload.gameType,
      players: payload.players,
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
    createGame: (gameType) => {
      set({ role: "host", usernameTaken: false });
      socket.emit("createGame", { gameType });
    },
    joinGame: (username, gameid) => {
      set({ username, role: "player", usernameTaken: false });
      socket.emit("joinGame", { username, gameid });
    },
    clearUsernameTaken: () => set({ usernameTaken: false }),
  };
});
