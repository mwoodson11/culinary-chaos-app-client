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

describe("gameSessionStore", () => {
  beforeEach(() => {
    useGameSessionStore.setState({
      gameid: null,
      gameType: null,
      username: null,
      role: null,
      players: [],
      usernameTaken: false,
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
    });

    expect(useGameSessionStore.getState().gameid).toBe("1001");
    expect(useGameSessionStore.getState().gameType).toBe("baking");
    expect(useGameSessionStore.getState().players).toEqual(["Mark"]);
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
});
