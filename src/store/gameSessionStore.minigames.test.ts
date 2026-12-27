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

import { STAT_DEFINITIONS } from "../data/gameStats";
import { socket } from "../socket";
import { computeHighlights } from "../utils/computeHighlights";
import { useGameSessionStore } from "./gameSessionStore";

function fromServer(event: string, payload?: unknown) {
  const handler = listeners.get(event);
  if (!handler) throw new Error(`no listener for ${event}`);
  handler(payload);
}

const CONFIG = {
  cooldownMs: 90_000,
  graceMs: 3_000,
  games: {
    quickClick: { name: "Quick Click", durationMs: 5_000, pointsPerClick: 1, maxClicks: 60, roundDownTo: 5 },
    memoryMatch: { name: "Memory Match", durationMs: 45_000, pairs: 8, reward: 50, minSolveMs: 8_000 },
    numberGuess: { name: "Number Guess", min: 1, max: 100, maxGuesses: 7, firstGuessReward: 50, penaltyPerGuess: 5, minReward: 20 },
    trivia: { name: "Trivia", questionCount: 5, secondsPerQuestion: 10, pointsPerCorrect: 10 },
  },
};

describe("gameSessionStore — minigames", () => {
  beforeEach(() => {
    useGameSessionStore.getState().leaveGame();
    useGameSessionStore.setState({ gameid: "1234", username: "Mark", role: "player" });
    vi.clearAllMocks();
  });

  it("stores the server config and converts remaining cooldowns to local ready-at times", () => {
    vi.spyOn(Date, "now").mockReturnValue(1_000_000);
    fromServer("minigameState", {
      config: CONFIG,
      cooldowns: { quickClick: 30_000, memoryMatch: 0, numberGuess: 0, trivia: 0 },
    });
    vi.restoreAllMocks();

    const state = useGameSessionStore.getState();
    expect(state.minigameConfig).toEqual(CONFIG);
    expect(state.minigameReadyAt.quickClick).toBe(1_030_000);
    // No ready-at for games that aren't cooling down, so the menu never shows
    // them as briefly "Play again in 0:01".
    expect(state.minigameReadyAt.memoryMatch).toBeUndefined();
  });

  it("tracks the active play, its feedback, and the result", () => {
    fromServer("minigameStarted", { playId: "p1", game: "numberGuess", min: 1, max: 100, maxGuesses: 7 });
    expect(useGameSessionStore.getState().activeMinigame).toMatchObject({ playId: "p1", game: "numberGuess" });

    fromServer("numberGuessFeedback", { playId: "p1", guess: 50, hint: "higher", guessesLeft: 6 });
    fromServer("numberGuessFeedback", { playId: "stale", guess: 10, hint: "higher", guessesLeft: 6 });
    expect(useGameSessionStore.getState().numberGuessFeedback).toHaveLength(1);

    fromServer("minigameResult", { playId: "p1", game: "numberGuess", points: 40 });
    expect(useGameSessionStore.getState()).toMatchObject({
      activeMinigame: null,
      lastMinigameResult: { points: 40 },
    });
  });

  it("explains a refusal and a freeze cancellation", () => {
    fromServer("minigameRejected", { game: "quickClick", reason: "cooldown" });
    expect(useGameSessionStore.getState().minigameNotice).toBe("That minigame is cooling down.");

    fromServer("minigameStarted", { playId: "p2", game: "quickClick" });
    fromServer("minigameCancelled", { playId: "p2", reason: "frozen" });
    expect(useGameSessionStore.getState().activeMinigame).toBeNull();
    expect(useGameSessionStore.getState().minigameNotice).toMatch(/frozen/);
  });

  it("clears the active play on time's up and game end", () => {
    fromServer("minigameStarted", { playId: "p3", game: "trivia", questions: [] });
    fromServer("timerExpired");
    expect(useGameSessionStore.getState().activeMinigame).toBeNull();

    fromServer("minigameStarted", { playId: "p4", game: "trivia", questions: [] });
    fromServer("gameEnded", { results: { players: [] } });
    expect(useGameSessionStore.getState().activeMinigame).toBeNull();
  });

  it("emits play actions with the active play id", () => {
    const state = useGameSessionStore.getState();
    state.requestMinigameState();
    state.startMinigame("trivia");
    expect(socket.emit).toHaveBeenCalledWith("getMinigameState", { gameid: "1234" });
    expect(socket.emit).toHaveBeenCalledWith("minigameStart", { gameid: "1234", game: "trivia" });

    fromServer("minigameStarted", { playId: "p5", game: "trivia", questions: [] });
    useGameSessionStore.getState().submitTriviaAnswer(0, 2);
    useGameSessionStore.getState().cancelMinigame();
    expect(socket.emit).toHaveBeenCalledWith("triviaAnswer", {
      gameid: "1234",
      playId: "p5",
      questionIndex: 0,
      answerIndex: 2,
    });
    expect(socket.emit).toHaveBeenCalledWith("minigameCancel", { gameid: "1234", playId: "p5" });
    expect(useGameSessionStore.getState().activeMinigame).toBeNull();
  });
});

describe("Minigames played stat", () => {
  it("appears in the highlights, and an older result without it counts as 0", () => {
    const base = { pointsEarned: 0, buffsUsed: 0, debuffsApplied: 0, debuffsAffectedBy: 0, pointsStolen: 0, debuffsDeflected: 0 };
    const highlight = computeHighlights(
      [
        { username: "Priya", points: 0, stats: { ...base, minigamesPlayed: 6 } },
        { username: "Mark", points: 0, stats: base },
      ],
      STAT_DEFINITIONS,
    ).find((h) => h.definition.key === "minigamesPlayed");

    expect(highlight).toMatchObject({ value: 6, usernames: ["Priya"] });
    expect(highlight?.definition.highlightLabel).toBe("Most minigames played");
  });
});
