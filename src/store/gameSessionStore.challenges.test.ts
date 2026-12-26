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
import type { Challenge } from "../types/game";
import { useGameSessionStore } from "./gameSessionStore";

function fromServer(event: string, payload?: unknown) {
  const handler = listeners.get(event);
  if (!handler) throw new Error(`no listener for ${event}`);
  handler(payload);
}

function challenge(fields: Partial<Challenge> = {}): Challenge {
  return {
    id: "c1",
    type: "standard",
    game: "alphabet",
    name: "Type the Alphabet Challenge",
    description: "Type a-z",
    reward: { kind: "points", amount: 100 },
    status: "open",
    participants: [],
    progress: {},
    winners: [],
    createdAt: 0,
    ...fields,
  };
}

const CONFIG = { name: "Type the Alphabet", description: "", countdownSeconds: 3, timeLimitMs: 60_000 };

describe("gameSessionStore — challenges", () => {
  beforeEach(() => {
    useGameSessionStore.getState().leaveGame();
    useGameSessionStore.setState({ gameid: "1234", username: "Mark", role: "player" });
    vi.clearAllMocks();
  });

  it("challengeUpdate and challengeComplete replace the current challenge", () => {
    fromServer("challengeUpdate", { challenge: challenge(), config: CONFIG });
    expect(useGameSessionStore.getState().challenge?.status).toBe("open");
    expect(useGameSessionStore.getState().challengeConfig?.timeLimitMs).toBe(60_000);

    fromServer("challengeComplete", {
      challenge: challenge({ status: "complete", winners: ["Mark"] }),
      config: CONFIG,
    });
    expect(useGameSessionStore.getState().challenge).toMatchObject({ status: "complete", winners: ["Mark"] });
  });

  it("tracks the countdown and the game clock, ignoring other challenges", () => {
    fromServer("challengeUpdate", { challenge: challenge({ status: "countdown" }), config: CONFIG });
    fromServer("standardChallengeCountdown", { challengeId: "c1", secondsLeft: 2 });
    fromServer("standardChallengeCountdown", { challengeId: "old", secondsLeft: 3 });
    expect(useGameSessionStore.getState().challengeCountdown).toBe(2);

    fromServer("standardChallengeStart", { challenge: challenge({ status: "running" }), config: CONFIG, endsAt: 1 });
    expect(useGameSessionStore.getState()).toMatchObject({ challengeCountdown: null, challengeSecondsLeft: 60 });
    fromServer("standardChallengeTimer", { challengeId: "c1", secondsLeft: 42 });
    expect(useGameSessionStore.getState().challengeSecondsLeft).toBe(42);
  });

  it("stores each game's prompts and feedback", () => {
    fromServer("standardChallengeStart", { challenge: challenge({ status: "running" }), config: CONFIG, endsAt: 1 });
    fromServer("alphabetProgress", { challengeId: "c1", score: 3, correct: false });
    fromServer("mathProblem", { challengeId: "c1", text: "7 x 5" });
    fromServer("mathAnswerFeedback", { challengeId: "c1", correct: true });
    fromServer("colorQuestion", { challengeId: "c1", word: "red", ink: "blue", options: ["red", "blue"] });
    fromServer("colorAnswerFeedback", { challengeId: "c1", correct: false, correctColor: "blue" });
    fromServer("reflexPromptUpdate", { challengeId: "c1", round: 2, rounds: 5, state: "go" });
    fromServer("reflexResult", { challengeId: "c1", round: 2, ms: 1000, early: true });

    expect(useGameSessionStore.getState()).toMatchObject({
      alphabetScore: 3,
      alphabetMiss: true,
      mathProblem: "7 x 5",
      mathFeedback: { correct: true },
      colorQuestion: { word: "red", ink: "blue" },
      colorFeedback: { correct: false, correctColor: "blue" },
      reflexPrompt: { round: 2, rounds: 5, state: "go" },
      reflexResults: [{ round: 2, ms: 1000, early: true }],
    });
  });

  it("a new challenge clears the previous one's play state", () => {
    fromServer("standardChallengeStart", { challenge: challenge({ status: "running" }), config: CONFIG, endsAt: 1 });
    fromServer("alphabetProgress", { challengeId: "c1", score: 9, correct: true });
    fromServer("challengeUpdate", { challenge: challenge({ id: "c2" }), config: CONFIG });
    expect(useGameSessionStore.getState().alphabetScore).toBe(0);
  });

  it("shows a refusal message", () => {
    fromServer("challengeRejected", { reason: "frozen", message: "You're frozen" });
    expect(useGameSessionStore.getState().challengeNotice).toBe("You're frozen");
  });

  it("actions emit with the current challenge id", () => {
    fromServer("challengeUpdate", { challenge: challenge(), config: CONFIG });
    const store = useGameSessionStore.getState();
    store.joinChallenge();
    store.submitAlphabetLetter("a");
    store.submitMathAnswer(35);
    store.submitColorAnswer("blue");
    store.submitReflexPress();
    store.endChallenge(null);
    store.activateChallenge({ type: "inPerson", description: "Rosette", reward: { kind: "points", amount: 50 } });

    expect(socket.emit).toHaveBeenCalledWith("joinChallenge", { gameid: "1234", challengeId: "c1" });
    expect(socket.emit).toHaveBeenCalledWith("submitAlphabetLetter", { gameid: "1234", challengeId: "c1", letter: "a" });
    expect(socket.emit).toHaveBeenCalledWith("submitMathAnswer", { gameid: "1234", challengeId: "c1", answer: 35 });
    expect(socket.emit).toHaveBeenCalledWith("submitColorAnswer", { gameid: "1234", challengeId: "c1", answer: "blue" });
    expect(socket.emit).toHaveBeenCalledWith("submitReflexPress", { gameid: "1234", challengeId: "c1" });
    expect(socket.emit).toHaveBeenCalledWith("endChallenge", { gameid: "1234", challengeId: "c1", winner: null });
    expect(socket.emit).toHaveBeenCalledWith("activateChallenge", {
      gameid: "1234",
      type: "inPerson",
      description: "Rosette",
      reward: { kind: "points", amount: 50 },
    });
  });

  it("rejoin restores the challenge", () => {
    fromServer("rejoinSuccess", {
      gameid: "1234",
      gameType: "baking",
      role: "player",
      username: "Mark",
      phase: "playing",
      gameStarted: true,
      gameEnded: false,
      players: ["Mark", "Sarah"],
      recipe: [],
      recipeCount: 1,
      gameSettings: { gameTimeMinutes: 15, startingPoints: 100 },
      timer: { timeRemaining: 400, isRunning: true, timeUp: false },
      playerPoints: {},
      storeQuantities: {},
      storeConfig: {},
      results: null,
      hostConnected: true,
      challenge: challenge({ participants: ["Mark"] }),
      challengeConfig: CONFIG,
      pastChallenges: [],
      self: null,
    });
    expect(useGameSessionStore.getState().challenge).toMatchObject({ id: "c1", participants: ["Mark"] });
    expect(useGameSessionStore.getState().challengeConfig?.name).toBe("Type the Alphabet");
  });
});
