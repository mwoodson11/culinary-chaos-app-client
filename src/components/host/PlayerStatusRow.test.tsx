import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../socket", () => ({ socket: { on: vi.fn(), emit: vi.fn() } }));

import { socket } from "../../socket";
import { useGameSessionStore } from "../../store/gameSessionStore";
import { resetHostStore } from "../../test/hostTestUtils";
import type { HostPlayerStatus } from "../../types/game";
import PlayerStatusRow from "./PlayerStatusRow";

const FUTURE = Date.now() + 60_000;

function player(overrides: Partial<HostPlayerStatus> = {}): HostPlayerStatus {
  return { username: "Mark", points: 1800, activeBuffs: {}, activeDebuffs: {}, ...overrides };
}

describe("PlayerStatusRow", () => {
  beforeEach(() => {
    resetHostStore();
  });

  it("shows the avatar initial, name, and points", () => {
    render(<PlayerStatusRow player={player()} />);

    expect(screen.getByText("M")).toBeInTheDocument();
    expect(screen.getByText("Mark")).toBeInTheDocument();
    expect(screen.getByText("1,800")).toBeInTheDocument();
  });

  it("adds and subtracts the entered amount via adjustPlayerPoints", () => {
    render(<PlayerStatusRow player={player()} />);

    fireEvent.change(screen.getByLabelText("Points amount for Mark"), { target: { value: "50" } });
    fireEvent.click(screen.getByRole("button", { name: "Add points to Mark" }));
    fireEvent.click(screen.getByRole("button", { name: "Subtract points from Mark" }));

    expect(socket.emit).toHaveBeenCalledWith("adjustPlayerPoints", {
      gameid: "1001",
      username: "Mark",
      delta: 50,
    });
    expect(socket.emit).toHaveBeenCalledWith("adjustPlayerPoints", {
      gameid: "1001",
      username: "Mark",
      delta: -50,
    });
  });

  it.each(["", "0", "-5", "2.5", "abc"])("disables the +/- controls for amount %j", (value) => {
    render(<PlayerStatusRow player={player()} />);

    fireEvent.change(screen.getByLabelText("Points amount for Mark"), { target: { value } });

    expect(screen.getByRole("button", { name: "Add points to Mark" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Subtract points from Mark" })).toBeDisabled();
  });

  it("shows active effect chips and hides expired ones", () => {
    render(
      <PlayerStatusRow
        player={player({
          activeBuffs: {
            "double-points": {
              item: { id: "double-points", name: "Double Points", category: "buff", price: 150 },
              expiresAt: FUTURE,
            },
            haggler: {
              item: { id: "haggler", name: "Haggler", category: "buff", price: 100 },
              expiresAt: Date.now() - 1000,
            },
          },
          activeDebuffs: {
            freeze: {
              item: { id: "freeze", name: "Freeze Player", category: "debuff", price: 150 },
              expiresAt: FUTURE,
            },
          },
        })}
      />,
    );

    expect(screen.getByText("Double Points")).toBeInTheDocument();
    expect(screen.getByText("Freeze Player")).toBeInTheDocument();
    expect(screen.queryByText("Haggler")).not.toBeInTheDocument();
  });

  it("removing a debuff chip emits hostRemoveDebuff", () => {
    render(
      <PlayerStatusRow
        player={player({
          activeDebuffs: {
            freeze: {
              item: { id: "freeze", name: "Freeze Player", category: "debuff", price: 150 },
              expiresAt: FUTURE,
            },
          },
        })}
      />,
    );

    fireEvent.click(screen.getByLabelText("Remove Freeze Player from Mark"));

    expect(socket.emit).toHaveBeenCalledWith("hostRemoveDebuff", {
      gameid: "1001",
      username: "Mark",
      debuffId: "freeze",
    });
  });

  it("disables both grant buttons while buffs and debuffs are off", () => {
    resetHostStore({ effectsLocked: true });
    render(<PlayerStatusRow player={player()} />);
    const buttons = ["Grant buff to Mark", "Grant debuff to Mark"].map((name) => screen.getByRole("button", { name }));
    for (const button of buttons) expect(button).toBeDisabled();
    act(() => useGameSessionStore.setState({ effectsLocked: false }));
    for (const button of buttons) expect(button).toBeEnabled();
  });

  it("Grant buff lists only grantable buffs and emits hostAddBuff", () => {
    render(<PlayerStatusRow player={player()} />);

    fireEvent.click(screen.getByRole("button", { name: "Grant buff to Mark" }));
    const options = screen.getAllByRole("menuitem").map((item) => item.textContent);
    expect(options).toEqual(["Double Points", "Immunity", "Debuff Reflect", "Haggler"]);

    fireEvent.click(screen.getByRole("menuitem", { name: "Haggler" }));
    expect(socket.emit).toHaveBeenCalledWith("hostAddBuff", {
      gameid: "1001",
      username: "Mark",
      buffId: "haggler",
    });
  });

  it("Grant debuff lists only debuffs that last and emits hostAddDebuff", () => {
    render(<PlayerStatusRow player={player()} />);

    fireEvent.click(screen.getByRole("button", { name: "Grant debuff to Mark" }));
    const options = screen.getAllByRole("menuitem").map((item) => item.textContent);
    expect(options).toEqual(["Freeze Player", "Store Closed", "Solar Flare", "Dirty Hands"]);

    fireEvent.click(screen.getAllByRole("menuitem")[0]);
    expect(socket.emit).toHaveBeenCalledWith("hostAddDebuff", {
      gameid: "1001",
      username: "Mark",
      debuffId: "freeze",
    });
  });

  it("shows Dirty Hands as a chip the host can remove", () => {
    const item = { id: "dirty-hands", name: "Dirty Hands", category: "debuff" as const, price: 150 };
    render(<PlayerStatusRow player={player({ activeDebuffs: { "dirty-hands": { item, expiresAt: null } } })} />);
    fireEvent.click(screen.getByLabelText("Remove Dirty Hands from Mark"));
    expect(socket.emit).toHaveBeenCalledWith("hostRemoveDebuff", {
      gameid: "1001",
      username: "Mark",
      debuffId: "dirty-hands",
    });
  });

  it("marks a disconnected player Offline and keeps their controls usable", () => {
    render(<PlayerStatusRow player={player({ isConnected: false })} />);

    expect(screen.getByText("Offline")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Points amount for Mark"), { target: { value: "50" } });
    fireEvent.click(screen.getByRole("button", { name: "Add points to Mark" }));
    expect(socket.emit).toHaveBeenCalledWith("adjustPlayerPoints", {
      gameid: "1001",
      username: "Mark",
      delta: 50,
    });
  });

  it("shows no Offline marker for a connected player", () => {
    render(<PlayerStatusRow player={player({ isConnected: true })} />);
    expect(screen.queryByText("Offline")).not.toBeInTheDocument();
  });
});
