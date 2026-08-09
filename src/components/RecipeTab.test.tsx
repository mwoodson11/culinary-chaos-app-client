import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GameType, RecipeOption } from "../types/game";

const { toggleIngredientCollectedMock, storeState } = vi.hoisted(() => ({
  toggleIngredientCollectedMock: vi.fn(),
  storeState: {
    gameType: "baking" as GameType | null,
    selectedRecipe: [{ id: "cosmopolitan", name: "Cosmopolitan" }] as RecipeOption[],
    unlocks: { ingredients: [] as string[], designs: [] as string[], icing: false },
  },
}));

vi.mock("../store/gameSessionStore", () => ({
  useGameSessionStore: (
    selector: (
      state: typeof storeState & {
        toggleIngredientCollected: typeof toggleIngredientCollectedMock;
      },
    ) => unknown,
  ) =>
    selector({
      ...storeState,
      toggleIngredientCollected: toggleIngredientCollectedMock,
    }),
}));

import RecipeTab from "./RecipeTab";

describe("RecipeTab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    storeState.gameType = "baking";
    storeState.selectedRecipe = [{ id: "cosmopolitan", name: "Cosmopolitan" }];
    storeState.unlocks = { ingredients: [], designs: [], icing: false };
  });

  it("shows the recipe name and full ingredient checklist, all unchecked", () => {
    render(<RecipeTab />);

    expect(screen.getByText("Cosmopolitan")).toBeInTheDocument();
    expect(screen.getByText("Vodka")).toBeInTheDocument();
    expect(screen.getByText("Triple Sec")).toBeInTheDocument();
    expect(screen.getByText("Cranberry Juice")).toBeInTheDocument();
    expect(screen.getByText("Lime Juice")).toBeInTheDocument();
    expect(screen.getByText("0/4 collected")).toBeInTheDocument();
  });

  it("clicking an ingredient row calls toggleIngredientCollected with its id", () => {
    render(<RecipeTab />);

    fireEvent.click(screen.getByText("Vodka"));

    expect(toggleIngredientCollectedMock).toHaveBeenCalledWith("vodka");
  });

  it("reflects collected ingredients in the progress counter", () => {
    storeState.unlocks = {
      ingredients: ["vodka", "triple-sec"],
      designs: [],
      icing: false,
    };
    render(<RecipeTab />);

    expect(screen.getByText("2/4 collected")).toBeInTheDocument();
  });

  it("shows a completion banner once every ingredient is collected", () => {
    storeState.unlocks = {
      ingredients: ["vodka", "triple-sec", "cranberry-juice", "lime-juice"],
      designs: [],
      icing: false,
    };
    render(<RecipeTab />);

    expect(
      screen.getByText(/Recipe complete! All ingredients collected\./),
    ).toBeInTheDocument();
  });

  it("does not show the completion banner until all ingredients are collected", () => {
    storeState.unlocks = {
      ingredients: ["vodka", "triple-sec", "cranberry-juice"],
      designs: [],
      icing: false,
    };
    render(<RecipeTab />);

    expect(
      screen.queryByText(/Recipe complete!/),
    ).not.toBeInTheDocument();
  });

  it("aggregates ingredients across multiple selected recipes without duplicates", () => {
    storeState.gameType = "design";
    storeState.selectedRecipe = [
      { id: "snowman", name: "Snowman" },
      { id: "star", name: "Star" },
    ];
    render(<RecipeTab />);

    // Both share flour/sugar/butter/eggs; snowman adds royal icing + food
    // coloring, star adds yellow icing + edible glitter -> 8 distinct total.
    expect(screen.getByText("0/8 collected")).toBeInTheDocument();
    expect(screen.getAllByText("Flour").length).toBe(1);
  });
});
