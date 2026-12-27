import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../socket", () => ({ socket: { on: vi.fn(), emit: vi.fn() } }));

import { socket } from "../../socket";
import { useGameSessionStore } from "../../store/gameSessionStore";
import type { ActiveMinigame, MinigameConfig } from "../../types/game";
import { buildDeck } from "./buildDeck";
import MinigamesTab from "./MinigamesTab";

const CONFIG: MinigameConfig = {
  cooldownMs: 90_000,
  graceMs: 3_000,
  games: {
    quickClick: { name: "Quick Click", durationMs: 5_000, pointsPerClick: 1, maxClicks: 60, roundDownTo: 5 },
    memoryMatch: { name: "Memory Match", durationMs: 45_000, pairs: 8, reward: 50, minSolveMs: 8_000 },
    numberGuess: { name: "Number Guess", min: 1, max: 100, maxGuesses: 7, firstGuessReward: 50, penaltyPerGuess: 5, minReward: 20 },
    trivia: { name: "Trivia", questionCount: 5, secondsPerQuestion: 10, pointsPerCorrect: 10 },
  },
};

function setup(overrides: Partial<ReturnType<typeof useGameSessionStore.getState>> = {}) {
  useGameSessionStore.getState().leaveGame();
  useGameSessionStore.setState({
    gameid: "1234",
    username: "Mark",
    role: "player",
    minigameConfig: CONFIG,
    minigameReadyAt: {},
    ...overrides,
  });
  vi.clearAllMocks();
}

function play(active: ActiveMinigame) {
  setup({ activeMinigame: active });
  return render(<MinigamesTab />);
}

describe("MinigamesTab menu", () => {
  beforeEach(() => setup());

  it("requests the minigame state on mount", () => {
    render(<MinigamesTab />);
    expect(socket.emit).toHaveBeenCalledWith("getMinigameState", { gameid: "1234" });
  });

  it("renders the four cards from the server's config values", () => {
    setup({
      minigameConfig: {
        ...CONFIG,
        games: { ...CONFIG.games, memoryMatch: { ...CONFIG.games.memoryMatch, reward: 75 } },
      },
    });
    render(<MinigamesTab />);

    expect(screen.getByRole("article", { name: "Quick Click" })).toHaveTextContent(
      "1 pt per click, rounded down to a multiple of 5",
    );
    expect(screen.getByRole("article", { name: "Quick Click" })).toHaveTextContent("5s");
    expect(screen.getByRole("article", { name: "Memory Match" })).toHaveTextContent("75 pts");
    expect(screen.getByRole("article", { name: "Number Guess" })).toHaveTextContent("Guess the number between 1 and 100");
    expect(screen.getByRole("article", { name: "Trivia" })).toHaveTextContent("10 pts per correct");
  });

  it("shows a cooldown countdown instead of Play for a cooling-down game", () => {
    setup({ minigameReadyAt: { memoryMatch: Date.now() + 90_000 } });
    render(<MinigamesTab />);

    const card = screen.getByRole("article", { name: "Memory Match" });
    expect(card).toHaveTextContent("Play again in 1:30");
    expect(card.querySelector("button")).toBeNull();
    expect(screen.getByRole("article", { name: "Quick Click" }).querySelector("button")).not.toBeNull();
  });

  it("Play emits minigameStart", () => {
    render(<MinigamesTab />);
    const card = screen.getByRole("article", { name: "Trivia" });
    fireEvent.click(card.querySelector("button")!);
    expect(socket.emit).toHaveBeenCalledWith("minigameStart", { gameid: "1234", game: "trivia" });
  });

  it("shows the result banner, including the Number Guess reveal", () => {
    setup({
      lastMinigameResult: { playId: "p", game: "numberGuess", points: 0 },
      numberGuessFeedback: [{ playId: "p", guess: 1, hint: "higher", guessesLeft: 0, secret: 51 }],
    });
    render(<MinigamesTab />);
    expect(screen.getByText(/No points from Number Guess this time\. The number was 51\./)).toBeInTheDocument();
  });
});

