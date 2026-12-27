import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ActiveEffect, GameType, RecipeOption, StoreItem, StoreItemConfig } from "../types/game";

const { purchaseItemMock, requestStoreStateMock, storeState } = vi.hoisted(() => ({
  purchaseItemMock: vi.fn(),
  requestStoreStateMock: vi.fn(),
  storeState: {
    gameType: "baking" as GameType | null,
    selectedRecipe: [{ id: "cosmopolitan", name: "Cosmopolitan" }] as RecipeOption[],
    points: 100,
    storeQuantities: {} as Record<string, number>,
    storeConfig: {} as Record<string, StoreItemConfig>,
    customItems: [],
    effectsLocked: false,
    debuffsOpenIn: 0,
    inventory: [] as StoreItem[],
    unlocks: { ingredients: [] as string[], designs: [] as string[], icing: false },
    activeBuffs: {} as Record<string, ActiveEffect>,
    activeDebuffs: {} as Record<string, ActiveEffect>,
  },
}));

vi.mock("../store/gameSessionStore", () => ({
  useGameSessionStore: (
    selector: (
      state: typeof storeState & {
        purchaseItem: typeof purchaseItemMock;
        requestStoreState: typeof requestStoreStateMock;
      },
    ) => unknown,
  ) =>
    selector({
      ...storeState,
      purchaseItem: purchaseItemMock,
      requestStoreState: requestStoreStateMock,
    }),
}));

import { ITEM_IMAGES } from "../data/itemImages";
import StoreTab from "./StoreTab";

function switchToTab(label: string) {
  fireEvent.click(screen.getByRole("button", { name: label }));
}

const cardOf = (name: string) => screen.getByText(name).closest(".MuiCard-root") as HTMLElement;

