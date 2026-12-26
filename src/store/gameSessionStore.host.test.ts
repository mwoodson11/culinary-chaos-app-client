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
import type { ActiveEffect, HostPlayerStatus } from "../types/game";
import { useGameSessionStore } from "./gameSessionStore";

const FREEZE: ActiveEffect = {
  item: { id: "freeze", name: "Freeze Player", category: "debuff", price: 150 },
  expiresAt: 9_999_999_999_999,
  sender: "Host",
};

function emitFromServer(event: string, payload?: unknown) {
  const handler = listeners.get(event);
  if (!handler) throw new Error(`no listener for ${event}`);
  handler(payload);
}

describe("gameSessionStore — host control panel", () => {
  beforeEach(() => {
    useGameSessionStore.getState().leaveGame();
    useGameSessionStore.setState({ gameid: "1001" });
    vi.clearAllMocks();
  });

  describe("game end", () => {
    it("gameEnded sets gameEnded and stops the local clock", () => {
      useGameSessionStore.setState({ timerState: { timeRemaining: 90, isRunning: true } });

      emitFromServer("gameEnded");

      expect(useGameSessionStore.getState().gameEnded).toBe(true);
      expect(useGameSessionStore.getState().timerState).toEqual({
        timeRemaining: 90,
        isRunning: false,
      });
    });

    it("leaveGame resets gameEnded and the rest of the game lifecycle flags", () => {
      useGameSessionStore.setState({
        gameEnded: true,
        gameStarted: true,
        gameLive: true,
        eventLog: [{ id: 1, message: "x", timestamp: 1, category: "system" }],
        hostPlayers: [{ username: "John", points: 1, activeBuffs: {}, activeDebuffs: {} }],
        storeConfig: { flour: { price: 5 } },
      });

      useGameSessionStore.getState().leaveGame();

      const state = useGameSessionStore.getState();
      expect(state.gameEnded).toBe(false);
      expect(state.gameStarted).toBe(false);
      expect(state.gameLive).toBe(false);
      expect(state.eventLog).toEqual([]);
      expect(state.hostPlayers).toEqual([]);
      expect(state.storeConfig).toEqual({});
    });

    it("endGame emits endGame", () => {
      useGameSessionStore.getState().endGame();
      expect(socket.emit).toHaveBeenCalledWith("endGame", { gameid: "1001" });
    });
  });

  describe("timer actions", () => {
    it("emits adjustTimer, pauseTimer, and resumeTimer", () => {
      const state = useGameSessionStore.getState();
      state.adjustTimer(-60);
      state.pauseTimer();
      state.resumeTimer();

      expect(socket.emit).toHaveBeenCalledWith("adjustTimer", { gameid: "1001", delta: -60 });
      expect(socket.emit).toHaveBeenCalledWith("pauseTimer", { gameid: "1001" });
      expect(socket.emit).toHaveBeenCalledWith("resumeTimer", { gameid: "1001" });
    });
  });

  describe("active effects", () => {
    it("activeEffectsUpdate replaces (not merges) the player's effects, so a host removal clears Freeze", () => {
      useGameSessionStore.setState({ activeDebuffs: { freeze: FREEZE } });

      emitFromServer("activeEffectsUpdate", {
        username: "John",
        activeBuffs: {},
        activeDebuffs: {},
      });

      expect(useGameSessionStore.getState().activeDebuffs).toEqual({});
    });
  });

  describe("host player status", () => {
    const john: HostPlayerStatus = { username: "John", points: 100, activeBuffs: {}, activeDebuffs: {} };
    const mark: HostPlayerStatus = { username: "Mark", points: 50, activeBuffs: {}, activeDebuffs: {} };

    it("hostPlayersUpdate replaces the host's player list", () => {
      emitFromServer("hostPlayersUpdate", { players: [john, mark] });
      expect(useGameSessionStore.getState().hostPlayers).toEqual([john, mark]);
    });

    it("pointsUpdate merges points into the host's player list", () => {
      useGameSessionStore.setState({ hostPlayers: [john, mark] });

      emitFromServer("pointsUpdate", { username: "Mark", points: 75 });

      expect(useGameSessionStore.getState().hostPlayers).toEqual([john, { ...mark, points: 75 }]);
    });

    it("emits the host player events", () => {
      const state = useGameSessionStore.getState();
      state.requestHostPlayers();
      state.adjustPlayerPoints("John", -25);
      state.hostAddBuff("John", "haggler");
      state.hostAddDebuff("John", "freeze");
      state.hostRemoveBuff("John", "haggler");
      state.hostRemoveDebuff("John", "freeze");

      expect(socket.emit).toHaveBeenCalledWith("requestHostPlayers", { gameid: "1001" });
      expect(socket.emit).toHaveBeenCalledWith("adjustPlayerPoints", {
        gameid: "1001",
        username: "John",
        delta: -25,
      });
      expect(socket.emit).toHaveBeenCalledWith("hostAddBuff", {
        gameid: "1001",
        username: "John",
        buffId: "haggler",
      });
      expect(socket.emit).toHaveBeenCalledWith("hostAddDebuff", {
        gameid: "1001",
        username: "John",
        debuffId: "freeze",
      });
      expect(socket.emit).toHaveBeenCalledWith("hostRemoveBuff", {
        gameid: "1001",
        username: "John",
        buffId: "haggler",
      });
      expect(socket.emit).toHaveBeenCalledWith("hostRemoveDebuff", {
        gameid: "1001",
        username: "John",
        debuffId: "freeze",
      });
    });
  });

  describe("event log", () => {
    it("eventLog replaces the log and eventLogEntry appends to it", () => {
      const first = { id: 1, message: "John bought Flour for 15 points", timestamp: 1, category: "purchase" };
      const second = { id: 2, message: "Host paused the timer", timestamp: 2, category: "host" };

      emitFromServer("eventLog", { entries: [first] });
      emitFromServer("eventLogEntry", { entry: second });

      expect(useGameSessionStore.getState().eventLog).toEqual([first, second]);
    });

    it("requestEventLog emits getEventLog", () => {
      useGameSessionStore.getState().requestEventLog();
      expect(socket.emit).toHaveBeenCalledWith("getEventLog", { gameid: "1001" });
    });
  });

  describe("store config", () => {
    it("storeUpdate stores the config alongside quantities", () => {
      emitFromServer("storeUpdate", {
        quantities: { flour: 9 },
        config: { flour: { price: 30 }, whisk: { enabled: false } },
      });

      expect(useGameSessionStore.getState().storeQuantities).toEqual({ flour: 9 });
      expect(useGameSessionStore.getState().storeConfig).toEqual({
        flour: { price: 30 },
        whisk: { enabled: false },
      });
    });

    it("updateStoreConfig emits the patch with the item name for the log", () => {
      useGameSessionStore.getState().updateStoreConfig("whisk", "Whisk", { enabled: false });

      expect(socket.emit).toHaveBeenCalledWith("updateStoreConfig", {
        gameid: "1001",
        itemId: "whisk",
        itemName: "Whisk",
        enabled: false,
      });
    });

    it("purchaseItem does not emit for a host-disabled item", () => {
      useGameSessionStore.setState({
        username: "John",
        points: 100,
        storeConfig: { whisk: { enabled: false } },
      });

      useGameSessionStore
        .getState()
        .purchaseItem({ id: "whisk", name: "Whisk", category: "tool", price: 15 });

      expect(socket.emit).not.toHaveBeenCalled();
    });
  });
});
