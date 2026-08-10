import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GameType, RecipeOption } from "../types/game";

const { purchaseItemMock, requestStoreStateMock, storeState } = vi.hoisted(() => ({
  purchaseItemMock: vi.fn(),
  requestStoreStateMock: vi.fn(),
  storeState: {
    gameType: "baking" as GameType | null,
    selectedRecipe: [{ id: "cosmopolitan", name: "Cosmopolitan" }] as RecipeOption[],
    points: 100,
    storeQuantities: {} as Record<string, number>,
    unlocks: { ingredients: [] as string[], designs: [] as string[], icing: false },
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

import StoreTab from "./StoreTab";

describe("StoreTab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    storeState.gameType = "baking";
    storeState.selectedRecipe = [{ id: "cosmopolitan", name: "Cosmopolitan" }];
    storeState.points = 100;
    storeState.storeQuantities = {};
    storeState.unlocks = { ingredients: [], designs: [], icing: false };
  });

  it("requests store state on mount", () => {
    render(<StoreTab />);
    expect(requestStoreStateMock).toHaveBeenCalled();
  });

  it("shows the balance and the recipe's required ingredients with prices", () => {
    render(<StoreTab />);

    expect(screen.getByText("💰 100 pts")).toBeInTheDocument();
    expect(screen.getByText("Vodka")).toBeInTheDocument();
    expect(screen.getByText("Triple Sec")).toBeInTheDocument();
    expect(screen.getAllByText("15 pts").length).toBeGreaterThan(0);
  });

  it("shows the baking tools section for a Baking Game", () => {
    render(<StoreTab />);
    expect(screen.getByText("Whisk")).toBeInTheDocument();
    expect(screen.getByText("Stand Mixer")).toBeInTheDocument();
  });

  it("shows the mixing tools section for a Mixing Game", () => {
    storeState.gameType = "mixing";
    render(<StoreTab />);
    expect(screen.getByText("Cocktail Shaker")).toBeInTheDocument();
    expect(screen.queryByText("Whisk")).not.toBeInTheDocument();
  });

  it("clicking Buy on an affordable, in-stock item calls purchaseItem", () => {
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

  it("shows Sold Out and disables the button when stock is depleted", () => {
    storeState.storeQuantities = { vodka: 0 };
    render(<StoreTab />);

    const soldOutButton = screen.getAllByRole("button", { name: "Sold Out" })[0];
    expect(soldOutButton).toBeDisabled();
  });

  it("shows Owned and disables the button for an already-collected ingredient", () => {
    storeState.unlocks = { ingredients: ["vodka"], designs: [], icing: false };
    render(<StoreTab />);

    const ownedButton = screen.getAllByRole("button", { name: "Owned" })[0];
    expect(ownedButton).toBeDisabled();
  });
});
