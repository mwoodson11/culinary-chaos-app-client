import { describe, expect, it } from "vitest";
import type { Challenge } from "../types/game";
import { challengeOutcome, formatChallengeScore, isChallengeLive } from "./challengeText";

const base: Challenge = {
  id: "c1",
  type: "standard",
  game: "alphabet",
  name: "Type the Alphabet Challenge",
  description: "",
  reward: { kind: "points", amount: 100 },
  status: "complete",
  participants: ["Mark", "Sarah"],
  progress: {},
  winners: ["Sarah"],
  createdAt: 0,
};

describe("challengeText", () => {
  it("formats each game's score", () => {
    expect(formatChallengeScore(base, { score: 26, finished: true, finishedAt: 9_812 })).toBe("9.81s");
    expect(formatChallengeScore(base, { score: 4, finished: false })).toBe("4/26 letters");
    expect(formatChallengeScore({ ...base, game: "quickMaths" }, { score: 7, finished: false })).toBe("7 correct");
    expect(formatChallengeScore({ ...base, game: "reflex" }, { score: 5, finished: true, averageMs: 312 })).toBe("312 ms avg");
  });

  it("describes outcomes from the viewer's seat", () => {
    expect(challengeOutcome(base, "Sarah")).toBe("You won!");
    expect(challengeOutcome(base, "Mark")).toBe("Sarah won!");
    expect(challengeOutcome(base, null)).toBe("Sarah won!");
    expect(challengeOutcome({ ...base, winners: ["Mark", "Sarah"] }, "Mark")).toBe("You tied for the win with Sarah!");
    expect(challengeOutcome({ ...base, winners: [] }, "Mark")).toBe("No winner this time.");
    expect(challengeOutcome({ ...base, status: "cancelled", cancelReason: "timeUp" }, "Mark")).toBe("Cancelled — time's up.");
  });

  it("knows which statuses are live", () => {
    expect(isChallengeLive({ ...base, status: "judging" })).toBe(true);
    expect(isChallengeLive(base)).toBe(false);
    expect(isChallengeLive(null)).toBe(false);
  });
});
