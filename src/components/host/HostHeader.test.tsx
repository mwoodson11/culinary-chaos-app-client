import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../socket", () => ({ socket: { on: vi.fn(), emit: vi.fn() } }));

import { socket } from "../../socket";
import { useGameSessionStore } from "../../store/gameSessionStore";
import { resetHostStore } from "../../test/hostTestUtils";
import HostHeader from "./HostHeader";

describe("HostHeader", () => {
  beforeEach(() => {
    resetHostStore();
  });

  it("shows the live timer and game code", () => {
    render(<HostHeader />);

    expect(screen.getByLabelText("Time remaining")).toHaveTextContent("12:30");
    expect(screen.getByText("1001")).toBeInTheDocument();
  });

  it("+1 min and -1 min emit adjustTimer with ±60 seconds", () => {
    render(<HostHeader />);

    fireEvent.click(screen.getByRole("button", { name: "+1 min" }));
    fireEvent.click(screen.getByRole("button", { name: "−1 min" }));

    expect(socket.emit).toHaveBeenCalledWith("adjustTimer", { gameid: "1001", delta: 60 });
    expect(socket.emit).toHaveBeenCalledWith("adjustTimer", { gameid: "1001", delta: -60 });
  });

  it("offers Pause while running and Resume while paused", () => {
    const { rerender } = render(<HostHeader />);

    fireEvent.click(screen.getByRole("button", { name: "Pause timer" }));
    expect(socket.emit).toHaveBeenCalledWith("pauseTimer", { gameid: "1001" });
    expect(screen.queryByRole("button", { name: "Resume timer" })).not.toBeInTheDocument();

    useGameSessionStore.setState({ timerState: { timeRemaining: 750, isRunning: false } });
    rerender(<HostHeader />);

    fireEvent.click(screen.getByRole("button", { name: "Resume timer" }));
    expect(socket.emit).toHaveBeenCalledWith("resumeTimer", { gameid: "1001" });
  });

  it("End game asks for confirmation and emits endGame only on confirm", () => {
    render(<HostHeader />);

    fireEvent.click(screen.getByRole("button", { name: "End game" }));
    expect(screen.getByText("End the game for everyone?")).toBeInTheDocument();
    expect(socket.emit).not.toHaveBeenCalled();

    const dialog = screen.getByRole("dialog");
    fireEvent.click(
      Array.from(dialog.querySelectorAll("button")).find((b) => b.textContent === "End game")!,
    );

    expect(socket.emit).toHaveBeenCalledWith("endGame", { gameid: "1001" });
  });

  it("cancelling the End game dialog sends nothing", () => {
    render(<HostHeader />);

    fireEvent.click(screen.getByRole("button", { name: "End game" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(socket.emit).not.toHaveBeenCalled();
  });
});
