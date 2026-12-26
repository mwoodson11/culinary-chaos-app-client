import { vi } from "vitest";
import { useGameSessionStore } from "../store/gameSessionStore";

// Host component tests drive the real store with a mocked socket (each test
// file must vi.mock of the socket module with { socket: { on, emit } }) so they
// assert on the actual events the UI emits.
type StoreState = ReturnType<typeof useGameSessionStore.getState>;

export function resetHostStore(overrides: Partial<StoreState> = {}) {
  useGameSessionStore.getState().leaveGame();
  useGameSessionStore.setState({
    gameid: "1001",
    role: "host",
    gameType: "baking",
    selectedRecipe: [{ id: "layer-cake", name: "Layer Cake" }],
    timerState: { timeRemaining: 750, isRunning: true },
  });
  useGameSessionStore.setState(overrides);
  vi.clearAllMocks();
}
