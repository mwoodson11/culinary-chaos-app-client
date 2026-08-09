import { beforeEach, describe, expect, it, vi } from "vitest";

const listeners = vi.hoisted(
  () => new Map<string, (payload: unknown) => void>(),
);

vi.mock("../socket", () => ({
  socket: {
    on: vi.fn((event: string, handler: (payload: unknown) => void) => {
      listeners.set(event, handler);
    }),
    emit: vi.fn(),
  },
}));

import { socket } from "../socket";
import { useGameSessionStore } from "./gameSessionStore";

const DEFAULT_GAME_SETTINGS = { gameTimeMinutes: 20, startingPoints: 100 };
const DEFAULT_TIMER_STATE = { timeRemaining: 0, isRunning: false };
const DEFAULT_UNLOCKS = { ingredients: [], designs: [], icing: false };

describe("gameSessionStore", () => {
  beforeEach(() => {
    useGameSessionStore.setState({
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
    });
    vi.clearAllMocks();
  });

  it("createGame sets role to host and emits createGame", () => {
    useGameSessionStore.getState().createGame("baking");

    expect(useGameSessionStore.getState().role).toBe("host");
    expect(useGameSessionStore.getState().username).toBeNull();
    expect(socket.emit).toHaveBeenCalledWith("createGame", {
      gameType: "baking",
    });
  });

  it("joinGame sets username/role and emits joinGame", () => {
    useGameSessionStore.getState().joinGame("John", "1001");

    expect(useGameSessionStore.getState().username).toBe("John");
    expect(useGameSessionStore.getState().role).toBe("player");
    expect(socket.emit).toHaveBeenCalledWith("joinGame", {
      username: "John",
      gameid: "1001",
    });
  });

  it("updates state when the server emits roomUpdate", () => {
    listeners.get("roomUpdate")?.({
      gameid: "1001",
      gameType: "baking",
      players: ["Mark"],
      recipe: [{ id: "layer-cake", name: "Layer Cake" }],
      gameSettings: { gameTimeMinutes: 15, startingPoints: 200 },
    });

    expect(useGameSessionStore.getState().gameid).toBe("1001");
    expect(useGameSessionStore.getState().gameType).toBe("baking");
    expect(useGameSessionStore.getState().players).toEqual(["Mark"]);
    expect(useGameSessionStore.getState().selectedRecipe).toEqual([
      { id: "layer-cake", name: "Layer Cake" },
    ]);
    expect(useGameSessionStore.getState().gameSettings).toEqual({
      gameTimeMinutes: 15,
      startingPoints: 200,
    });
  });

  it("sets usernameTaken when the server emits usernameTaken", () => {
    listeners.get("usernameTaken")?.(undefined);

    expect(useGameSessionStore.getState().usernameTaken).toBe(true);
  });

  it("clearUsernameTaken resets the flag", () => {
    useGameSessionStore.setState({ usernameTaken: true });
    useGameSessionStore.getState().clearUsernameTaken();

    expect(useGameSessionStore.getState().usernameTaken).toBe(false);
  });

  it("updateRecipeSelection sets selectedRecipe and emits updateLobbySelection", () => {
    useGameSessionStore.setState({ gameid: "1001" });
    const recipe = [{ id: "layer-cake", name: "Layer Cake" }];

    useGameSessionStore.getState().updateRecipeSelection(recipe);

    expect(useGameSessionStore.getState().selectedRecipe).toEqual(recipe);
    expect(socket.emit).toHaveBeenCalledWith("updateLobbySelection", {
      gameid: "1001",
      recipe,
      gameSettings: DEFAULT_GAME_SETTINGS,
    });
  });

  it("updateGameSettings sets gameSettings and emits updateLobbySelection", () => {
    useGameSessionStore.setState({ gameid: "1001" });
    const settings = { gameTimeMinutes: 15, startingPoints: 200 };

    useGameSessionStore.getState().updateGameSettings(settings);

    expect(useGameSessionStore.getState().gameSettings).toEqual(settings);
    expect(socket.emit).toHaveBeenCalledWith("updateLobbySelection", {
      gameid: "1001",
      recipe: [],
      gameSettings: settings,
    });
  });

  it("leaveGame emits leaveGame and resets session state", () => {
    useGameSessionStore.setState({
      gameid: "1001",
      gameType: "baking",
      username: "John",
      role: "player",
      players: ["John"],
      selectedRecipe: [{ id: "layer-cake", name: "Layer Cake" }],
      gameSettings: { gameTimeMinutes: 15, startingPoints: 200 },
      unlocks: { ingredients: ["flour"], designs: [], icing: false },
    });

    useGameSessionStore.getState().leaveGame();

    expect(socket.emit).toHaveBeenCalledWith("leaveGame", { gameid: "1001" });
    expect(useGameSessionStore.getState().gameid).toBeNull();
    expect(useGameSessionStore.getState().players).toEqual([]);
    expect(useGameSessionStore.getState().selectedRecipe).toEqual([]);
    expect(useGameSessionStore.getState().gameSettings).toEqual(
      DEFAULT_GAME_SETTINGS,
    );
    expect(useGameSessionStore.getState().unlocks).toEqual(DEFAULT_UNLOCKS);
  });

  it("startGame emits startGame with gameid, recipe, and settings", () => {
    useGameSessionStore.setState({
      gameid: "1001",
      selectedRecipe: [{ id: "layer-cake", name: "Layer Cake" }],
      gameSettings: { gameTimeMinutes: 15, startingPoints: 200 },
    });

    useGameSessionStore.getState().startGame();

    expect(socket.emit).toHaveBeenCalledWith("startGame", {
      gameid: "1001",
      recipe: [{ id: "layer-cake", name: "Layer Cake" }],
      settings: { gameTimeMinutes: 15, startingPoints: 200 },
    });
  });

  it("sets gameStarted, sets rulesStep to intro, resets gameLive when the server emits gameStart", () => {
    useGameSessionStore.setState({ rulesStep: "countdown", gameLive: true });

    listeners.get("gameStart")?.(undefined);

    expect(useGameSessionStore.getState().gameStarted).toBe(true);
    expect(useGameSessionStore.getState().rulesStep).toBe("intro");
    expect(useGameSessionStore.getState().gameLive).toBe(false);
  });

  it("sets rulesStep to rules when the server emits hostNavigatingToRules", () => {
    listeners.get("hostNavigatingToRules")?.(undefined);
    expect(useGameSessionStore.getState().rulesStep).toBe("rules");
  });

  it("sets rulesStep to countdown when the server emits hostNavigatingToRecipeDisplay", () => {
    listeners.get("hostNavigatingToRecipeDisplay")?.(undefined);
    expect(useGameSessionStore.getState().rulesStep).toBe("countdown");
  });

  it("sets gameLive when the server emits moveToGame", () => {
    listeners.get("moveToGame")?.(undefined);
    expect(useGameSessionStore.getState().gameLive).toBe(true);
  });

  it("advanceToRules emits hostNavigatingToRules with gameid", () => {
    useGameSessionStore.setState({ gameid: "1001" });
    useGameSessionStore.getState().advanceToRules();
    expect(socket.emit).toHaveBeenCalledWith("hostNavigatingToRules", {
      gameid: "1001",
    });
  });

  it("advanceToCountdown emits hostNavigatingToRecipeDisplay with gameid", () => {
    useGameSessionStore.setState({ gameid: "1001" });
    useGameSessionStore.getState().advanceToCountdown();
    expect(socket.emit).toHaveBeenCalledWith("hostNavigatingToRecipeDisplay", {
      gameid: "1001",
    });
  });

  it("sets timerState when the server emits timerUpdate", () => {
    listeners.get("timerUpdate")?.({ timeRemaining: 840, isRunning: true });
    expect(useGameSessionStore.getState().timerState).toEqual({
      timeRemaining: 840,
      isRunning: true,
    });
  });

  it("sets timerState when the server emits timerState", () => {
    listeners.get("timerState")?.({ timeRemaining: 900, isRunning: false });
    expect(useGameSessionStore.getState().timerState).toEqual({
      timeRemaining: 900,
      isRunning: false,
    });
  });

  it("clears isRunning when the server emits timerExpired", () => {
    useGameSessionStore.setState({
      timerState: { timeRemaining: 0, isRunning: true },
    });
    listeners.get("timerExpired")?.(undefined);
    expect(useGameSessionStore.getState().timerState).toEqual({
      timeRemaining: 0,
      isRunning: false,
    });
  });

  it("updates playerPoints and points when the server emits pointsUpdate for the current user", () => {
    useGameSessionStore.setState({ username: "John", points: 100 });
    listeners.get("pointsUpdate")?.({ username: "John", points: 150 });

    expect(useGameSessionStore.getState().points).toBe(150);
    expect(useGameSessionStore.getState().playerPoints).toEqual({ John: 150 });
  });

  it("updates playerPoints but not points when pointsUpdate is for another player", () => {
    useGameSessionStore.setState({ username: "John", points: 100 });
    listeners.get("pointsUpdate")?.({ username: "Mark", points: 150 });

    expect(useGameSessionStore.getState().points).toBe(100);
    expect(useGameSessionStore.getState().playerPoints).toEqual({ Mark: 150 });
  });

  it("sets playerPoints and the current user's points when the server emits playerStatus", () => {
    useGameSessionStore.setState({ username: "John" });
    listeners.get("playerStatus")?.({ John: 120, Mark: 80 });

    expect(useGameSessionStore.getState().playerPoints).toEqual({
      John: 120,
      Mark: 80,
    });
    expect(useGameSessionStore.getState().points).toBe(120);
  });

  it("requestTimerState emits requestTimerState with gameid", () => {
    useGameSessionStore.setState({ gameid: "1001" });
    useGameSessionStore.getState().requestTimerState();
    expect(socket.emit).toHaveBeenCalledWith("requestTimerState", {
      gameid: "1001",
    });
  });

  it("requestPlayerStatus emits getPlayerStatus with gameid", () => {
    useGameSessionStore.setState({ gameid: "1001" });
    useGameSessionStore.getState().requestPlayerStatus();
    expect(socket.emit).toHaveBeenCalledWith("getPlayerStatus", {
      gameid: "1001",
    });
  });

  it("toggleIngredientCollected adds an ingredient id that isn't collected yet", () => {
    useGameSessionStore.getState().toggleIngredientCollected("flour");

    expect(useGameSessionStore.getState().unlocks.ingredients).toEqual([
      "flour",
    ]);
  });

  it("toggleIngredientCollected removes an ingredient id that's already collected", () => {
    useGameSessionStore.setState({
      unlocks: { ingredients: ["flour", "sugar"], designs: [], icing: false },
    });

    useGameSessionStore.getState().toggleIngredientCollected("flour");

    expect(useGameSessionStore.getState().unlocks.ingredients).toEqual([
      "sugar",
    ]);
  });
});
