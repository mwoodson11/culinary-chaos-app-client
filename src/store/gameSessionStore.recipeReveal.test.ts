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

import { useGameSessionStore } from "./gameSessionStore";

const LAYER_CAKE = { id: "layer-cake", name: "Layer Cake" };

function emitFromServer(event: string, payload?: unknown) {
  const handler = listeners.get(event);
  if (!handler) throw new Error(`no listener for ${event}`);
  handler(payload);
}

describe("gameSessionStore — recipe reveal", () => {
  beforeEach(() => {
    useGameSessionStore.getState().leaveGame();
    useGameSessionStore.setState({ username: "John", role: "player" });
  });

  it("a player's lobby roomUpdate leaves the recipe empty but records the count", () => {
    emitFromServer("roomUpdate", {
      gameid: "1001",
      gameType: "design",
      players: ["John"],
      recipe: [],
      recipeCount: 3,
      gameSettings: { gameTimeMinutes: 20, startingPoints: 100 },
    });

    expect(useGameSessionStore.getState().selectedRecipe).toEqual([]);
    expect(useGameSessionStore.getState().recipeCount).toBe(3);
  });

  it("falls back to the recipe length when the count is missing", () => {
    emitFromServer("roomUpdate", {
      gameid: "1001",
      gameType: "baking",
      players: ["John"],
      recipe: [LAYER_CAKE],
      gameSettings: { gameTimeMinutes: 20, startingPoints: 100 },
    });

    expect(useGameSessionStore.getState().recipeCount).toBe(1);
  });

  it("gameStart reveals the recipe", () => {
    useGameSessionStore.setState({ selectedRecipe: [], recipeCount: 1 });

    emitFromServer("gameStart", { recipe: [LAYER_CAKE] });

    const state = useGameSessionStore.getState();
    expect(state.gameStarted).toBe(true);
    expect(state.selectedRecipe).toEqual([LAYER_CAKE]);
    expect(state.recipeCount).toBe(1);
  });

  it("a bare gameStart keeps whatever recipe the client already has", () => {
    useGameSessionStore.setState({ selectedRecipe: [LAYER_CAKE], recipeCount: 1 });

    emitFromServer("gameStart");

    expect(useGameSessionStore.getState().selectedRecipe).toEqual([LAYER_CAKE]);
  });

  it("leaving resets the count", () => {
    useGameSessionStore.setState({ recipeCount: 3 });
    useGameSessionStore.getState().leaveGame();
    expect(useGameSessionStore.getState().recipeCount).toBe(0);
  });
});
