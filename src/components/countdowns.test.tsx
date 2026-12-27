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

import { useFreeze } from "../hooks/useFreeze";
import { useHagglerPrice } from "../hooks/useHagglerPrice";
import { useGameSessionStore } from "../store/gameSessionStore";
import type { Challenge } from "../types/game";
import { resetServerClock } from "../utils/serverClock";
import ActiveEffectsBar from "./ActiveEffectsBar";
import AlphabetGame from "./challenges/AlphabetGame";
import AutoStartCountdown from "./challenges/AutoStartCountdown";
import FreezeOverlay from "./FreezeOverlay";
import MinigamesTab from "./minigames/MinigamesTab";
import StoreTab from "./StoreTab";
import ViewingEyeStatus from "./ViewingEyeStatus";

const MINUTE = 60_000;

function fromServer(event: string, payload: unknown) {
  act(() => listeners.get(event)?.(payload));
}

const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

function MaybeFrozen() {
  const freeze = useFreeze();
  return freeze && <FreezeOverlay freeze={freeze} />;
}

function Price() {
  return <p>costs {useHagglerPrice()(80)}</p>;
}

// offset: how far the server's clock is ahead of this device's.
describe.each([
  ["5 minutes fast", -5 * MINUTE],
  ["5 minutes slow", 5 * MINUTE],
])("countdowns on a device running %s", (_, offset) => {
  const serverTime = () => Date.now() + offset;
  const tick = () =>
    fromServer("timerUpdate", { timeRemaining: 900, isRunning: true, serverTime: serverTime() });
  const debuff = (id: string, name: string, durationMs: number) =>
    fromServer("debuffApplied", {
      debuff: { id, name, category: "debuff", price: 100 },
      outcome: "applied",
      expiresAt: serverTime() + durationMs,
    });

  beforeEach(() => {
    vi.useFakeTimers();
    resetServerClock();
    useGameSessionStore.getState().leaveGame();
    tick();
  });
  afterEach(() => vi.useRealTimers());

  it("Freeze shows for its full minute", () => {
    render(<MaybeFrozen />);
    debuff("freeze", "Freeze Player", MINUTE);
    advance(0);
    expect(screen.getByText("1:00 remaining")).toBeInTheDocument();
    advance(59_000);
    expect(screen.getByText("0:01 remaining")).toBeInTheDocument();
    advance(1_000);
    expect(screen.queryByText("Hands up!")).not.toBeInTheDocument();
  });

  it("safety after a hit lasts its full 5 minutes", () => {
    render(<ActiveEffectsBar />);
    fromServer("debuffApplied", {
      debuff: { id: "steal-points", name: "Steal Points", category: "debuff", price: 100 },
      outcome: "applied",
      expiresAt: null,
      protectedUntil: serverTime() + 5 * MINUTE,
    });
    expect(screen.getByText("Safe from debuffs · 5:00")).toBeInTheDocument();
    advance(299_000);
    expect(screen.getByText("Safe from debuffs · 0:01")).toBeInTheDocument();
    advance(2_000);
    expect(screen.queryByText(/Safe from debuffs/)).not.toBeInTheDocument();
  });

  it("Store Closed closes the store for its full minute", () => {
    render(<StoreTab />);
    debuff("store-closed", "Store Closed", MINUTE);
    expect(screen.getByText(/Store closed — 1:00 remaining/)).toBeInTheDocument();
    advance(61_000);
    expect(screen.queryByText(/Store closed/)).not.toBeInTheDocument();
  });

  it("Viewing Eye keeps its notice for 2 minutes", () => {
    render(<ViewingEyeStatus />);
    debuff("viewing-eye", "Viewing Eye", 2 * MINUTE);
    advance(119_000);
    expect(screen.getByText("Someone is watching you")).toBeInTheDocument();
    advance(2_000);
    expect(screen.queryByText("Someone is watching you")).not.toBeInTheDocument();
  });

  it("Haggler discounts prices for its full 3 minutes", () => {
    render(<Price />);
    const haggler = { id: "haggler", name: "Haggler", category: "buff", price: 100 };
    fromServer("activeEffectsUpdate", {
      activeBuffs: { haggler: { item: haggler, expiresAt: serverTime() + 3 * MINUTE } },
      activeDebuffs: {},
    });
    advance(179_000);
    expect(screen.getByText("costs 60")).toBeInTheDocument();
    advance(2_000);
    expect(screen.getByText("costs 80")).toBeInTheDocument();
  });

  it("an effect that starts just before a redraw still starts at its full length", () => {
    render(<ActiveEffectsBar />);
    advance(950);
    const reflect = { id: "debuff-reflect", name: "Debuff Reflect", category: "buff", price: 120 };
    fromServer("activeEffectsUpdate", {
      activeBuffs: { "debuff-reflect": { item: reflect, expiresAt: serverTime() + 5 * MINUTE } },
      activeDebuffs: {},
    });
    expect(screen.getByText(/^Debuff Reflect · 5:00/)).toBeInTheDocument();
  });

  it("an automated challenge counts down from 0:30", () => {
    const challenge = {
      automated: true,
      status: "open",
      autoStartsAt: serverTime() + 30_000,
    } as Challenge;
    render(<AutoStartCountdown challenge={challenge} />);
    expect(screen.getByText("Starts in 0:30")).toBeInTheDocument();
    advance(10_000);
    expect(screen.getByText("Starts in 0:20")).toBeInTheDocument();
  });

  it("minigame cooldowns still last their full length", () => {
    useGameSessionStore.setState({ gameid: "1234" });
    render(<MinigamesTab />);
    fromServer("minigameState", {
      config: {
        cooldownMs: 3 * MINUTE,
        graceMs: 3_000,
        games: {
          quickClick: { name: "Quick Click", durationMs: 5_000, pointsPerClick: 1, maxClicks: 60, roundDownTo: 5 },
          memoryMatch: { name: "Memory Match", durationMs: 35_000, pairs: 8, reward: 50, minSolveMs: 8_000 },
          numberGuess: { name: "Number Guess", min: 1, max: 100, maxGuesses: 7, firstGuessReward: 50, penaltyPerGuess: 5, minReward: 20 },
          trivia: { name: "Trivia", questionCount: 5, secondsPerQuestion: 10, pointsPerCorrect: 10 },
        },
      },
      cooldowns: { quickClick: 3 * MINUTE, memoryMatch: 0, numberGuess: 0, trivia: 0 },
    });
    expect(screen.getByText("Play again in 3:00")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Play" })).toHaveLength(3);
    advance(181_000);
    expect(screen.queryByText(/Play again in/)).not.toBeInTheDocument();
  });

  it("the alphabet timer starts at zero", () => {
    render(<AlphabetGame />);
    fromServer("standardChallengeStart", { challenge: { game: "alphabet" }, config: null, endsAt: null });
    advance(2_000);
    expect(screen.getByText(/\b2\.0/)).toBeInTheDocument();
  });
});
