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
import type { Challenge, ChallengePlaySnapshot, RejoinSnapshot } from "../types/game";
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
    fromServer("mathAnswerFeedback", { challengeId: "c1", correct: true, lockedMs: 0 });
    fromServer("colorQuestion", { challengeId: "c1", words: [{ word: "red", ink: "blue" }] });
    fromServer("colorAnswerFeedback", { challengeId: "c1", correct: false, matches: 2, lockedMs: 2000 });
    fromServer("reflexPromptUpdate", { challengeId: "c1", round: 2, state: "go" });
    fromServer("reflexEarly", { challengeId: "c1", round: 2 });
    fromServer("reflexRoundResult", { challengeId: "c1", round: 2, winner: "Sarah", ms: 300 });

    expect(useGameSessionStore.getState()).toMatchObject({
      alphabetScore: 3,
      alphabetMiss: true,
      mathProblem: "7 x 5",
      mathFeedback: { correct: true },
      colorQuestion: { words: [{ word: "red", ink: "blue" }] },
      colorFeedback: { correct: false, matches: 2 },
      answerLocked: true,
      reflexPrompt: { round: 2, state: "go" },
      reflexEarly: true,
      reflexResult: { round: 2, winner: "Sarah", ms: 300 },
    });

    fromServer("colorQuestion", { challengeId: "c1", words: [{ word: "blue", ink: "blue" }] });
    fromServer("reflexPromptUpdate", { challengeId: "c1", round: 3, state: "wait" });
    expect(useGameSessionStore.getState()).toMatchObject({ answerLocked: false, reflexEarly: false });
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
    fromServer("mathProblem", { challengeId: "c1", text: "7 x 5" });
    fromServer("colorQuestion", { challengeId: "c1", words: [] });
    store.submitMathAnswer(35);
    store.submitColorAnswer(2);
    store.submitReflexPress();
    store.endChallenge(null);
    store.activateChallenge({ type: "inPerson", description: "Rosette", reward: { kind: "points", amount: 50 } });

    expect(socket.emit).toHaveBeenCalledWith("joinChallenge", { gameid: "1234", challengeId: "c1" });
    expect(socket.emit).toHaveBeenCalledWith("submitAlphabetLetter", { gameid: "1234", challengeId: "c1", letter: "a" });
    expect(socket.emit).toHaveBeenCalledWith("submitMathAnswer", { gameid: "1234", challengeId: "c1", answer: 35 });
    expect(socket.emit).toHaveBeenCalledWith("submitColorAnswer", { gameid: "1234", challengeId: "c1", answer: 2 });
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

  describe("rejoining mid-challenge", () => {
    const PLAY: ChallengePlaySnapshot = {
      elapsedMs: 18_000,
      secondsLeft: 12,
      mathProblem: null,
      colorQuestion: null,
      lockedMs: 0,
      reflexPrompt: null,
      reflexEarly: false,
      reflexResult: null,
    };

    function rejoin(
      fields: Partial<Challenge>,
      play: Partial<ChallengePlaySnapshot> | null,
      extra: Partial<RejoinSnapshot> = {},
    ) {
      const snapshot: RejoinSnapshot = {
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
        challenge: challenge({
          status: "running",
          participants: ["Mark"],
          progress: { Mark: { score: 5, finished: false } },
          ...fields,
        }),
        challengeConfig: CONFIG,
        challengePlay: play && { ...PLAY, ...play },
        self: null,
        ...extra,
      };
      fromServer("rejoinSuccess", snapshot);
      return useGameSessionStore.getState();
    }

    it("restores the alphabet, with the real start time", () => {
      const state = rejoin({}, { secondsLeft: 42 });
      expect(state).toMatchObject({ alphabetScore: 5, challengeSecondsLeft: 42, resumeChallenge: true });
      expect(Date.now() - (state.challengeStartedAt ?? 0)).toBeGreaterThanOrEqual(18_000);
      expect(Date.now() - (state.challengeStartedAt ?? 0)).toBeLessThan(19_000);
    });

    it("restores the other games, replacing what was there before a reconnect", () => {
      fromServer("standardChallengeStart", { challenge: challenge({ status: "running" }), config: CONFIG, endsAt: 1 });
      fromServer("mathProblem", { challengeId: "c1", text: "1 + 1" });
      fromServer("mathAnswerFeedback", { challengeId: "c1", correct: false, lockedMs: 2000 });
      expect(rejoin({ game: "quickMaths" }, { mathProblem: "7 x 8" })).toMatchObject({
        mathProblem: "7 x 8",
        mathFeedback: null,
        answerLocked: false,
        challengeSecondsLeft: 12,
        alphabetScore: 0,
      });

      expect(rejoin({ game: "quickMaths" }, { lockedMs: 900 })).toMatchObject({ mathProblem: null, answerLocked: true });

      const colorQuestion = { words: [{ word: "red", ink: "blue" }] };
      expect(rejoin({ game: "colorScheme" }, { colorQuestion })).toMatchObject({ colorQuestion, mathProblem: null });

      const reflexPrompt = { round: 3, state: "wait" as const };
      const reflexResult = { round: 2, winner: null, ms: null };
      expect(rejoin({ game: "reflex" }, { secondsLeft: null, reflexPrompt, reflexEarly: true, reflexResult })).toMatchObject({
        reflexPrompt,
        reflexEarly: true,
        reflexResult,
        challengeSecondsLeft: null,
      });
    });

    it("asks for the Challenge tab only for a participant in a live challenge", () => {
      expect(rejoin({ status: "countdown" }, null).resumeChallenge).toBe(true);
      useGameSessionStore.getState().clearResumeChallenge();
      expect(useGameSessionStore.getState().resumeChallenge).toBe(false);

      expect(rejoin({ status: "open" }, null).resumeChallenge).toBe(false);
      expect(rejoin({ status: "complete" }, null).resumeChallenge).toBe(false);
      expect(rejoin({ progress: {} }, null).resumeChallenge).toBe(false);
      expect(rejoin({ progress: { Mark: { score: 1, finished: false, out: true } } }, null).resumeChallenge).toBe(false);
      expect(rejoin({}, null, { role: "host", username: null }).resumeChallenge).toBe(false);
    });

    it("restores or clears the Viewing Eye panel", () => {
      const viewingEye = {
        username: "Sarah",
        points: 90,
        inventory: [],
        unlocks: { ingredients: [], designs: [], icing: false },
        expiresAt: 9999,
      };
      expect(rejoin({}, null, { viewingEye }).viewingEyeInfo).toEqual(viewingEye);
      expect(rejoin({}, null, { viewingEye: null }).viewingEyeInfo).toBeNull();
    });
  });
});
