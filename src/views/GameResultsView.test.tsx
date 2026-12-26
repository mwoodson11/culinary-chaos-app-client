import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { navigateMock } = vi.hoisted(() => ({ navigateMock: vi.fn() }));

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return { ...actual, useNavigate: () => navigateMock };
});

vi.mock("../socket", () => ({ socket: { on: vi.fn(), emit: vi.fn() } }));

import { socket } from "../socket";
import { useGameSessionStore } from "../store/gameSessionStore";
import type { GameResults, PlayerStats } from "../types/game";
import GameResultsView from "./GameResultsView";

const ZERO: PlayerStats = {
  pointsEarned: 0,
  buffsUsed: 0,
  debuffsApplied: 0,
  debuffsAffectedBy: 0,
  pointsStolen: 0,
  debuffsDeflected: 0,
};

const RESULTS: GameResults = {
  players: [
    { username: "Mark", points: 140, stats: { ...ZERO, pointsEarned: 2600 } },
    { username: "Sarah", points: 90, stats: { ...ZERO, pointsEarned: 2350 } },
  ],
};

function renderView() {
  return render(
    <MemoryRouter>
      <GameResultsView />
    </MemoryRouter>,
  );
}

describe("GameResultsView", () => {
  beforeEach(() => {
    useGameSessionStore.getState().leaveGame();
    useGameSessionStore.setState({ gameid: "1001", gameEnded: true, gameResults: RESULTS });
    vi.clearAllMocks();
  });

  describe("host", () => {
    beforeEach(() => {
      useGameSessionStore.setState({ role: "host", username: null });
    });

    it("shows the header, highlights, and every player's card", () => {
      renderView();

      expect(screen.getByRole("heading", { name: "Game over — game stats" })).toBeInTheDocument();
      expect(screen.getByRole("region", { name: "Highlights" })).toBeInTheDocument();
      expect(screen.getByRole("article", { name: "Mark's stats" })).toBeInTheDocument();
      expect(screen.getByRole("article", { name: "Sarah's stats" })).toBeInTheDocument();
      expect(screen.getByText("1001")).toBeInTheDocument();
    });

    it("End session emits endSession and there is no New game", () => {
      renderView();

      fireEvent.click(screen.getByRole("button", { name: "End session" }));

      expect(socket.emit).toHaveBeenCalledWith("endSession", { gameid: "1001" });
      expect(screen.queryByRole("button", { name: /new game|play again/i })).not.toBeInTheDocument();
    });
  });

  describe("player", () => {
    beforeEach(() => {
      useGameSessionStore.setState({ role: "player", username: "Sarah" });
    });

    it("shows the highlights and only their own card", () => {
      renderView();

      expect(screen.getByRole("region", { name: "Highlights" })).toBeInTheDocument();
      expect(screen.getByRole("article", { name: "Your game stats" })).toBeInTheDocument();
      expect(screen.queryByRole("article", { name: "Mark's stats" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "End session" })).not.toBeInTheDocument();
    });

    it("Return to home clears the session and navigates home", () => {
      const { rerender } = renderView();

      fireEvent.click(screen.getByRole("button", { name: "Return to home" }));
      rerender(
        <MemoryRouter>
          <GameResultsView />
        </MemoryRouter>,
      );

      expect(useGameSessionStore.getState().gameid).toBeNull();
      expect(socket.emit).toHaveBeenCalledWith("leaveGame", { gameid: "1001" });
      expect(navigateMock).toHaveBeenCalledWith("/");
    });
  });

  it("never shows a winner, ranking, or Time's up results header", () => {
    useGameSessionStore.setState({ role: "host" });
    renderView();

    expect(screen.queryByText(/winner is|1st|2nd|3rd|podium|time's up/i)).not.toBeInTheDocument();
  });

  it("requests results on mount when it has none", () => {
    useGameSessionStore.setState({ role: "player", username: "Sarah", gameResults: null });
    renderView();

    expect(screen.getByText("Loading results…")).toBeInTheDocument();
    expect(socket.emit).toHaveBeenCalledWith("getGameResults", { gameid: "1001" });
  });

  it("goes home when the session is ended for everyone", () => {
    useGameSessionStore.setState({ role: "player", username: "Sarah", gameid: null });
    renderView();

    expect(navigateMock).toHaveBeenCalledWith("/");
  });
});
