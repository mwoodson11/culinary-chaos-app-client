import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ActiveEffect, RecipeOption } from "../types/game";

const { purchaseDesignMock, storeState } = vi.hoisted(() => ({
  purchaseDesignMock: vi.fn(),
  storeState: {
    selectedRecipe: [
      { id: "snowman", name: "Snowman" },
      { id: "star", name: "Star" },
    ] as RecipeOption[],
    points: 100,
    activeBuffs: {} as Record<string, ActiveEffect>,
    unlocks: { ingredients: [] as string[], designs: [] as string[], icing: false },
  },
}));

vi.mock("../store/gameSessionStore", () => ({
  useGameSessionStore: (
    selector: (
      state: typeof storeState & { purchaseDesign: typeof purchaseDesignMock },
    ) => unknown,
  ) => selector({ ...storeState, purchaseDesign: purchaseDesignMock }),
}));

import DesignsTab from "./DesignsTab";

describe("DesignsTab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    storeState.selectedRecipe = [
      { id: "snowman", name: "Snowman" },
      { id: "star", name: "Star" },
    ];
    storeState.points = 100;
    storeState.activeBuffs = {};
    storeState.unlocks = { ingredients: [], designs: [], icing: false };
  });

  it("shows the header and one card per selected shape, all locked with generic labels (no name leak)", () => {
    render(<DesignsTab />);

    expect(screen.getByText("Cookie designs")).toBeInTheDocument();
    expect(screen.getByText("Design #1")).toBeInTheDocument();
    expect(screen.getByText("Design #2")).toBeInTheDocument();
    expect(screen.queryByText("Snowman")).not.toBeInTheDocument();
    expect(screen.queryByText("Star")).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Unlock (100)" }).length).toBe(2);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("reveals the real name and photo for an unlocked design, leaving the rest as a generic locked label", () => {
    storeState.unlocks = { ingredients: [], designs: ["snowman"], icing: false };
    render(<DesignsTab />);

    expect(screen.getByRole("img", { name: "Snowman" })).toBeInTheDocument();
    expect(screen.getByText("Snowman")).toBeInTheDocument();
    expect(screen.getByText("Unlocked")).toBeInTheDocument();
    expect(screen.getByText("Design #2")).toBeInTheDocument();
    expect(screen.queryByText("Star")).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Unlock (100)" }).length).toBe(1);
    expect(screen.queryByRole("img", { name: "Star" })).not.toBeInTheDocument();
  });

  it("calls purchaseDesign with the design's id when its unlock button is clicked", () => {
    render(<DesignsTab />);

    fireEvent.click(screen.getAllByRole("button", { name: "Unlock (100)" })[0]);

    expect(purchaseDesignMock).toHaveBeenCalledWith("snowman");
  });

  it("disables the unlock button when the player can't afford it", () => {
    storeState.points = 50;
    render(<DesignsTab />);

    screen
      .getAllByRole("button", { name: "Unlock (100)" })
      .forEach((button) => expect(button).toBeDisabled());
  });

  it("unlocks at the discounted price with Haggler", () => {
    storeState.activeBuffs = { haggler: { item: { id: "haggler", name: "Haggler", category: "buff", price: 100 }, expiresAt: Date.now() + 5000 } };
    storeState.points = 75;
    render(<DesignsTab />);

    const [first] = screen.getAllByRole("button", { name: "Unlock (75 full price 100)" });
    fireEvent.click(first);
    expect(purchaseDesignMock).toHaveBeenCalledWith("snowman");
  });
});
