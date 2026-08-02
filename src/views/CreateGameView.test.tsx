import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { createGameMock, storeState } = vi.hoisted(() => ({
  createGameMock: vi.fn(),
  storeState: { gameid: null as string | null },
}));

vi.mock("../store/gameSessionStore", () => ({
  useGameSessionStore: (
    selector: (state: {
      gameid: string | null;
      createGame: typeof createGameMock;
    }) => unknown,
  ) => selector({ gameid: storeState.gameid, createGame: createGameMock }),
}));

import CreateGameView from "./CreateGameView";

describe("CreateGameView", () => {
  beforeEach(() => {
    createGameMock.mockClear();
    storeState.gameid = null;
  });

  it("renders a Back button and disables Continue until a game type is chosen", () => {
    render(
      <MemoryRouter>
        <CreateGameView />
      </MemoryRouter>,
    );

    expect(screen.getByRole("button", { name: "Back" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
  });

  it("does not ask for a name, since the host does not play", () => {
    render(
      <MemoryRouter>
        <CreateGameView />
      </MemoryRouter>,
    );

    expect(screen.queryByLabelText("Your name")).not.toBeInTheDocument();
  });

  it("confirms the disclaimer and creates the game", () => {
    render(
      <MemoryRouter>
        <CreateGameView />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByText("Baking Game"));
    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(screen.getByText("Game disclaimer")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "I understand, start game" }),
    );

    expect(createGameMock).toHaveBeenCalledWith("baking");
  });
});
