import { fireEvent, render, screen, within } from "@testing-library/react";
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
    choose("Debuff for everyone else", "Store Closed");
    fireEvent.click(screen.getByRole("button", { name: "Activate challenge" }));

    expect(socket.emit).toHaveBeenCalledWith("activateChallenge", {
      gameid: "1001",
      type: "standard",
      game: "quickMaths",
      name: undefined,
      reward: { kind: "debuff", id: "store-closed" },
    });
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
      colorQuestion: { word: "red", ink: "blue", options: ["red", "blue", "green", "purple"] },
    });
    render(<ChallengeTab />);
    expect(screen.getByTestId("color-word")).toHaveTextContent("RED");
    fireEvent.click(screen.getByRole("button", { name: "Blue" }));
    expect(socket.emit).toHaveBeenCalledWith("submitColorAnswer", { gameid: "1001", challengeId: "c1", answer: "blue" });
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
