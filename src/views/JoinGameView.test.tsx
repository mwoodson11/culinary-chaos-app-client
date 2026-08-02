import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { joinGameMock, clearUsernameTakenMock, storeState } = vi.hoisted(
  () => ({
    joinGameMock: vi.fn(),
    clearUsernameTakenMock: vi.fn(),
    storeState: { gameid: null as string | null, usernameTaken: false },
  }),
);

vi.mock("../store/gameSessionStore", () => ({
  useGameSessionStore: (
    selector: (state: {
      gameid: string | null;
      usernameTaken: boolean;
      joinGame: typeof joinGameMock;
      clearUsernameTaken: typeof clearUsernameTakenMock;
    }) => unknown,
  ) =>
    selector({
      gameid: storeState.gameid,
      usernameTaken: storeState.usernameTaken,
      joinGame: joinGameMock,
      clearUsernameTaken: clearUsernameTakenMock,
    }),
}));

import JoinGameView from "./JoinGameView";

describe("JoinGameView", () => {
  beforeEach(() => {
    joinGameMock.mockClear();
    storeState.gameid = null;
    storeState.usernameTaken = false;
  });

  it("disables Join game until a 4-digit code and name are entered", () => {
    render(
      <MemoryRouter>
        <JoinGameView />
      </MemoryRouter>,
    );

    expect(screen.getByRole("button", { name: "Join game" })).toBeDisabled();
  });

  it("joins the game with the entered name and code", () => {
    render(
      <MemoryRouter>
        <JoinGameView />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Game code"), {
      target: { value: "1001" },
    });
    fireEvent.change(screen.getByLabelText("Your name"), {
      target: { value: "John" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Join game" }));

    expect(joinGameMock).toHaveBeenCalledWith("John", "1001");
  });

  it("shows an alert when the username is taken", () => {
    storeState.usernameTaken = true;
    render(
      <MemoryRouter>
        <JoinGameView />
      </MemoryRouter>,
    );

    expect(
      screen.getByText("That username is already taken in this game."),
    ).toBeInTheDocument();
  });
});
