import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { PlayerResult, PlayerStats } from "../../types/game";
import HighlightsRow from "./HighlightsRow";
import ResultsHeader from "./ResultsHeader";
import StatCard from "./StatCard";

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

describe("ResultsHeader", () => {
  it("shows Game over — game stats and the judge note, with no winner", () => {
    render(<ResultsHeader />);

    expect(screen.getByRole("heading", { name: "Game over — game stats" })).toBeInTheDocument();
    expect(screen.getByText("Awaiting the judge to crown the winner")).toBeInTheDocument();
    expect(screen.queryByText(/time's up/i)).not.toBeInTheDocument();
  });
});

describe("HighlightsRow", () => {
  const players = [
    player("Mark", { pointsEarned: 2600, buffsUsed: 3 }),
    player("Sarah", { pointsEarned: 2350, buffsUsed: 3 }),
  ];

  it("names the leader and value for each stat", () => {
    render(<HighlightsRow players={players} />);

    const points = screen.getByTestId("highlight-pointsEarned");
    expect(within(points).getByText("Most points earned")).toBeInTheDocument();
    expect(within(points).getByText("Mark")).toBeInTheDocument();
    expect(within(points).getByText("2,600")).toBeInTheDocument();
  });

  it("lists every tied player", () => {
    render(<HighlightsRow players={players} />);
    expect(within(screen.getByTestId("highlight-buffsUsed")).getByText("Mark, Sarah")).toBeInTheDocument();
  });

  it("shows No one when nobody did it", () => {
    render(<HighlightsRow players={players} />);
    expect(within(screen.getByTestId("highlight-pointsStolen")).getByText("No one")).toBeInTheDocument();
  });
});

describe("StatCard", () => {
  it("shows the player's name, initial, and all six stats", () => {
    render(<StatCard player={player("Mark", { pointsEarned: 2600, debuffsDeflected: 1 })} />);
    const card = screen.getByRole("article", { name: "Mark's stats" });

    expect(within(card).getByText("M")).toBeInTheDocument();
    expect(within(card).getByText("2,600")).toBeInTheDocument();
    for (const label of [
      "Points earned",
      "Buffs used",
      "Debuffs applied",
      "Debuffs affected by",
      "Points stolen",
      "Debuffs deflected",
    ]) {
      expect(within(card).getByText(label)).toBeInTheDocument();
    }
  });

  it("uses the given title instead of the name heading", () => {
    render(<StatCard player={player("Mark", {})} title="Your game stats" />);
    expect(screen.getByRole("article", { name: "Your game stats" })).toBeInTheDocument();
    expect(screen.queryByText("M")).not.toBeInTheDocument();
  });
});
