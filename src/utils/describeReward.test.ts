import { describe, expect, it } from "vitest";
import { describeReward } from "./describeReward";

describe("describeReward", () => {
  it("labels points, buffs, and debuffs", () => {
    expect(describeReward({ kind: "points", amount: 100 })).toBe("100 pts");
    expect(describeReward({ kind: "buff", id: "double-points" })).toBe("Double Points");
    expect(describeReward({ kind: "debuff", id: "freeze" })).toBe("Freeze Player for everyone else");
  });
});
