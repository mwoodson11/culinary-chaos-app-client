import { describe, expect, it } from "vitest";
import { formatClock } from "./formatClock";

describe("formatClock", () => {
  it.each([
    [0, "0:00"],
    [432, "7:12"],
    [3599, "59:59"],
    [3600, "1:00:00"],
    [17999, "4:59:59"],
  ])("shows %i seconds as %s", (seconds, expected) => {
    expect(formatClock(seconds)).toBe(expected);
  });
});
