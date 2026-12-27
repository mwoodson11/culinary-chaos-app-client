import { act, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { navigateMock, socketMock, socketHandlers } = vi.hoisted(() => {
  const socketHandlers = new Map<string, Set<(payload?: unknown) => void>>();
  return {
    navigateMock: vi.fn(),
    socketHandlers,
    socketMock: {
      connected: true,
      on: vi.fn((event: string, handler: (payload?: unknown) => void) => {
        if (!socketHandlers.has(event)) socketHandlers.set(event, new Set());
        socketHandlers.get(event)!.add(handler);
      }),
      off: vi.fn((event: string, handler: () => void) => {
        socketHandlers.get(event)?.delete(handler);
      }),
      emit: vi.fn(),
    },
  };
});

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");
  return { ...actual, useNavigate: () => navigateMock };
});

vi.mock("../socket", () => ({ socket: socketMock }));

import { useGameSessionStore } from "../store/gameSessionStore";
import SessionRestore from "./SessionRestore";
import { writeStoredSession } from "./storedSession";

function renderRestore() {
  return render(
    <MemoryRouter>
      <SessionRestore />
    </MemoryRouter>,
  );
}

function fireSocket(event: string, payload?: unknown) {
  act(() => socketHandlers.get(event)?.forEach((handler) => handler(payload)));
}

describe("SessionRestore", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    useGameSessionStore.getState().leaveGame();
    useGameSessionStore.setState({ restoring: false, restoreRoute: null, notice: null });
    socketMock.connected = true;
    vi.clearAllMocks();
  });

  it("does nothing without a stored session", () => {
    renderRestore();
    expect(socketMock.emit).not.toHaveBeenCalledWith("rejoinGame", expect.anything());
    expect(screen.queryByText("Reconnecting…")).not.toBeInTheDocument();
  });

  it("rejoins on load with the stored token and shows Reconnecting…", () => {
    writeStoredSession({ gameid: "1234", token: "tok", role: "player" });
    renderRestore();

    expect(socketMock.emit).toHaveBeenCalledWith("rejoinGame", { gameid: "1234", token: "tok" });
    expect(screen.getByText("Reconnecting…")).toBeInTheDocument();
  });

  it("waits for the socket to connect when it isn't connected yet", () => {
    socketMock.connected = false;
    writeStoredSession({ gameid: "1234", token: "tok", role: "player" });
    renderRestore();
    expect(socketMock.emit).not.toHaveBeenCalled();

    fireSocket("connect");
    expect(socketMock.emit).toHaveBeenCalledWith("rejoinGame", { gameid: "1234", token: "tok" });
  });

  it("re-emits rejoinGame when the socket reconnects after a drop", () => {
    writeStoredSession({ gameid: "1234", token: "tok", role: "host" });
    renderRestore();
    socketMock.emit.mockClear();

    fireSocket("connect");

    expect(socketMock.emit).toHaveBeenCalledWith("rejoinGame", { gameid: "1234", token: "tok" });
  });

  it.each([["/game/play"], ["/game/rules"], ["/game/results"], ["/lobby"], ["/"]])(
    "navigates to %s once a restore route is set",
    (route) => {
      renderRestore();
      act(() => useGameSessionStore.setState({ restoreRoute: route }));

      expect(navigateMock).toHaveBeenCalledWith(route, { replace: true });
      expect(useGameSessionStore.getState().restoreRoute).toBeNull();
    },
  );

  it("shows a notice such as the seat being taken over", () => {
    renderRestore();
    act(() => useGameSessionStore.setState({ notice: "Your seat was taken over on another device." }));

    expect(screen.getByText("Your seat was taken over on another device.")).toBeInTheDocument();
  });

  describe("offline banner", () => {
    const OFFLINE = /You're offline\. Reconnecting… Taps won't count until you're back\./;

    it.each([["player"], ["host"]] as const)("shows a %s the banner until they're back in their seat", (role) => {
      writeStoredSession({ gameid: "1234", token: "tok", role });
      renderRestore();
      expect(screen.queryByText(OFFLINE)).not.toBeInTheDocument();

      fireSocket("disconnect");
      expect(screen.getByRole("status")).toHaveTextContent(OFFLINE);
      fireSocket("connect");
      expect(screen.getByText(OFFLINE)).toBeInTheDocument();

      fireSocket("rejoinSuccess", {
        gameid: "1234",
        gameType: "baking",
        role,
        username: role === "player" ? "Mark" : null,
        phase: "playing",
        gameStarted: true,
        gameEnded: false,
        players: ["Mark"],
        recipe: [],
        recipeCount: 0,
        gameSettings: { gameTimeMinutes: 15, startingPoints: 100 },
        timer: { timeRemaining: 400, isRunning: true, timeUp: false },
        playerPoints: {},
        storeQuantities: {},
        storeConfig: {},
        results: null,
        hostConnected: true,
        self: null,
      });
      expect(screen.queryByText(OFFLINE)).not.toBeInTheDocument();
    });

    it("shows it on a reload while the server is down", () => {
      socketMock.connected = false;
      writeStoredSession({ gameid: "1234", token: "tok", role: "player" });
      renderRestore();
      fireSocket("connect_error");
      expect(screen.getByText(OFFLINE)).toBeInTheDocument();
    });

    it("doesn't show it to someone who isn't in a game", () => {
      renderRestore();
      fireSocket("disconnect");
      fireSocket("connect_error");
      expect(screen.queryByText(OFFLINE)).not.toBeInTheDocument();
    });

    it.each([
      ["gameGone", "That game is no longer available."],
      ["seatTaken", "Your seat was taken over on another device."],
    ])("replaces it with the reason when the rejoin fails: %s", (reason, message) => {
      writeStoredSession({ gameid: "1234", token: "tok", role: "player" });
      renderRestore();
      fireSocket("disconnect");
      fireSocket("rejoinFailed", { gameid: "1234", reason });
      expect(screen.queryByText(OFFLINE)).not.toBeInTheDocument();
      expect(screen.getByText(message)).toBeInTheDocument();
      expect(navigateMock).toHaveBeenCalledWith("/", { replace: true });
    });
  });

  it.each([
    ["soldOut", "Rolling Pin", "Rolling Pin is sold out."],
    ["unavailable", "Rolling Pin", "Rolling Pin isn't available right now."],
    ["notEnoughPoints", "that design", "You don't have enough points for that design."],
    ["storeClosed", "Rolling Pin", "The store is closed for you right now."],
    ["frozen", "Rolling Pin", "You're frozen. You can't buy anything until it wears off."],
  ])("explains a refused purchase: %s", (reason, name, message) => {
    renderRestore();
    fireSocket("purchaseRejected", { reason, name });
    expect(screen.getByText(message)).toBeInTheDocument();
  });
});
