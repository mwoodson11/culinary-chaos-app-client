import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../socket", () => ({ socket: { on: vi.fn(), emit: vi.fn() } }));

import { socket } from "../../socket";
import { useGameSessionStore } from "../../store/gameSessionStore";
import type { Challenge, ChallengeFormOptions } from "../../types/game";
import HostChallengesTab from "../host/HostChallengesTab";
import ChallengeTab from "./ChallengeTab";

const OPTIONS: ChallengeFormOptions = {
  defaultPointsReward: 100,
  maxPointsReward: 9999,
  maxNameLength: 60,
  maxDescriptionLength: 140,
  minParticipants: { standard: 2, inPerson: 1 },
  maxScheduledChallenges: 10,
  joinWindowMs: 30_000,
  games: [
    { id: "alphabet", name: "Type the Alphabet" },
    { id: "quickMaths", name: "Quick Maths" },
    { id: "reflex", name: "Reflex Test" },
    { id: "colorScheme", name: "Color Scheme" },
  ],
};

function challenge(fields: Partial<Challenge> = {}): Challenge {
  return {
    id: "c1",
    type: "standard",
    game: "alphabet",
    name: "Type the Alphabet Challenge",
    description: "Type the alphabet (a-z) as fast as you can.",
    reward: { kind: "points", amount: 1000 },
    status: "open",
    participants: [],
    progress: {},
    winners: [],
    createdAt: 0,
    ...fields,
  };
}

function setup(state: Partial<ReturnType<typeof useGameSessionStore.getState>> = {}) {
  useGameSessionStore.getState().leaveGame();
  useGameSessionStore.setState({ gameid: "1001", username: "Mark", role: "player", ...state });
  vi.clearAllMocks();
}

// MUI selects open a listbox; pick an option from it.
function choose(label: string, option: string) {
  fireEvent.mouseDown(screen.getByRole("combobox", { name: label }));
  fireEvent.click(within(screen.getByRole("listbox")).getByRole("option", { name: option }));
}

describe("Host challenges tab", () => {
  beforeEach(() => setup({ role: "host", username: null, challengeFormOptions: OPTIONS }));

  it("activates a challenge with the chosen game and reward", () => {
    render(<HostChallengesTab />);
    choose("Game type", "Quick Maths");
    choose("Reward type", "Debuff (everyone else)");
    fireEvent.mouseDown(screen.getByLabelText("Debuff for everyone else"));
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
      "Freeze Player",
      "Store Closed",
      "Solar Flare",
    ]);
    fireEvent.click(screen.getByRole("option", { name: "Store Closed" }));
    fireEvent.click(screen.getByRole("button", { name: "Activate challenge" }));

    expect(socket.emit).toHaveBeenCalledWith("activateChallenge", {
      gameid: "1001",
      type: "standard",
      game: "quickMaths",
      name: undefined,
      reward: { kind: "debuff", id: "store-closed" },
    });
  });

  it("only offers points while buffs and debuffs are off", () => {
    render(<HostChallengesTab />);
    choose("Reward type", "Debuff (everyone else)");
    const activate = screen.getByRole("button", { name: "Activate challenge" });
    expect(activate).toBeEnabled();
    act(() => useGameSessionStore.setState({ effectsLocked: true }));
    expect(activate).toBeDisabled();
    choose("Reward type", "Points");
    expect(activate).toBeEnabled();
    expect(screen.getByText(/Only points can be given/)).toBeInTheDocument();
    act(() => useGameSessionStore.setState({ effectsLocked: false }));
    expect(screen.queryByText(/Only points can be given/)).not.toBeInTheDocument();
  });

  it("needs a description for an In-person challenge", () => {
    render(<HostChallengesTab />);
    choose("Challenge type", "In-person");
    const activate = screen.getByRole("button", { name: "Activate challenge" });
    expect(activate).toBeDisabled();

    fireEvent.change(screen.getByLabelText("What do players have to do?"), { target: { value: "Pipe a rosette" } });
    fireEvent.change(screen.getByLabelText("Points amount"), { target: { value: "250" } });
    fireEvent.click(activate);
    expect(socket.emit).toHaveBeenCalledWith("activateChallenge", {
      gameid: "1001",
      type: "inPerson",
      description: "Pipe a rosette",
      name: undefined,
      reward: { kind: "points", amount: 250 },
    });
  });

  it("disables Start until enough players join", () => {
    setup({ role: "host", username: null, challengeFormOptions: OPTIONS, challenge: challenge({ participants: ["Mark"] }) });
    render(<HostChallengesTab />);
    expect(screen.getByRole("button", { name: "Start challenge" })).toBeDisabled();
    expect(screen.getByText("Waiting for 1 more player to join.")).toBeInTheDocument();
  });

  it("picks the In-person winner, or No winner", () => {
    setup({
      role: "host",
      username: null,
      challengeFormOptions: OPTIONS,
      challenge: challenge({ type: "inPerson", game: undefined, status: "judging", participants: ["Mark", "Sarah"] }),
    });
    render(<HostChallengesTab />);
    fireEvent.click(screen.getByRole("button", { name: "Sarah" }));
    expect(socket.emit).toHaveBeenCalledWith("endChallenge", { gameid: "1001", challengeId: "c1", winner: "Sarah" });
    fireEvent.click(screen.getByRole("button", { name: "No winner" }));
    expect(socket.emit).toHaveBeenCalledWith("endChallenge", { gameid: "1001", challengeId: "c1", winner: null });
  });

  it("shows live progress and the history", () => {
    setup({
      role: "host",
      username: null,
      challengeFormOptions: OPTIONS,
      challenge: challenge({
        status: "running",
        participants: ["Mark", "Sarah"],
        progress: { Mark: { score: 4, finished: false }, Sarah: { score: 9, finished: false, out: true } },
      }),
      pastChallenges: [challenge({ id: "old", name: "Warm-up", status: "complete", winners: ["Sarah"] })],
    });
    render(<HostChallengesTab />);
    expect(screen.getByText("4/26 letters")).toBeInTheDocument();
    expect(screen.getByText("Out")).toBeInTheDocument();
    const history = screen.getByRole("list", { name: "Past challenges" });
    expect(within(history).getByText("Warm-up")).toBeInTheDocument();
    expect(within(history).getByText(/Sarah won!/)).toBeInTheDocument();
  });
});

