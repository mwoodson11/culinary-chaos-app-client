import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../socket", () => ({ socket: { on: vi.fn(), emit: vi.fn() } }));

import { useGameSessionStore } from "../store/gameSessionStore";
import HostAwayBanner from "./HostAwayBanner";

const MESSAGE = "Host disconnected — waiting for them to return";

describe("HostAwayBanner", () => {
  beforeEach(() => {
    useGameSessionStore.setState({ role: "player", hostConnected: true });
  });

  it("is hidden while the host is connected", () => {
    render(<HostAwayBanner />);
    expect(screen.queryByText(MESSAGE)).not.toBeInTheDocument();
  });

  it("shows players that the host is away", () => {
    useGameSessionStore.setState({ hostConnected: false });
    render(<HostAwayBanner />);
    expect(screen.getByText(MESSAGE)).toBeInTheDocument();
  });

  it("never shows on the host's own screen", () => {
    useGameSessionStore.setState({ role: "host", hostConnected: false });
    render(<HostAwayBanner />);
    expect(screen.queryByText(MESSAGE)).not.toBeInTheDocument();
  });
});
