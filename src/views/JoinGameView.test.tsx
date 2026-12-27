import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { navigateMock, listeners } = vi.hoisted(() => ({
  navigateMock: vi.fn(),
  listeners: new Map<string, (payload?: unknown) => void>(),
}));

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return { ...actual, useNavigate: () => navigateMock };
});

vi.mock("../socket", () => ({
  socket: {
    on: vi.fn((event: string, handler: (payload?: unknown) => void) => {
      listeners.set(event, handler);
    }),
    emit: vi.fn(),
  },
}));

import { socket } from "../socket";
import { useGameSessionStore } from "../store/gameSessionStore";
import JoinGameView from "./JoinGameView";

function renderJoin() {
  return render(
    <MemoryRouter>
      <JoinGameView />
    </MemoryRouter>,
  );
}

function fromServer(event: string, payload?: unknown) {
  act(() => listeners.get(event)?.(payload));
}

function enterCode(code: string) {
  fireEvent.change(screen.getByLabelText("Game code"), { target: { value: code } });
}

describe("JoinGameView", () => {
  beforeEach(() => {
    useGameSessionStore.getState().leaveGame();
    useGameSessionStore.setState({ seatList: null, joinError: null, usernameTaken: false });
    vi.clearAllMocks();
  });

  it("disables Join game until a 4-digit code and name are entered", () => {
    renderJoin();
    expect(screen.getByRole("button", { name: "Join game" })).toBeDisabled();
  });

  it("joins a not-yet-started game with the entered name and code", () => {
    renderJoin();
    enterCode("1234");
    fromServer("disconnectedPlayersList", { gameid: "1234", started: false, players: [], hostAvailable: false });
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: " Mark " } });
    fireEvent.click(screen.getByRole("button", { name: "Join game" }));

    expect(socket.emit).toHaveBeenCalledWith("joinGame", { username: "Mark", gameid: "1234" });
  });

  it("limits the name to 20 characters", () => {
    renderJoin();
    expect(screen.getByLabelText("Your name")).toHaveAttribute("maxlength", "20");
  });

  it("shows why a name was refused, and clears it on the next try", () => {
    renderJoin();
    enterCode("1234");
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "host" } });
    fireEvent.click(screen.getByRole("button", { name: "Join game" }));
    fromServer("error", { message: '"host" is reserved. Pick another name.' });
    expect(screen.getByText('"host" is reserved. Pick another name.')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Mark" } });
    fireEvent.click(screen.getByRole("button", { name: "Join game" }));
    expect(screen.queryByText(/is reserved/)).not.toBeInTheDocument();
    expect(socket.emit).toHaveBeenLastCalledWith("joinGame", { username: "Mark", gameid: "1234" });
  });

  it("shows an alert when the username is taken", () => {
    useGameSessionStore.setState({ usernameTaken: true });
    renderJoin();
    expect(screen.getByText("That username is already taken in this game.")).toBeInTheDocument();
  });

  it("asks for the disconnected seats as soon as a full code is entered", () => {
    renderJoin();
    enterCode("12");
    expect(socket.emit).not.toHaveBeenCalledWith("getDisconnectedPlayers", expect.anything());

    enterCode("1234");
    expect(socket.emit).toHaveBeenCalledWith("getDisconnectedPlayers", { gameid: "1234" });
  });

  it("offers only the disconnected seats for a game in progress, and claims the chosen one", () => {
    renderJoin();
    enterCode("1234");
    fromServer("disconnectedPlayersList", {
      gameid: "1234",
      started: true,
      players: [{ username: "Mark", points: 340 }],
      hostAvailable: true,
    });

    expect(screen.queryByLabelText("Your name")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Mark — 340 pts")).toBeInTheDocument();
    expect(screen.getByLabelText("Host")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Take over" })).toBeDisabled();

    fireEvent.click(screen.getByLabelText("Host"));
    fireEvent.click(screen.getByRole("button", { name: "Take over" }));

    expect(socket.emit).toHaveBeenCalledWith("claimSeat", { gameid: "1234", seat: "host" });
  });

  it("says there are no open seats when everyone in a started game is connected", () => {
    renderJoin();
    enterCode("1234");
    fromServer("disconnectedPlayersList", { gameid: "1234", started: true, players: [], hostAvailable: false });

    expect(screen.getByText("This game is in progress — no open seats.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Join game" })).not.toBeInTheDocument();
  });

  it("refreshes the list with a message when the seat was just taken", () => {
    renderJoin();
    enterCode("1234");
    fromServer("disconnectedPlayersList", {
      gameid: "1234",
      started: true,
      players: [{ username: "Mark", points: 340 }],
      hostAvailable: false,
    });
    vi.mocked(socket.emit).mockClear();

    fromServer("claimFailed", { gameid: "1234", reason: "unavailable" });

    expect(screen.getByText("That seat was just taken. Pick another.")).toBeInTheDocument();
    expect(socket.emit).toHaveBeenCalledWith("getDisconnectedPlayers", { gameid: "1234" });
  });

  it("shows server errors such as an unknown game code", () => {
    renderJoin();
    enterCode("9999");
    fromServer("error", { message: "Game 9999 not found" });

    expect(screen.getByText("Game 9999 not found")).toBeInTheDocument();
  });

  it("goes to the lobby after joining a game that hasn't started, but not after a mid-game take-over", () => {
    const { rerender } = renderJoin();
    act(() => useGameSessionStore.setState({ gameid: "1234", gameStarted: true }));
    expect(navigateMock).not.toHaveBeenCalledWith("/lobby");

    act(() => useGameSessionStore.setState({ gameStarted: false }));
    rerender(
      <MemoryRouter>
        <JoinGameView />
      </MemoryRouter>,
    );
    expect(navigateMock).toHaveBeenCalledWith("/lobby");
  });

  it("offers Take over as Host in a lobby whose host is offline, alongside the name form", () => {
    renderJoin();
    enterCode("1234");
    fromServer("disconnectedPlayersList", { gameid: "1234", started: false, players: [], hostAvailable: true });

    expect(screen.getByLabelText("Your name")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Join game" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Take over as Host" }));

    expect(socket.emit).toHaveBeenCalledWith("claimSeat", { gameid: "1234", seat: "host" });
  });

  it("does not offer Take over as Host while the lobby's host is connected", () => {
    renderJoin();
    enterCode("1234");
    fromServer("disconnectedPlayersList", { gameid: "1234", started: false, players: [], hostAvailable: false });

    expect(screen.queryByRole("button", { name: "Take over as Host" })).not.toBeInTheDocument();
  });

  it("keeps Take over as Host after a refused name, but not after another error", () => {
    renderJoin();
    enterCode("1234");
    fromServer("disconnectedPlayersList", { gameid: "1234", started: false, players: [], hostAvailable: true });
    fromServer("error", { message: "That name is reserved.", code: "name" });
    expect(screen.getByText("That name is reserved.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Take over as Host" })).toBeInTheDocument();

    fromServer("error", { message: "Game 1234 not found" });
    expect(screen.queryByRole("button", { name: "Take over as Host" })).not.toBeInTheDocument();
  });
});
