import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { navigateMock } = vi.hoisted(() => ({ navigateMock: vi.fn() }));

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return { ...actual, useNavigate: () => navigateMock };
});

vi.mock("../socket", () => ({ socket: { on: vi.fn(), emit: vi.fn() } }));

import { useGameSessionStore } from "../store/gameSessionStore";
import GameResultsView from "./GameResultsView";

describe("GameResultsView (placeholder)", () => {
  beforeEach(() => {
    useGameSessionStore.setState({ gameid: "1001", username: "John", role: "player", gameEnded: true });
    vi.clearAllMocks();
  });

  it("shows Game over", () => {
    render(
      <MemoryRouter>
        <GameResultsView />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { name: "Game over" })).toBeInTheDocument();
  });

  it("Back to Home clears the session and returns home", () => {
    render(
      <MemoryRouter>
        <GameResultsView />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Back to Home" }));

    expect(useGameSessionStore.getState().gameid).toBeNull();
    expect(useGameSessionStore.getState().gameEnded).toBe(false);
    expect(navigateMock).toHaveBeenCalledWith("/");
  });
});
