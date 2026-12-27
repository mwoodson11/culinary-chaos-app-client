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
import ActiveEffectsBar from "./ActiveEffectsBar";

const REFLECT = { id: "debuff-reflect", name: "Debuff Reflect", category: "buff" as const, price: 120 };

function effectsFromServer(activeBuffs: object) {
  act(() => listeners.get("activeEffectsUpdate")?.({ activeBuffs, activeDebuffs: {} }));
}

describe("ActiveEffectsBar", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useGameSessionStore.getState().leaveGame();
  });
  afterEach(() => vi.useRealTimers());

  it("counts Debuff Reflect down and drops it after 5 minutes", () => {
    render(<ActiveEffectsBar />);
    effectsFromServer({ "debuff-reflect": { item: REFLECT, expiresAt: Date.now() + 300_000 } });
    expect(screen.getByText(/^Debuff Reflect · 5:00/)).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(301_000));
    expect(screen.queryByText(/Debuff Reflect/)).not.toBeInTheDocument();
  });

  it("drops it as soon as the server says it was used up", () => {
    render(<ActiveEffectsBar />);
    effectsFromServer({ "debuff-reflect": { item: REFLECT, expiresAt: Date.now() + 300_000 } });
    effectsFromServer({});
    expect(screen.queryByText(/Debuff Reflect/)).not.toBeInTheDocument();
  });
});
