import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../socket", () => ({ socket: { on: vi.fn(), emit: vi.fn() } }));

import { socket } from "../../socket";
import { resetHostStore } from "../../test/hostTestUtils";
import HostHeader from "./HostHeader";
import TimeUpDialog from "./TimeUpDialog";

describe("TimeUpDialog", () => {
  beforeEach(() => {
    resetHostStore({ timeUp: true, timerState: { timeRemaining: 0, isRunning: false } });
  });

  it("is closed while the game is running", () => {
    resetHostStore({ timeUp: false });
    render(<TimeUpDialog />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it.each([
    ["+1 min", 60],
    ["+3 min", 180],
    ["+5 min", 300],
  ])("%s emits addTime with %i seconds", (label, seconds) => {
    render(<TimeUpDialog />);

    fireEvent.click(screen.getByRole("button", { name: label }));

    expect(socket.emit).toHaveBeenCalledWith("addTime", { gameid: "1001", seconds });
  });

  it("End game emits endGame", () => {
    render(<TimeUpDialog />);

    fireEvent.click(screen.getByRole("button", { name: "End game" }));

    expect(socket.emit).toHaveBeenCalledWith("endGame", { gameid: "1001" });
  });

  it("can't be dismissed with Escape or a backdrop click", () => {
    render(<TimeUpDialog />);
    const dialog = screen.getByRole("dialog");

    fireEvent.keyDown(dialog, { key: "Escape" });
    const backdrop = document.querySelector(".MuiBackdrop-root");
    if (backdrop) fireEvent.click(backdrop);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(socket.emit).not.toHaveBeenCalled();
  });
});

describe("HostHeader during time's up", () => {
  it("disables -1 min, +1 min, and pause/resume", () => {
    resetHostStore({ timeUp: true, timerState: { timeRemaining: 0, isRunning: false } });
    render(<HostHeader />);

    expect(screen.getByRole("button", { name: "−1 min" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "+1 min" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Resume timer" })).toBeDisabled();
  });
});
