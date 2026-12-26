import { describe, expect, it } from "vitest";
import { STAT_DEFINITIONS } from "../data/gameStats";
import type { PlayerResult, PlayerStats } from "../types/game";
import { computeHighlights } from "./computeHighlights";

const ZERO: PlayerStats = {
  pointsEarned: 0,
  buffsUsed: 0,
  debuffsApplied: 0,
  debuffsAffectedBy: 0,
  pointsStolen: 0,
  debuffsDeflected: 0,
};

function player(username: string, stats: Partial<PlayerStats>): PlayerResult {
  return { username, points: 0, stats: { ...ZERO, ...stats } };
}

function highlightFor(key: keyof PlayerStats, players: PlayerResult[]) {
  return computeHighlights(players, STAT_DEFINITIONS).find((h) => h.definition.key === key)!;
}

describe("computeHighlights", () => {
  it("returns one highlight per stat definition, in order", () => {
    const highlights = computeHighlights([player("Mark", {})], STAT_DEFINITIONS);
    expect(highlights.map((h) => h.definition.key)).toEqual(STAT_DEFINITIONS.map((d) => d.key));
  });

  it("names the single leader with their value", () => {
    const highlight = highlightFor("pointsEarned", [
      player("Mark", { pointsEarned: 2600 }),
      player("Sarah", { pointsEarned: 2350 }),
    ]);
    expect(highlight).toMatchObject({ value: 2600, usernames: ["Mark"] });
  });

  it("lists every player tied at the top", () => {
    const highlight = highlightFor("buffsUsed", [
      player("Mark", { buffsUsed: 3 }),
      player("Sarah", { buffsUsed: 3 }),
      player("Priya", { buffsUsed: 1 }),
    ]);
    expect(highlight).toMatchObject({ value: 3, usernames: ["Mark", "Sarah"] });
  });

  it("returns no names when nobody did it", () => {
    const highlight = highlightFor("pointsStolen", [player("Mark", {}), player("Sarah", {})]);
    expect(highlight).toMatchObject({ value: 0, usernames: [] });
  });

  it("works with a single player", () => {
    const highlight = highlightFor("debuffsDeflected", [player("Mark", { debuffsDeflected: 1 })]);
    expect(highlight).toMatchObject({ value: 1, usernames: ["Mark"] });
  });

  it("handles no players", () => {
    expect(highlightFor("pointsEarned", [])).toMatchObject({ value: 0, usernames: [] });
  });
});
