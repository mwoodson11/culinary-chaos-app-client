import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../socket", () => ({ socket: { on: vi.fn(), emit: vi.fn() } }));

import { useGameSessionStore } from "../store/gameSessionStore";
import TimeUpOverlay from "./TimeUpOverlay";

describe("TimeUpOverlay", () => {
  beforeEach(() => {
    useGameSessionStore.setState({ timeUp: false });
  });

  it("renders nothing while the game is running", () => {
    render(<TimeUpOverlay />);
    expect(screen.queryByText("Time's up!")).not.toBeInTheDocument();
  });

  it("shows the waiting message during time's up and disappears when it clears", () => {
    useGameSessionStore.setState({ timeUp: true });
    render(<TimeUpOverlay />);

    expect(screen.getByRole("alertdialog", { name: "Time's up" })).toBeInTheDocument();
    expect(screen.getByText("Waiting for the host…")).toBeInTheDocument();

    act(() => useGameSessionStore.setState({ timeUp: false }));
    expect(screen.queryByText("Time's up!")).not.toBeInTheDocument();
  });
});
