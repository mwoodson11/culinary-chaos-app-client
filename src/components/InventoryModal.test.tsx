import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { StoreItem } from "../types/game";

const { useItemMock, applyDebuffMock, storeState } = vi.hoisted(() => ({
  useItemMock: vi.fn(),
  applyDebuffMock: vi.fn(),
  storeState: {
    inventory: [] as StoreItem[],
    players: ["John", "Mark", "Sam"] as string[],
    username: "John" as string | null,
    effectsLocked: false,
    debuffsOpenIn: 0,
  },
}));

vi.mock("../store/gameSessionStore", () => ({
  useGameSessionStore: (
    selector: (
      state: typeof storeState & {
        useItem: typeof useItemMock;
        applyDebuff: typeof applyDebuffMock;
      },
    ) => unknown,
  ) => selector({ ...storeState, useItem: useItemMock, applyDebuff: applyDebuffMock }),
}));

import InventoryModal from "./InventoryModal";

const DOUBLE_POINTS: StoreItem = {
  id: "double-points",
  name: "Double Points",
  category: "buff",
  price: 150,
};
const FREEZE: StoreItem = { id: "freeze", name: "Freeze Player", category: "debuff", price: 150 };
const WHISK: StoreItem = { id: "whisk", name: "Whisk", category: "tool", price: 15 };

describe("InventoryModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    storeState.inventory = [];
    storeState.players = ["John", "Mark", "Sam"];
    storeState.username = "John";
    storeState.effectsLocked = false;
    storeState.debuffsOpenIn = 0;
  });

  it("holds debuffs back until they open, but not buffs", () => {
    storeState.inventory = [DOUBLE_POINTS, FREEZE];
    storeState.debuffsOpenIn = 65;
    const { rerender } = render(<InventoryModal open onClose={vi.fn()} />);
    expect(screen.getByText("Debuffs can't be used yet. They open in 1:05.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Use on…" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Use" })).toBeEnabled();
    storeState.debuffsOpenIn = 0;
    rerender(<InventoryModal open onClose={vi.fn()} />);
    expect(screen.queryByText(/They open in/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Use on…" })).toBeEnabled();
  });

  it("shows empty-state text when there are no buffs, debuffs, or tools", () => {
    render(<InventoryModal open onClose={vi.fn()} />);

    expect(screen.getByText("No buffs yet.")).toBeInTheDocument();
    expect(screen.getByText("No debuffs yet.")).toBeInTheDocument();
    expect(screen.getByText("No tools yet.")).toBeInTheDocument();
  });

  it("shows a purchased tool in the Tools section, aggregated by quantity", () => {
    storeState.inventory = [WHISK, WHISK];
    render(<InventoryModal open onClose={vi.fn()} />);

    expect(screen.getByText("Whisk")).toBeInTheDocument();
    expect(screen.getByText("x2")).toBeInTheDocument();
    expect(screen.queryByText("No tools yet.")).not.toBeInTheDocument();
  });

  it("aggregates duplicate items into a quantity chip", () => {
    storeState.inventory = [DOUBLE_POINTS, DOUBLE_POINTS];
    render(<InventoryModal open onClose={vi.fn()} />);

    expect(screen.getByText("x2")).toBeInTheDocument();
  });

  it("clicking Use on a buff calls useItem", () => {
    storeState.inventory = [DOUBLE_POINTS];
    render(<InventoryModal open onClose={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Use" }));

    expect(useItemMock).toHaveBeenCalledWith(DOUBLE_POINTS);
  });

  it("clicking Use on… for a debuff opens a target picker excluding yourself, and picking a target calls applyDebuff", () => {
    storeState.inventory = [FREEZE];
    render(<InventoryModal open onClose={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Use on…" }));

    expect(screen.queryByRole("menuitem", { name: "John" })).not.toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Mark" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Sam" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("menuitem", { name: "Mark" }));

    expect(applyDebuffMock).toHaveBeenCalledWith("Mark", FREEZE);
  });

  it("turns off Use while buffs and debuffs are off, closing an open target menu", () => {
    storeState.inventory = [DOUBLE_POINTS, FREEZE];
    const { rerender } = render(<InventoryModal open onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Use on…" }));
    expect(screen.getByRole("menu")).toBeInTheDocument();
    storeState.effectsLocked = true;
    rerender(<InventoryModal open onClose={vi.fn()} />);
    expect(screen.getByText(/off for the final 5 minutes/)).toBeInTheDocument();
    for (const name of ["Use", "Use on…"]) {
      expect(screen.getByRole("button", { name, hidden: true })).toBeDisabled();
    }
    storeState.effectsLocked = false;
    rerender(<InventoryModal open onClose={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Use", hidden: true })).toBeEnabled();
  });

  it("disables Use on… when there are no other players", () => {
    storeState.inventory = [FREEZE];
    storeState.players = ["John"];
    render(<InventoryModal open onClose={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Use on…" })).toBeDisabled();
  });

  it("calls onClose when the close button is clicked", () => {
    const onClose = vi.fn();
    render(<InventoryModal open onClose={onClose} />);

    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(onClose).toHaveBeenCalled();
  });
});
