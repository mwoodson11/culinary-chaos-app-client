import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const listeners = vi.hoisted(() => new Map<string, (payload?: unknown) => void>());

vi.mock("../socket", () => ({
  socket: {
    on: vi.fn((event: string, handler: (payload?: unknown) => void) => {
      listeners.set(event, handler);
    }),
    emit: vi.fn(),
  },
}));

import { useGameSessionStore } from "../store/gameSessionStore";
import ViewingEyeStatus from "./ViewingEyeStatus";

const VIEWING_EYE = { id: "viewing-eye", name: "Viewing Eye", category: "debuff" as const, price: 150 };

function fromServer(event: string, payload: unknown) {
  act(() => listeners.get(event)?.(payload));
}

function landOnMe() {
  fromServer("debuffApplied", {
    sender: "John",
    debuff: VIEWING_EYE,
    outcome: "applied",
    expiresAt: Date.now() + 120_000,
  });
}

describe("ViewingEyeStatus", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useGameSessionStore.getState().leaveGame();
  });
  afterEach(() => vi.useRealTimers());

  it("tells the target who is watching until it expires", () => {
    render(<ViewingEyeStatus />);
    landOnMe();
    expect(screen.getByText("John is watching you")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(121_000));
    expect(screen.queryByText("John is watching you")).not.toBeInTheDocument();
  });

  it("drops the notice as soon as the debuff is cleansed", () => {
    render(<ViewingEyeStatus />);
    landOnMe();
    fromServer("buffApplied", { activeBuffs: {}, activeDebuffs: {} });
    expect(screen.queryByText("John is watching you")).not.toBeInTheDocument();
  });

  it("shows the watcher their target's snapshot", () => {
    render(<ViewingEyeStatus />);
    fromServer("viewingEyePlayerInfo", {
      username: "Mark",
      points: 90,
      inventory: [VIEWING_EYE],
      unlocks: { ingredients: [], designs: [], icing: false },
      expiresAt: Date.now() + 60_000,
    });
    expect(screen.getByText(/Watching Mark: 90 pts · 1 item$/)).toBeInTheDocument();
  });

  it("closes the watcher's panel, or moves it to another target, when the effect is removed", () => {
    const watched = (username: string) => ({
      username,
      points: 90,
      inventory: [],
      unlocks: { ingredients: [], designs: [], icing: false },
      expiresAt: Date.now() + 60_000,
    });
    render(<ViewingEyeStatus />);
    fromServer("viewingEyePlayerInfo", watched("Mark"));
    fromServer("viewingEyeUpdate", { viewingEye: watched("Sam") });
    expect(screen.getByText(/Watching Sam/)).toBeInTheDocument();
    fromServer("viewingEyeUpdate", { viewingEye: null });
    expect(screen.queryByText(/Watching/)).not.toBeInTheDocument();
  });
});
