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
import { DESIGN_PRICE, ICING_PRICE } from "../data/designSteps";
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
      inventory: [],
      storeQuantities: {},
      activeBuffs: {},
      activeDebuffs: {},
      lastGameEvent: null,
      viewingEyeInfo: null,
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

  describe("the recipe's game time", () => {
    const YULE_LOG = [{ id: "yule-log", name: "Yule Log" }];
    const LAYER_CAKE = [{ id: "layer-cake", name: "Layer Cake" }];
    const minutes = () => useGameSessionStore.getState().gameSettings.gameTimeMinutes;
    const choose = (recipe: typeof YULE_LOG) => useGameSessionStore.getState().updateRecipeSelection(recipe);

    beforeEach(() => {
      useGameSessionStore.setState({ gameid: "1001", selectedRecipe: [], gameSettings: DEFAULT_GAME_SETTINGS });
    });

    it("is 90 minutes for the Yule Log, sent to everyone", () => {
      choose(YULE_LOG);
      expect(minutes()).toBe(90);
      expect(socket.emit).toHaveBeenLastCalledWith("updateLobbySelection", {
        gameid: "1001",
        recipe: YULE_LOG,
        gameSettings: { ...DEFAULT_GAME_SETTINGS, gameTimeMinutes: 90 },
      });
    });

    it.each([[LAYER_CAKE], [[]]])("goes back to 20 for another recipe, or none", (next) => {
      choose(YULE_LOG);
      choose(next);
      expect(minutes()).toBe(20);
    });

    it("never replaces a time the host entered", () => {
      useGameSessionStore.setState({ gameSettings: { ...DEFAULT_GAME_SETTINGS, gameTimeMinutes: 120 } });
      choose(YULE_LOG);
      expect(minutes()).toBe(120);
      choose(LAYER_CAKE);
      expect(minutes()).toBe(120);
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
      inventory: [{ id: "flour", name: "Flour", category: "ingredient", price: 15 }],
      storeQuantities: { flour: 9 },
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
    expect(useGameSessionStore.getState().inventory).toEqual([]);
    expect(useGameSessionStore.getState().storeQuantities).toEqual({});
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

  it("requestStoreState emits requestStoreState with gameid", () => {
    useGameSessionStore.setState({ gameid: "1001" });
    useGameSessionStore.getState().requestStoreState();
    expect(socket.emit).toHaveBeenCalledWith("requestStoreState", {
      gameid: "1001",
    });
  });

  it("sets storeQuantities when the server emits storeUpdate", () => {
    listeners.get("storeUpdate")?.({ quantities: { flour: 4 } });
    expect(useGameSessionStore.getState().storeQuantities).toEqual({
      flour: 4,
    });
  });

  it("sets inventory and unlocks when the server emits inventoryUpdate", () => {
    const item = { id: "flour", name: "Flour", category: "ingredient", price: 15 };
    listeners.get("inventoryUpdate")?.({
      username: "John",
      inventory: [item],
      unlocks: { ingredients: ["flour"], designs: [], icing: false },
    });

    expect(useGameSessionStore.getState().inventory).toEqual([item]);
    expect(useGameSessionStore.getState().unlocks).toEqual({
      ingredients: ["flour"],
      designs: [],
      icing: false,
    });
  });

  it("purchaseItem emits purchaseItem when the player can afford it and stock remains", () => {
    useGameSessionStore.setState({
      gameid: "1001",
      username: "John",
      points: 100,
      storeQuantities: { flour: 5 },
    });
    const item = { id: "flour", name: "Flour", category: "ingredient" as const, price: 15 };

    useGameSessionStore.getState().purchaseItem(item);

    expect(socket.emit).toHaveBeenCalledWith("purchaseItem", {
      gameid: "1001",
      username: "John",
      item,
    });
  });

  it("purchaseItem does not emit when the player cannot afford the item", () => {
    useGameSessionStore.setState({ gameid: "1001", username: "John", points: 10 });
    const item = { id: "flour", name: "Flour", category: "ingredient" as const, price: 15 };

    useGameSessionStore.getState().purchaseItem(item);

    expect(socket.emit).not.toHaveBeenCalledWith("purchaseItem", expect.anything());
  });

  it("sends purchases the player can only afford with Haggler, until it runs out", () => {
    const haggler = { id: "haggler", name: "Haggler", category: "buff" as const, price: 100 };
    const cleanse = { id: "debuff-cleanse", name: "Debuff Cleanse", category: "buff" as const, price: 80 };
    const buyAll = () => {
      const { purchaseItem, purchaseIcing, purchaseDesign } = useGameSessionStore.getState();
      useGameSessionStore.setState({ points: 60 });
      purchaseItem(cleanse);
      useGameSessionStore.setState({ points: ICING_PRICE * 0.75 });
      purchaseIcing();
      useGameSessionStore.setState({ points: DESIGN_PRICE * 0.75 });
      purchaseDesign("snowman");
    };
    const sent = () => vi.mocked(socket.emit).mock.calls.map(([event]) => event);

    useGameSessionStore.setState({ activeBuffs: { haggler: { item: haggler, expiresAt: Date.now() - 1 } } });
    buyAll();
    expect(sent()).toEqual([]);

    useGameSessionStore.setState({ activeBuffs: { haggler: { item: haggler, expiresAt: Date.now() + 5000 } } });
    buyAll();
    expect(sent()).toEqual(["purchaseItem", "purchaseIcing", "purchaseDesign"]);
  });

  it("purchaseItem does not emit when a custom item is out of stock", () => {
    useGameSessionStore.setState({
      gameid: "1001",
      username: "John",
      points: 100,
      storeQuantities: { "custom-1": 0 },
    });
    const item = { id: "custom-1", name: "Sprinkles", category: "custom" as const, price: 15 };

    useGameSessionStore.getState().purchaseItem(item);

    expect(socket.emit).not.toHaveBeenCalledWith("purchaseItem", expect.anything());
  });

  it("purchaseItem treats an item with no recorded stock as fully stocked", () => {
    useGameSessionStore.setState({
      gameid: "1001",
      username: "John",
      points: 100,
      storeQuantities: {},
    });
    const item = { id: "whisk", name: "Whisk", category: "tool" as const, price: 15 };

    useGameSessionStore.getState().purchaseItem(item);

    expect(socket.emit).toHaveBeenCalledWith("purchaseItem", {
      gameid: "1001",
      username: "John",
      item,
    });
  });

  it("sets unlocks when the server emits icingUnlocked", () => {
    listeners.get("icingUnlocked")?.({
      username: "John",
      unlocks: { ingredients: [], designs: [], icing: true },
    });

    expect(useGameSessionStore.getState().unlocks).toEqual({
      ingredients: [],
      designs: [],
      icing: true,
    });
  });

  it("purchaseIcing emits purchaseIcing when the player can afford it and hasn't unlocked yet", () => {
    useGameSessionStore.setState({ gameid: "1001", username: "John", points: 100 });

    useGameSessionStore.getState().purchaseIcing();

    expect(socket.emit).toHaveBeenCalledWith("purchaseIcing", {
      gameid: "1001",
      username: "John",
    });
  });

  it("purchaseIcing does not emit when the player cannot afford it", () => {
    useGameSessionStore.setState({ gameid: "1001", username: "John", points: 50 });

    useGameSessionStore.getState().purchaseIcing();

    expect(socket.emit).not.toHaveBeenCalledWith("purchaseIcing", expect.anything());
  });

  it("purchaseIcing does not emit when icing is already unlocked", () => {
    useGameSessionStore.setState({
      gameid: "1001",
      username: "John",
      points: 200,
      unlocks: { ingredients: [], designs: [], icing: true },
    });

    useGameSessionStore.getState().purchaseIcing();

    expect(socket.emit).not.toHaveBeenCalledWith("purchaseIcing", expect.anything());
  });

  it("sets unlocks when the server emits designUnlocked", () => {
    listeners.get("designUnlocked")?.({
      username: "John",
      unlocks: { ingredients: [], designs: ["snowman"], icing: false },
    });

    expect(useGameSessionStore.getState().unlocks).toEqual({
      ingredients: [],
      designs: ["snowman"],
      icing: false,
    });
  });

  it("purchaseDesign emits purchaseDesign when the player can afford it and hasn't unlocked yet", () => {
    useGameSessionStore.setState({ gameid: "1001", username: "John", points: 100 });

    useGameSessionStore.getState().purchaseDesign("snowman");

    expect(socket.emit).toHaveBeenCalledWith("purchaseDesign", {
      gameid: "1001",
      username: "John",
      designId: "snowman",
    });
  });

  it("purchaseDesign does not emit when the player cannot afford it", () => {
    useGameSessionStore.setState({ gameid: "1001", username: "John", points: 50 });

    useGameSessionStore.getState().purchaseDesign("snowman");

    expect(socket.emit).not.toHaveBeenCalledWith("purchaseDesign", expect.anything());
  });

  it("purchaseDesign does not emit when that design is already unlocked", () => {
    useGameSessionStore.setState({
      gameid: "1001",
      username: "John",
      points: 200,
      unlocks: { ingredients: [], designs: ["snowman"], icing: false },
    });

    useGameSessionStore.getState().purchaseDesign("snowman");

    expect(socket.emit).not.toHaveBeenCalledWith("purchaseDesign", expect.anything());
  });

  it("useItem emits useItem with gameid, username, and item", () => {
    useGameSessionStore.setState({ gameid: "1001", username: "John" });
    const item = { id: "double-points", name: "Double Points", category: "buff" as const, price: 150 };

    useGameSessionStore.getState().useItem(item);

    expect(socket.emit).toHaveBeenCalledWith("useItem", {
      gameid: "1001",
      username: "John",
      item,
    });
  });

  it("applyDebuff emits applyDebuff with gameid, target, and debuff", () => {
    useGameSessionStore.setState({ gameid: "1001" });
    const debuff = { id: "freeze", name: "Freeze Player", category: "debuff" as const, price: 150 };

    useGameSessionStore.getState().applyDebuff("Mark", debuff);

    expect(socket.emit).toHaveBeenCalledWith("applyDebuff", {
      gameid: "1001",
      target: "Mark",
      debuff,
    });
  });

  it("sets activeBuffs and activeDebuffs when the server emits buffApplied", () => {
    const buff = { id: "haggler", name: "Haggler", category: "buff" as const, price: 100 };
    listeners.get("buffApplied")?.({
      username: "John",
      buff,
      activeBuffs: { haggler: { item: buff, expiresAt: 1234 } },
      activeDebuffs: {},
    });

    expect(useGameSessionStore.getState().activeBuffs).toEqual({
      haggler: { item: buff, expiresAt: 1234 },
    });
    expect(useGameSessionStore.getState().activeDebuffs).toEqual({});
  });

  it("adds to activeDebuffs when the server emits debuffApplied with outcome applied", () => {
    const debuff = { id: "freeze", name: "Freeze Player", category: "debuff" as const, price: 150 };
    listeners.get("debuffApplied")?.({
      username: "John",
      debuff,
      outcome: "applied",
      expiresAt: 5000,
    });

    expect(useGameSessionStore.getState().activeDebuffs).toEqual({
      freeze: { item: debuff, expiresAt: 5000 },
    });
  });

  it("does not touch activeDebuffs when debuffApplied outcome is blocked", () => {
    const debuff = { id: "freeze", name: "Freeze Player", category: "debuff" as const, price: 150 };
    listeners.get("debuffApplied")?.({
      username: "John",
      debuff,
      outcome: "blocked",
      expiresAt: null,
    });

    expect(useGameSessionStore.getState().activeDebuffs).toEqual({});
  });

  it("does not add an instant debuff (null expiresAt) to activeDebuffs, e.g. Steal Points", () => {
    const debuff = { id: "steal-points", name: "Steal Points", category: "debuff" as const, price: 100 };
    listeners.get("debuffApplied")?.({
      username: "John",
      debuff,
      outcome: "applied",
      expiresAt: null,
    });

    expect(useGameSessionStore.getState().activeDebuffs).toEqual({});
  });

  it("keeps Dirty Hands, which has no end time, and confirms it", () => {
    useGameSessionStore.setState({ gameid: "1001" });
    const debuff = { id: "dirty-hands", name: "Dirty Hands", category: "debuff" as const, price: 150 };
    listeners.get("debuffApplied")?.({ username: "John", debuff, outcome: "applied", expiresAt: null });
    expect(useGameSessionStore.getState().activeDebuffs).toEqual({ "dirty-hands": { item: debuff, expiresAt: null } });

    useGameSessionStore.getState().confirmHandsWashed();
    expect(socket.emit).toHaveBeenCalledWith("confirmHandsWashed", { gameid: "1001" });
  });

  it("sets lastGameEvent when the server emits gameEvent", () => {
    listeners.get("gameEvent")?.({ message: "Mark used Freeze Player on John." });

    expect(useGameSessionStore.getState().lastGameEvent?.message).toBe(
      "Mark used Freeze Player on John.",
    );
  });

  it("sets viewingEyeInfo when the server emits viewingEyePlayerInfo", () => {
    const payload = {
      username: "Mark",
      points: 80,
      inventory: [],
      unlocks: { ingredients: [], designs: [], icing: false },
      expiresAt: 9999,
    };
    listeners.get("viewingEyePlayerInfo")?.(payload);

    expect(useGameSessionStore.getState().viewingEyeInfo).toEqual(payload);
  });
});