describe("the games", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("Quick Click reports the click count when time runs out", () => {
    play({ playId: "q1", game: "quickClick" });
    const tap = screen.getByRole("button", { name: "Tap!" });
    fireEvent.click(tap);
    fireEvent.click(tap);
    fireEvent.click(tap);

    act(() => vi.advanceTimersByTime(5_250));

    expect(socket.emit).toHaveBeenCalledWith("minigameComplete", {
      gameid: "1234",
      playId: "q1",
      result: { clicks: 3 },
    });
  });

  it("Back to minigames abandons the play", () => {
    play({ playId: "q2", game: "quickClick" });
    fireEvent.click(screen.getByRole("button", { name: "Back to minigames" }));

    expect(socket.emit).toHaveBeenCalledWith("minigameCancel", { gameid: "1234", playId: "q2" });
    expect(useGameSessionStore.getState().activeMinigame).toBeNull();
  });

  it("Memory Match reports solved once every pair is matched", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    play({ playId: "m1", game: "memoryMatch" });
    const deck = buildDeck(8, () => 0);

    for (let value = 0; value < 8; value += 1) {
      const [a, b] = deck.flatMap((v, i) => (v === value ? [i] : []));
      fireEvent.click(screen.getByLabelText(`Card ${a + 1}`));
      fireEvent.click(screen.getByLabelText(`Card ${b + 1}`));
    }

    expect(screen.getByText(/Moves: 8/)).toBeInTheDocument();
    expect(socket.emit).toHaveBeenCalledWith("minigameComplete", {
      gameid: "1234",
      playId: "m1",
      result: { solved: true },
    });
  });

  it("Memory Match reports unsolved when the 45 seconds run out", () => {
    play({ playId: "m2", game: "memoryMatch" });
    act(() => vi.advanceTimersByTime(45_250));

    expect(socket.emit).toHaveBeenCalledWith("minigameComplete", {
      gameid: "1234",
      playId: "m2",
      result: { solved: false },
    });
  });

  it("Number Guess sends guesses and shows the hints", () => {
    play({ playId: "n1", game: "numberGuess", min: 1, max: 100, maxGuesses: 7 });
    expect(screen.getByText(/7 guesses left/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Your guess"), { target: { value: "50" } });
    fireEvent.click(screen.getByRole("button", { name: "Guess" }));
    expect(socket.emit).toHaveBeenCalledWith("numberGuess", { gameid: "1234", playId: "n1", guess: 50 });

    act(() =>
      useGameSessionStore.setState({
        numberGuessFeedback: [{ playId: "n1", guess: 50, hint: "higher", guessesLeft: 6 }],
      }),
    );
    expect(screen.getByText("50 — go higher")).toBeInTheDocument();
    expect(screen.getByText(/6 guesses left/)).toBeInTheDocument();
  });

  it("Number Guess won't submit an out-of-range guess", () => {
    play({ playId: "n2", game: "numberGuess", min: 1, max: 100, maxGuesses: 7 });
    fireEvent.change(screen.getByLabelText("Your guess"), { target: { value: "250" } });
    expect(screen.getByRole("button", { name: "Guess" })).toBeDisabled();
  });

  it("Trivia answers, shows feedback, then moves to the next question", () => {
    play({
      playId: "t1",
      game: "trivia",
      secondsPerQuestion: 10,
      questions: [
        { prompt: "First?", options: ["A", "B", "C", "D"] },
        { prompt: "Second?", options: ["E", "F", "G", "H"] },
      ],
    });

    fireEvent.click(screen.getByRole("button", { name: "B" }));
    expect(socket.emit).toHaveBeenCalledWith("triviaAnswer", {
      gameid: "1234",
      playId: "t1",
      questionIndex: 0,
      answerIndex: 1,
    });

    act(() =>
      useGameSessionStore.setState({
        triviaFeedback: { playId: "t1", questionIndex: 0, correct: true, correctIndex: 1 },
      }),
    );
    expect(screen.getByText("Correct!")).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(1_000));
    expect(screen.getByText("Second?")).toBeInTheDocument();
  });

  it("Trivia sends -1 when a question times out", () => {
    play({
      playId: "t2",
      game: "trivia",
      secondsPerQuestion: 10,
      questions: [{ prompt: "Only?", options: ["A", "B", "C", "D"] }],
    });

    act(() => vi.advanceTimersByTime(10_250));

    expect(socket.emit).toHaveBeenCalledWith("triviaAnswer", {
      gameid: "1234",
      playId: "t2",
      questionIndex: 0,
      answerIndex: -1,
    });
  });
});