describe("StoreTab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    storeState.gameType = "baking";
    storeState.selectedRecipe = [{ id: "cosmopolitan", name: "Cosmopolitan" }];
    storeState.points = 100;
    storeState.storeQuantities = {};
    storeState.storeConfig = {};
    storeState.effectsLocked = false;
    storeState.debuffsOpenIn = 0;
    storeState.inventory = [];
    storeState.unlocks = { ingredients: [], designs: [], icing: false };
    storeState.activeBuffs = {};
    storeState.activeDebuffs = {};
  });

  it("requests store state on mount", () => {
    render(<StoreTab />);
    expect(requestStoreStateMock).toHaveBeenCalled();
  });

  it("defaults to the Ingredients tab, showing the balance and required ingredients with prices", () => {
    render(<StoreTab />);

    expect(screen.getByText("💰 100 pts")).toBeInTheDocument();
    expect(screen.getByText("Vodka")).toBeInTheDocument();
    expect(screen.getByText("Triple Sec")).toBeInTheDocument();
    expect(screen.getAllByText("15 pts").length).toBeGreaterThan(0);
  });

  it("shows the baking tools on the Tools tab for a Baking Game", () => {
    render(<StoreTab />);
    switchToTab("Tools");

    expect(screen.getByText("Whisk")).toBeInTheDocument();
    expect(screen.queryByText("Stand Mixer")).not.toBeInTheDocument();
    expect(screen.queryByText("Vodka")).not.toBeInTheDocument();
  });

  it("shows an item's photo when it has one, and the icon otherwise", () => {
    ITEM_IMAGES.vodka = "/item-images/test.jpg";
    const { container } = render(<StoreTab />);
    delete ITEM_IMAGES.vodka;
    expect(container.querySelectorAll('img[src="/item-images/test.jpg"]')).toHaveLength(1);
    expect(screen.getAllByTestId("KitchenIcon")).toHaveLength(3);
  });

  it("shows the mixing tools on the Tools tab for a Mixing Game", () => {
    storeState.gameType = "mixing";
    render(<StoreTab />);
    switchToTab("Tools");

    expect(screen.getByText("Cocktail Shaker")).toBeInTheDocument();
    expect(screen.queryByText("Whisk")).not.toBeInTheDocument();
  });

  it("clicking Buy on an affordable, in-stock ingredient calls purchaseItem", () => {
    render(<StoreTab />);

    fireEvent.click(screen.getAllByRole("button", { name: "Buy" })[0]);

    expect(purchaseItemMock).toHaveBeenCalledWith({
      id: "vodka",
      name: "Vodka",
      category: "ingredient",
      price: 15,
    });
  });

  it("disables Buy when the player cannot afford the item", () => {
    storeState.points = 5;
    render(<StoreTab />);

    const buyButtons = screen.getAllByRole("button", { name: "Buy" });
    expect(buyButtons.length).toBeGreaterThan(0);
    buyButtons.forEach((button) => expect(button).toBeDisabled());
  });

  it("shows Owned and disables the button for an already-collected ingredient", () => {
    storeState.unlocks = { ingredients: ["vodka"], designs: [], icing: false };
    render(<StoreTab />);

    const ownedButton = screen.getAllByRole("button", { name: "Owned" })[0];
    expect(ownedButton).toBeDisabled();
  });

  it("shows no stock count for ingredients, which never run out", () => {
    storeState.storeQuantities = { vodka: 0 };
    render(<StoreTab />);
    expect(screen.queryByText(/ left$/)).not.toBeInTheDocument();
    expect(screen.queryByText("Sold Out")).not.toBeInTheDocument();
  });

  it("stops selling buffs and debuffs, and only those, while effects are off", () => {
    storeState.points = 1000;
    storeState.effectsLocked = true;
    const { rerender } = render(<StoreTab />);
    expect(screen.queryByText(/off for the final 5 minutes/)).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Buy" })[0]).toBeEnabled();
    for (const tab of ["Buffs", "Debuffs"]) {
      switchToTab(tab);
      expect(screen.getByText(/off for the final 5 minutes/)).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Buy" })).not.toBeInTheDocument();
      for (const button of screen.getAllByRole("button", { name: "Unavailable" })) expect(button).toBeDisabled();
    }
    storeState.effectsLocked = false;
    rerender(<StoreTab />);
    expect(screen.getAllByRole("button", { name: "Buy" })[0]).toBeEnabled();
  });

  it("shows no stock count for tools, which never run out", () => {
    storeState.storeQuantities = { "rolling-pin": 0 };
    render(<StoreTab />);
    switchToTab("Tools");
    expect(screen.queryByText(/left/)).not.toBeInTheDocument();
    expect(screen.queryByText("Sold Out")).not.toBeInTheDocument();
  });

  it("shows a tool the player has as Owned", () => {
    storeState.inventory = [{ id: "whisk", name: "Whisk", category: "tool", price: 15 }];
    render(<StoreTab />);
    switchToTab("Tools");
    expect(within(cardOf("Whisk")).getByRole("button", { name: "Owned" })).toBeDisabled();
    expect(within(cardOf("Rolling Pin")).getByRole("button", { name: "Buy" })).toBeEnabled();
  });

  it("sells one bowl per player, of any size", () => {
    const { rerender } = render(<StoreTab />);
    switchToTab("Tools");
    for (const [name, price] of [["Small Bowl", 10], ["Medium Bowl", 20], ["Large Bowl", 35]]) {
      expect(cardOf(String(name)).textContent).toContain(`${price} pts`);
    }
    storeState.inventory = [{ id: "medium-bowl", name: "Medium Bowl", category: "tool", price: 20 }];
    rerender(<StoreTab />);
    expect(within(cardOf("Medium Bowl")).getByRole("button", { name: "Owned" })).toBeDisabled();
    for (const name of ["Small Bowl", "Large Bowl"]) {
      expect(within(cardOf(name)).getByRole("button", { name: "One per player" })).toBeDisabled();
    }
  });

  it("shows a buff or debuff the host turned off as Unavailable, at its own price", () => {
    storeState.points = 1000;
    storeState.storeConfig = { haggler: { enabled: false }, "dirty-hands": { enabled: false, price: 1 } };
    render(<StoreTab />);
    switchToTab("Buffs");
    expect(within(cardOf("Haggler")).getByRole("button", { name: "Unavailable" })).toBeDisabled();
    expect(within(cardOf("Immunity")).getByRole("button", { name: "Buy" })).toBeEnabled();
    switchToTab("Debuffs");
    expect(within(cardOf("Dirty Hands")).getByRole("button", { name: "Unavailable" })).toBeDisabled();
    expect(cardOf("Dirty Hands").textContent).toContain("150 pts");
  });

  it("says when debuffs open, but still sells them", () => {
    storeState.points = 1000;
    storeState.debuffsOpenIn = 360;
    const { rerender } = render(<StoreTab />);
    switchToTab("Buffs");
    expect(screen.queryByText(/They open in/)).not.toBeInTheDocument();
    switchToTab("Debuffs");
    expect(screen.getByText("Debuffs can't be used yet. They open in 6:00.")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Buy" })[0]).toBeEnabled();
    storeState.debuffsOpenIn = 0;
    rerender(<StoreTab />);
    expect(screen.queryByText(/They open in/)).not.toBeInTheDocument();
  });

  it("keeps debuffs at full price with Haggler", () => {
    storeState.points = 60;
    storeState.activeBuffs = {
      haggler: { item: { id: "haggler", name: "Haggler", category: "buff", price: 100 }, expiresAt: Date.now() + 60_000 },
    };
    render(<StoreTab />);
    switchToTab("Debuffs");
    expect(cardOf("Store Closed").textContent).toContain("70 pts");
    expect(within(cardOf("Store Closed")).getByRole("button", { name: "Buy" })).toBeDisabled();
    expect(within(cardOf("Viewing Eye")).getByRole("button", { name: "Buy" })).toBeEnabled();
    switchToTab("Buffs");
    expect(within(cardOf("Debuff Cleanse")).getByRole("button", { name: "Buy" })).toBeEnabled();
  });

  it("shows a host-disabled item as Unavailable with its Buy action disabled", () => {
    storeState.storeConfig = { "rolling-pin": { enabled: false } };
    render(<StoreTab />);
    switchToTab("Tools");

    const rollingPinCard = screen.getByText("Rolling Pin").closest(".MuiCard-root");
    expect(rollingPinCard?.querySelector("button:disabled")?.textContent).toBe("Unavailable");
  });

  it("shows a host-overridden price and purchases at that price", () => {
    storeState.storeConfig = { "rolling-pin": { price: 80 } };
    render(<StoreTab />);
    switchToTab("Tools");

    const rollingPinCard = screen.getByText("Rolling Pin").closest(".MuiCard-root") as HTMLElement;
    expect(rollingPinCard.textContent).toContain("80 pts");
    fireEvent.click(rollingPinCard.querySelector("button") as HTMLButtonElement);
    expect(purchaseItemMock).toHaveBeenCalledWith(
      expect.objectContaining({ id: "rolling-pin", price: 80 }),
    );
  });

  it("shows all 5 buffs with a BUFF chip on the Buffs tab and purchases via purchaseItem", () => {
    storeState.points = 300; // Double Points costs 150, above the default 100
    render(<StoreTab />);
    switchToTab("Buffs");

    expect(screen.getByText("Double Points")).toBeInTheDocument();
    expect(screen.getByText("Haggler")).toBeInTheDocument();
    expect(screen.getAllByText("BUFF").length).toBe(5);

    fireEvent.click(screen.getAllByRole("button", { name: "Buy" })[0]);
    expect(purchaseItemMock).toHaveBeenCalledWith({
      id: "double-points",
      name: "Double Points",
      category: "buff",
      price: 150,
    });
  });

  it("explains what Immunity and Debuff Reflect do and don't stop", () => {
    render(<StoreTab />);
    switchToTab("Buffs");
    expect(
      screen.getByText("Blocks the next debuff used directly on you. Doesn't block reflected debuffs."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Sends the next debuff used on you back to its sender. Lasts 5 minutes. (5 min)"),
    ).toBeInTheDocument();
  });

  it("shows all 7 debuffs with a DEBUFF chip on the Debuffs tab, never Sold Out regardless of stock", () => {
    storeState.storeQuantities = { freeze: 0 };
    render(<StoreTab />);
    switchToTab("Debuffs");

    expect(screen.getByText("Freeze Player")).toBeInTheDocument();
    expect(screen.getByText("Viewing Eye")).toBeInTheDocument();
    expect(screen.getAllByText("DEBUFF").length).toBe(7);
    expect(screen.queryByRole("button", { name: "Sold Out" })).not.toBeInTheDocument();
  });

  it("shows a closed message instead of items while store-closed is active", () => {
    storeState.activeDebuffs = {
      "store-closed": {
        item: { id: "store-closed", name: "Store Closed", category: "debuff", price: 100 },
        expiresAt: Date.now() + 60_000,
      },
    };
    render(<StoreTab />);

    expect(screen.getByText(/Store closed/)).toBeInTheDocument();
    expect(screen.queryByText("Vodka")).not.toBeInTheDocument();
  });

  describe("with Haggler", () => {
    const cleanseCard = () => screen.getByText("Debuff Cleanse").closest(".MuiCard-root") as HTMLElement;

    it("shows the discounted price next to the full one, and sells at it", () => {
      storeState.activeBuffs = { haggler: { item: { id: "haggler", name: "Haggler", category: "buff", price: 100 }, expiresAt: Date.now() + 5000 } };
      storeState.points = 60;
      render(<StoreTab />);
      switchToTab("Buffs");

      const card = within(cleanseCard());
      expect(cleanseCard()).toHaveTextContent("60 full price 80 pts");
      expect(card.getByText("80")).toHaveProperty("tagName", "S");
      fireEvent.click(card.getByRole("button", { name: "Buy" }));
      expect(purchaseItemMock).toHaveBeenCalledWith(expect.objectContaining({ id: "debuff-cleanse", price: 80 }));
    });

    it("discounts the host's price, rounded like the server does", () => {
      storeState.activeBuffs = { haggler: { item: { id: "haggler", name: "Haggler", category: "buff", price: 100 }, expiresAt: Date.now() + 5000 } };
      storeState.storeConfig = { vodka: { price: 50 } };
      storeState.points = 38;
      render(<StoreTab />);
      const card = screen.getByText("Vodka").closest(".MuiCard-root") as HTMLElement;
      // 37.5 rounds up, so 38 is just enough.
      expect(card).toHaveTextContent("38 full price 50 pts");
      expect(within(card).getByRole("button", { name: "Buy" })).toBeEnabled();
    });

    it("goes back to full prices when it runs out", () => {
      vi.useFakeTimers();
      try {
        storeState.activeBuffs = { haggler: { item: { id: "haggler", name: "Haggler", category: "buff", price: 100 }, expiresAt: Date.now() + 5000 } };
        storeState.points = 60;
        render(<StoreTab />);
        switchToTab("Buffs");
        expect(within(cleanseCard()).getByRole("button", { name: "Buy" })).toBeEnabled();
        act(() => vi.advanceTimersByTime(6000));
        expect(cleanseCard()).toHaveTextContent("80 pts");
        expect(cleanseCard()).not.toHaveTextContent("full price");
        expect(within(cleanseCard()).getByRole("button", { name: "Buy" })).toBeDisabled();
      } finally {
        vi.useRealTimers();
      }
    });
  });
});
