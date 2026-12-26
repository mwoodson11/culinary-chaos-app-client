import { act, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { navigateMock, socketMock, socketHandlers } = vi.hoisted(() => {
  const socketHandlers = new Map<string, Set<() => void>>();
  return {
    navigateMock: vi.fn(),
    socketHandlers,
    socketMock: {
      connected: true,
      on: vi.fn((event: string, handler: () => void) => {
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

function fireSocket(event: string) {
  act(() => socketHandlers.get(event)?.forEach((handler) => handler()));
}

describe("SessionRestore", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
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
});
