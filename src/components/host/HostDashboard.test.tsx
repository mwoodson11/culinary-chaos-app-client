import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../socket", () => ({ socket: { on: vi.fn(), emit: vi.fn() } }));

import { socket } from "../../socket";
import { useGameSessionStore } from "../../store/gameSessionStore";
import { resetHostStore } from "../../test/hostTestUtils";
import HostDashboard from "./HostDashboard";

describe("HostDashboard", () => {
  beforeEach(() => {
    resetHostStore({
      hostPlayers: [{ username: "John", points: 120, activeBuffs: {}, activeDebuffs: {} }],
    });
  });

  it("waits for the game id (rejoin in flight), then loads everything once it's known", () => {
    resetHostStore({ gameid: null });
    render(<HostDashboard />);
    expect(socket.emit).not.toHaveBeenCalled();

    act(() => useGameSessionStore.setState({ gameid: "1001" }));
    expect(socket.emit).toHaveBeenCalledWith("requestHostPlayers", { gameid: "1001" });
    expect(socket.emit).toHaveBeenCalledWith("getEventLog", { gameid: "1001" });
  });

  it("requests players, the event log, and store state on mount", () => {
    render(<HostDashboard />);

    expect(socket.emit).toHaveBeenCalledWith("requestHostPlayers", { gameid: "1001" });
    expect(socket.emit).toHaveBeenCalledWith("getEventLog", { gameid: "1001" });
    expect(socket.emit).toHaveBeenCalledWith("requestStoreState", { gameid: "1001" });
  });

  it("shows the header, the three tabs with Player Status selected, and the event log", () => {
    render(<HostDashboard />);

    expect(screen.getByText("Host dashboard")).toBeInTheDocument();
    expect(screen.getByText("1001")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "End game" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Player Status" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Challenges" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Store" })).toBeInTheDocument();
    expect(screen.getByText("John")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Event log" })).toBeInTheDocument();
  });

  it("keeps the event log visible on every tab", () => {
    render(<HostDashboard />);

    fireEvent.click(screen.getByRole("tab", { name: "Store" }));
    expect(screen.getByText("Store management")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Event log" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Challenges" }));
    expect(screen.getByRole("region", { name: "Event log" })).toBeInTheDocument();
  });

  it("shows challenge management on the Challenges tab", () => {
    render(<HostDashboard />);

    fireEvent.click(screen.getByRole("tab", { name: "Challenges" }));

    expect(screen.getByText("Challenge management")).toBeInTheDocument();
    expect(socket.emit).toHaveBeenCalledWith("requestChallengeState", { gameid: "1001" });
    expect(socket.emit).toHaveBeenCalledWith("getPastChallenges", { gameid: "1001" });
    expect(screen.queryByText("John")).not.toBeInTheDocument();
  });
});
