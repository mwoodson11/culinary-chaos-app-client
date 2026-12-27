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

import { readStoredSession, writeStoredSession } from "../session/storedSession";
import { socket } from "../socket";
import type { RejoinSnapshot } from "../types/game";
import { useGameSessionStore } from "./gameSessionStore";

function emitFromServer(event: string, payload?: unknown) {
  const handler = listeners.get(event);
  if (!handler) throw new Error(`no listener for ${event}`);
  handler(payload);
}

function snapshot(overrides: Partial<RejoinSnapshot> = {}): RejoinSnapshot {
  return {
    gameid: "1234",
    gameType: "design",
    role: "player",
    username: "Mark",
    phase: "playing",
    gameStarted: true,
    gameEnded: false,
    players: ["John", "Mark"],
    recipe: [{ id: "snowman", name: "Snowman" }],
    recipeCount: 1,
    gameSettings: { gameTimeMinutes: 15, startingPoints: 100 },
    timer: { timeRemaining: 420, isRunning: true, timeUp: false, debuffsOpenIn: 60 },
    playerPoints: { John: 80, Mark: 340 },
    storeQuantities: { flour: 7 },
    storeConfig: { flour: { price: 20 } },
    results: null,
    hostConnected: true,
    self: {
      points: 340,
      inventory: [{ id: "haggler", name: "Haggler", category: "buff", price: 100 }],
      unlocks: { ingredients: ["flour"], designs: ["snowman"], icing: true },
      activeBuffs: {
        haggler: {
          item: { id: "haggler", name: "Haggler", category: "buff", price: 100 },
          expiresAt: 9_999_999_999_999,
        },
      },
      activeDebuffs: {},
      protectedUntil: 9_999_999_999_999,
    },
    ...overrides,
  };
}

describe("gameSessionStore — session restore", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    useGameSessionStore.getState().leaveGame();
    useGameSessionStore.setState({ notice: null, restoreRoute: null });
    vi.clearAllMocks();
  });

  describe("stored session", () => {
    it("saves the seat token on sessionIssued", () => {
      emitFromServer("sessionIssued", { gameid: "1234", token: "tok", role: "player", username: "Mark" });
      expect(readStoredSession()).toEqual({ gameid: "1234", token: "tok", role: "player" });
    });

    it.each([
      ["leaveGame", () => useGameSessionStore.getState().leaveGame()],
      ["sessionEnded", () => emitFromServer("sessionEnded")],
      ["seatTakenOver", () => emitFromServer("seatTakenOver")],
      ["rejoinFailed", () => emitFromServer("rejoinFailed", { gameid: "1234" })],
    ])("clears the stored session on %s", (_label, trigger) => {
      writeStoredSession({ gameid: "1234", token: "tok", role: "player" });
      trigger();
      expect(readStoredSession()).toBeNull();
    });

    it("rejoinStoredSession emits rejoinGame with the stored token, or returns false", () => {
      expect(useGameSessionStore.getState().rejoinStoredSession()).toBe(false);
      expect(socket.emit).not.toHaveBeenCalled();

      writeStoredSession({ gameid: "1234", token: "tok", role: "host" });
      expect(useGameSessionStore.getState().rejoinStoredSession()).toBe(true);
      expect(socket.emit).toHaveBeenCalledWith("rejoinGame", { gameid: "1234", token: "tok" });
      expect(useGameSessionStore.getState().restoring).toBe(true);
    });
  });

  describe("applying the snapshot", () => {
    it("restores a mid-game player's full state and routes to gameplay", () => {
      useGameSessionStore.setState({ restoring: true });

      emitFromServer("rejoinSuccess", snapshot());

      const state = useGameSessionStore.getState();
      expect(state).toMatchObject({
        gameid: "1234",
        role: "player",
        username: "Mark",
        gameStarted: true,
        gameLive: true,
        points: 340,
        timerState: { timeRemaining: 420, isRunning: true },
        timeUp: false,
        unlocks: { designs: ["snowman"], icing: true },
        storeQuantities: { flour: 7 },
        debuffsOpenIn: 60,
        protectedUntil: 9_999_999_999_999,
        storeConfig: { flour: { price: 20 } },
        restoring: false,
        restoreRoute: "/game/play",
      });
      expect(state.inventory.map((item) => item.id)).toEqual(["haggler"]);
      expect(Object.keys(state.activeBuffs)).toEqual(["haggler"]);
    });

    it("restores the host with no player state", () => {
      emitFromServer("rejoinSuccess", snapshot({ role: "host", username: null, self: null }));

      expect(useGameSessionStore.getState()).toMatchObject({
        role: "host",
        username: null,
        points: 0,
        inventory: [],
      });
    });

    it("routes a rules-step rejoin to that exact step", () => {
      emitFromServer("rejoinSuccess", snapshot({ phase: "rules" }));

      expect(useGameSessionStore.getState()).toMatchObject({
        restoreRoute: "/game/rules",
        rulesStep: "rules",
        gameLive: false,
      });
    });

    it("restores time's up", () => {
      emitFromServer(
        "rejoinSuccess",
        snapshot({ timer: { timeRemaining: 0, isRunning: false, timeUp: true } }),
      );
      expect(useGameSessionStore.getState().timeUp).toBe(true);
    });

    it("routes an ended game to the results with the frozen results", () => {
      const results = { players: [] };
      emitFromServer("rejoinSuccess", snapshot({ gameEnded: true, results }));

      expect(useGameSessionStore.getState()).toMatchObject({
        gameEnded: true,
        gameResults: results,
        restoreRoute: "/game/results",
      });
    });

    it("routes a lobby rejoin to the lobby", () => {
      emitFromServer(
        "rejoinSuccess",
        snapshot({ phase: "lobby", gameStarted: false, recipe: [], self: null }),
      );
      expect(useGameSessionStore.getState()).toMatchObject({
        restoreRoute: "/lobby",
        gameStarted: false,
      });
    });
  });

  describe("other session events", () => {
    it("tracks the host's connection", () => {
      emitFromServer("hostConnectionChanged", { connected: false });
      expect(useGameSessionStore.getState().hostConnected).toBe(false);
      emitFromServer("hostConnectionChanged", { connected: true });
      expect(useGameSessionStore.getState().hostConnected).toBe(true);
    });

    it("seatTakenOver resets the session, routes home, and leaves a notice", () => {
      useGameSessionStore.setState({ gameid: "1234", points: 50 });

      emitFromServer("seatTakenOver");

      expect(useGameSessionStore.getState()).toMatchObject({
        gameid: null,
        points: 0,
        restoreRoute: "/",
        notice: "Your seat was taken over on another device.",
      });
    });

    it("rejoinFailed resets and routes home", () => {
      useGameSessionStore.setState({ restoring: true });
      emitFromServer("rejoinFailed", { gameid: "1234" });
      expect(useGameSessionStore.getState()).toMatchObject({ restoring: false, restoreRoute: "/" });
    });

    it("emits the take-over list request and seat claims", () => {
      useGameSessionStore.getState().requestDisconnectedSeats("1234");
      useGameSessionStore.getState().claimSeat("1234", "host");

      expect(socket.emit).toHaveBeenCalledWith("getDisconnectedPlayers", { gameid: "1234" });
      expect(socket.emit).toHaveBeenCalledWith("claimSeat", { gameid: "1234", seat: "host" });
    });
  });
});
