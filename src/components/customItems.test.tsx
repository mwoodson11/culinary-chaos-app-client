import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const listeners = vi.hoisted(() => new Map<string, (payload?: unknown) => void>());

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
import type { CustomItemDefinition, StoreItem } from "../types/game";
import HostStoreTab from "./host/HostStoreTab";
import PlayerStatusRow from "./host/PlayerStatusRow";
import InventoryModal from "./InventoryModal";
import StoreTab from "./StoreTab";

const PASS: CustomItemDefinition = {
  id: "custom-1",
  name: "Taste-test pass",
  description: "Taste another team's batter",
  price: 40,
  stock: 3,
  limit: 1,
};
const PASS_ITEM: StoreItem = { id: "custom-1", name: "Taste-test pass", category: "custom", price: 40 };

function fromServer(event: string, payload?: unknown) {
  const handler = listeners.get(event);
  if (!handler) throw new Error(`no listener for ${event}`);
  handler(payload);
}

function setup(state: Partial<ReturnType<typeof useGameSessionStore.getState>> = {}) {
  useGameSessionStore.getState().leaveGame();
  useGameSessionStore.setState({
    gameid: "1001",
    username: "Mark",
    role: "player",
    gameType: "baking",
    selectedRecipe: [{ id: "layer-cake", name: "Layer Cake" }],
    points: 100,
    players: ["Mark", "Sarah"],
    ...state,
  });
  vi.clearAllMocks();
}

describe("custom items in the store slice", () => {
  beforeEach(() => setup());

  it("takes custom items from storeUpdate", () => {
    fromServer("storeUpdate", { quantities: {}, config: {}, customItems: [PASS] });
    expect(useGameSessionStore.getState().customItems).toEqual([PASS]);
  });

  it("useCustomItem emits and customItemUsed shows a toast", () => {
    useGameSessionStore.getState().useCustomItem("custom-1");
    expect(socket.emit).toHaveBeenCalledWith("useCustomItem", { gameid: "1001", itemId: "custom-1" });
    fromServer("customItemUsed", { itemId: "custom-1", name: "Taste-test pass" });
    expect(useGameSessionStore.getState().lastGameEvent?.message).toBe("You used Taste-test pass — show the host!");
  });
});

describe("player Store", () => {
  it("shows a Custom tab only when there are custom items", () => {
    setup();
    const { unmount } = render(<StoreTab />);
    expect(screen.queryByRole("button", { name: "Custom" })).not.toBeInTheDocument();
    unmount();

    setup({ customItems: [PASS] });
    render(<StoreTab />);
    fireEvent.click(screen.getByRole("button", { name: "Custom" }));
    expect(screen.getByText("Taste another team's batter")).toBeInTheDocument();
    expect(screen.getByText("3 left · 1 per player")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Buy" }));
    expect(socket.emit).toHaveBeenCalledWith("purchaseItem", {
      gameid: "1001",
      username: "Mark",
      item: PASS_ITEM,
    });
  });

  it("shows when the player has bought their limit, even if they used it", () => {
    setup({ customItems: [PASS], unlocks: { ingredients: [], designs: [], icing: false, custom: { "custom-1": 1 } } });
    render(<StoreTab />);
    fireEvent.click(screen.getByRole("button", { name: "Custom" }));
    expect(screen.getByRole("button", { name: "Limit reached" })).toBeDisabled();
  });

  it("shows sold out and host-disabled custom items", () => {
    setup({ customItems: [PASS, { ...PASS, id: "custom-2", name: "Skip a step" }] });
    useGameSessionStore.setState({
      storeQuantities: { "custom-1": 0 },
      storeConfig: { "custom-2": { enabled: false } },
    });
    render(<StoreTab />);
    fireEvent.click(screen.getByRole("button", { name: "Custom" }));
    expect(screen.getByRole("button", { name: "Sold Out" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Unavailable" })).toBeDisabled();
  });
});

describe("Inventory", () => {
  it("lists held custom items with a Use button", () => {
    setup({ inventory: [PASS_ITEM, PASS_ITEM] });
    render(<InventoryModal open onClose={() => {}} />);
    const list = screen.getByRole("list", { name: "Custom items" });
    expect(within(list).getByText("Taste-test pass")).toBeInTheDocument();
    fireEvent.click(within(list).getByRole("button", { name: "Use" }));
    expect(socket.emit).toHaveBeenCalledWith("useCustomItem", { gameid: "1001", itemId: "custom-1" });
  });
});

describe("host views", () => {
  it("Player Status shows held custom items with counts", () => {
    setup({ role: "host", username: null });
    render(
      <PlayerStatusRow
        player={{
          username: "Mark",
          points: 60,
          activeBuffs: {},
          activeDebuffs: {},
          customItems: [{ id: "custom-1", name: "Taste-test pass", count: 2 }],
        }}
      />,
    );
    expect(screen.getByText("Taste-test pass ×2")).toBeInTheDocument();
  });

  it("the Store tab lists custom items with toggle and price", () => {
    setup({ role: "host", username: null, customItems: [PASS] });
    render(<HostStoreTab />);
    expect(screen.getByText("Custom items")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("switch", { name: "Enable Taste-test pass" }));
    expect(socket.emit).toHaveBeenCalledWith(
      "updateStoreConfig",
      expect.objectContaining({ gameid: "1001", itemId: "custom-1", enabled: false }),
    );
    expect(screen.getByLabelText("Price for Taste-test pass")).toHaveValue("40");
  });
});