describe("Player challenge tab", () => {
  beforeEach(() => setup());

  it("says when there's no challenge", () => {
    render(<ChallengeTab />);
    expect(screen.getByText(/No challenge right now/)).toBeInTheDocument();
    expect(socket.emit).toHaveBeenCalledWith("requestChallengeState", { gameid: "1001" });
  });

  it("shows an open challenge with Join and the participants", () => {
    setup({ challenge: challenge({ participants: ["Sarah"] }) });
    render(<ChallengeTab />);
    const card = screen.getByRole("article", { name: "Type the Alphabet Challenge" });
    expect(card).toHaveTextContent("1000 pts");
    expect(card).toHaveTextContent("Participants (1)");
    fireEvent.click(screen.getByRole("button", { name: "Join challenge" }));
    expect(socket.emit).toHaveBeenCalledWith("joinChallenge", { gameid: "1001", challengeId: "c1" });
  });

  it("sends each typed letter in Type the Alphabet", () => {
    setup({
      challenge: challenge({ status: "running", participants: ["Mark"], progress: { Mark: { score: 0, finished: false } } }),
    });
    render(<ChallengeTab />);
    fireEvent.change(screen.getByLabelText("Type the next letter"), { target: { value: "ab" } });
    expect(socket.emit).toHaveBeenCalledWith("submitAlphabetLetter", { gameid: "1001", challengeId: "c1", letter: "a" });
    expect(socket.emit).toHaveBeenCalledWith("submitAlphabetLetter", { gameid: "1001", challengeId: "c1", letter: "b" });
  });

  it("keeps the alphabet timer running across a tab switch", () => {
    setup({
      challenge: challenge({ status: "running", participants: ["Mark"], progress: { Mark: { score: 0, finished: false } } }),
      challengeStartedAt: Date.now() - 13_000,
    });
    const { unmount } = render(<ChallengeTab />);
    expect(screen.getByText(/^Time: 13\.\d\ds$/)).toBeInTheDocument();
    unmount();
    render(<ChallengeTab />);
    expect(screen.getByText(/^Time: 13\.\d\ds$/)).toBeInTheDocument();
  });

  it("sends the chosen color in Color Scheme", () => {
    setup({
      challenge: challenge({
        game: "colorScheme",
        status: "running",
        participants: ["Mark"],
        progress: { Mark: { score: 0, finished: false } },
      }),
      colorQuestion: { words: [{ word: "red", ink: "blue" }, { word: "green", ink: "green" }] },
    });
    render(<ChallengeTab />);
    expect(screen.getByTestId("color-words")).toHaveTextContent("REDGREEN");
    const answers = within(screen.getByRole("group", { name: "Number of matches" }));
    expect(answers.getAllByRole("button").map((button) => button.textContent)).toEqual(["0", "1", "2"]);
    // A double tap answers once: the question is gone until the next arrives.
    fireEvent.click(answers.getByRole("button", { name: "1" }));
    fireEvent.click(answers.getByRole("button", { name: "1" }));
    expect(vi.mocked(socket.emit).mock.calls.filter(([event]) => event === "submitColorAnswer")).toEqual([
      ["submitColorAnswer", { gameid: "1001", challengeId: "c1", answer: 1 }],
    ]);
    expect(answers.getByRole("button", { name: "1" })).toBeDisabled();

    act(() => useGameSessionStore.setState({ colorFeedback: { correct: false, matches: 1 }, answerLocked: true }));
    expect(screen.getByText(/It was 1 match\. Wait 2 seconds/)).toBeInTheDocument();
    act(() =>
      useGameSessionStore.setState({
        colorQuestion: { words: [{ word: "red", ink: "red" }, { word: "blue", ink: "blue" }] },
        answerLocked: false,
      }),
    );
    expect(answers.getByRole("button", { name: "2" })).toBeEnabled();
    expect(screen.queryByText(/Wait 2 seconds/)).not.toBeInTheDocument();
  });

  it("locks Quick Maths after a wrong answer until the next problem", () => {
    setup({
      challenge: challenge({
        game: "quickMaths",
        status: "running",
        participants: ["Mark"],
        progress: { Mark: { score: 0, finished: false } },
      }),
      mathProblem: "7 x 5",
    });
    render(<ChallengeTab />);
    const input = screen.getByLabelText("Your answer");
    fireEvent.change(input, { target: { value: "34" } });
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    expect(socket.emit).toHaveBeenCalledWith("submitMathAnswer", { gameid: "1001", challengeId: "c1", answer: 34 });

    act(() => useGameSessionStore.setState({ mathFeedback: { correct: false }, answerLocked: true }));
    expect(screen.getByText(/Wrong! Wait 2 seconds/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Submit" })).toBeDisabled();
    act(() => useGameSessionStore.setState({ mathProblem: "2 + 2", answerLocked: false }));
    expect(screen.getByText("2 + 2 = ?")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Submit" })).toBeEnabled();
  });

  describe("Reflex Test", () => {
    const show = (state: Partial<ReturnType<typeof useGameSessionStore.getState>>) => {
      setup({
        challenge: challenge({
          game: "reflex",
          status: "running",
          participants: ["Mark", "Sarah"],
          progress: { Mark: { score: 2, finished: false }, Sarah: { score: 1, finished: false } },
        }),
        reflexPrompt: { round: 4, state: "wait" },
        ...state,
      });
      render(<ChallengeTab />);
    };

    it("can be pressed while waiting and at GO!, and shows the round wins", () => {
      show({});
      expect(screen.getByText("Round 4 · first to 3 wins")).toBeInTheDocument();
      expect(screen.getByText("Wins: You 2 · Sarah 1")).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Wait for GO" }));
      expect(socket.emit).toHaveBeenCalledWith("submitReflexPress", { gameid: "1001", challengeId: "c1" });
      act(() => useGameSessionStore.setState({ reflexPrompt: { round: 4, state: "go" } }));
      expect(screen.getByRole("button", { name: "Press now" })).toHaveTextContent("GO!");
    });

    it("puts an early press out for the round, even at GO!", () => {
      show({ reflexEarly: true, reflexPrompt: { round: 4, state: "go" } });
      expect(screen.getByRole("button", { name: "Too early!" })).toBeDisabled();
      expect(screen.getByText("You pressed too early. You're out for this round.")).toBeInTheDocument();
    });

    it.each([
      ["Mark", 312, "You won round 4 in 312 ms!"],
      ["Sarah", 290, "Sarah won round 4 in 290 ms."],
      [null, null, "Nobody won round 4."],
    ])("says who won the round (%s)", (winner, ms, text) => {
      show({ reflexPrompt: { round: 4, state: "go" }, reflexResult: { round: 4, winner, ms } });
      expect(screen.getByText(text)).toBeInTheDocument();
    });
  });

  it("shows the result", () => {
    setup({
      challenge: challenge({
        status: "complete",
        participants: ["Mark", "Sarah"],
        winners: ["Sarah"],
        progress: { Mark: { score: 20, finished: false }, Sarah: { score: 26, finished: true, finishedAt: 9_800 } },
      }),
    });
    render(<ChallengeTab />);
    expect(screen.getByText("Sarah won!")).toBeInTheDocument();
    expect(screen.getByText("Your result: 20/26 letters")).toBeInTheDocument();
  });

  it("tells a participant who is out", () => {
    setup({
      challenge: challenge({ status: "running", participants: ["Mark"], progress: { Mark: { score: 2, finished: false, out: true } } }),
    });
    render(<ChallengeTab />);
    expect(screen.getByText("You're out of this one.")).toBeInTheDocument();
  });
});
