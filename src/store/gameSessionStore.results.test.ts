import { beforeEach, describe, expect, it, vi } from "vitest";

const listeners = vi.hoisted(() => new Map<string, (payload?: unknown) => void>());

vi.mock("../socket", () => ({
  socket: {
    on: vi.fn((event: string, handler: (payload?: unknown) => void) => {
      listeners.set(event, handler);
    }),
    emit: vi.fn(),
  },
}));

import { socket } from "../socket";
import type { GameResults } from "../types/game";
import { useGameSessionStore } from "./gameSessionStore";

const RESULTS: GameResults = {
  players: [
    {
      username: "Mark",
      points: 140,
      stats: {
        pointsEarned: 40,
        buffsUsed: 1,
        debuffsApplied: 0,
        debuffsAffectedBy: 0,
        pointsStolen: 0,
        debuffsDeflected: 0,
      },
    },
  ],
};

function emitFromServer(event: string, payload?: unknown) {
  const handler = listeners.get(event);
  if (!handler) throw new Error(`no listener for ${event}`);
  handler(payload);
}

describe("gameSessionStore — time's up and results", () => {
  beforeEach(() => {
    useGameSessionStore.getState().leaveGame();
    useGameSessionStore.setState({ gameid: "1001", username: "Mark", role: "player" });
    vi.clearAllMocks();
  });

  describe("time's up", () => {
    it("timerExpired sets timeUp and stops the local clock", () => {
      useGameSessionStore.setState({ timerState: { timeRemaining: 1, isRunning: true } });

      emitFromServer("timerExpired");

      expect(useGameSessionStore.getState().timeUp).toBe(true);
      expect(useGameSessionStore.getState().timerState.isRunning).toBe(false);
    });

    it("timer payloads update timeUp, so an extension clears it", () => {
      useGameSessionStore.setState({ timeUp: true });

      emitFromServer("timerUpdate", { timeRemaining: 60, isRunning: true, timeUp: false });

      expect(useGameSessionStore.getState().timeUp).toBe(false);
      expect(useGameSessionStore.getState().timerState).toEqual({ timeRemaining: 60, isRunning: true });
    });

    it("timer payloads say whether buffs and debuffs are off", () => {
      emitFromServer("timerUpdate", { timeRemaining: 300, isRunning: true, timeUp: false, effectsLocked: true });
      expect(useGameSessionStore.getState().effectsLocked).toBe(true);
      emitFromServer("timerUpdate", { timeRemaining: 360, isRunning: true, timeUp: false, effectsLocked: false });
      expect(useGameSessionStore.getState().effectsLocked).toBe(false);
    });

    it("a late timerState with timeUp true puts the client into time's up", () => {
      emitFromServer("timerState", { timeRemaining: 0, isRunning: false, timeUp: true });

      expect(useGameSessionStore.getState().timeUp).toBe(true);
    });

    it("addTime emits addTime with the seconds", () => {
      useGameSessionStore.getState().addTime(180);
      expect(socket.emit).toHaveBeenCalledWith("addTime", { gameid: "1001", seconds: 180 });
    });
  });

  describe("results", () => {
    it("gameEnded stores the frozen results and clears timeUp", () => {
      useGameSessionStore.setState({ timeUp: true });

      emitFromServer("gameEnded", { results: RESULTS });

      const state = useGameSessionStore.getState();
      expect(state.gameEnded).toBe(true);
      expect(state.timeUp).toBe(false);
      expect(state.gameResults).toEqual(RESULTS);
    });

    it("gameResults stores the results", () => {
      emitFromServer("gameResults", { results: RESULTS });
      expect(useGameSessionStore.getState().gameResults).toEqual(RESULTS);
    });

    it("requestGameResults and endSession emit their events", () => {
      useGameSessionStore.getState().requestGameResults();
      useGameSessionStore.getState().endSession();

      expect(socket.emit).toHaveBeenCalledWith("getGameResults", { gameid: "1001" });
      expect(socket.emit).toHaveBeenCalledWith("endSession", { gameid: "1001" });
    });
  });

  describe("leaving", () => {
    it("sessionEnded resets the whole session without emitting leaveGame", () => {
      useGameSessionStore.setState({ gameEnded: true, gameResults: RESULTS, timeUp: true });

      emitFromServer("sessionEnded");

      const state = useGameSessionStore.getState();
      expect(state.gameid).toBeNull();
      expect(state.gameEnded).toBe(false);
      expect(state.gameResults).toBeNull();
      expect(state.timeUp).toBe(false);
      expect(socket.emit).not.toHaveBeenCalled();
    });

    it("leaveGame clears results and timeUp", () => {
      useGameSessionStore.setState({ gameResults: RESULTS, timeUp: true });

      useGameSessionStore.getState().leaveGame();

      expect(useGameSessionStore.getState().gameResults).toBeNull();
      expect(useGameSessionStore.getState().timeUp).toBe(false);
    });
  });
});
