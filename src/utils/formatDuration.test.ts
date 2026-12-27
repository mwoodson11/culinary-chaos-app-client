import { describe, expect, it } from "vitest";
import { formatRemaining } from "./formatDuration";

describe("formatRemaining", () => {
  it.each([
    [300_000, "5:00"],
    [300_200, "5:00"],
    [299_000, "4:59"],
    [61_000, "1:01"],
    [1_000, "0:01"],
    [200, "0:00"],
    [-5_000, "0:00"],
  ])("shows %i ms left as %s", (remainingMs, expected) => {
    expect(formatRemaining(1_000_000 + remainingMs, 1_000_000)).toBe(expected);
  });
});
