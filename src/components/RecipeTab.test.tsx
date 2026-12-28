import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ActiveEffect, GameType, RecipeOption, StoreItem } from "../types/game";

const { purchaseIcingMock, storeState } = vi.hoisted(() => ({
  purchaseIcingMock: vi.fn(),
  storeState: {
    gameType: "baking" as GameType | null,
    selectedRecipe: [{ id: "cosmopolitan", name: "Cosmopolitan" }] as RecipeOption[],
    unlocks: { ingredients: [] as string[], designs: [] as string[], icing: false },
    points: 100,
    inventory: [] as StoreItem[],
    activeBuffs: {} as Record<string, ActiveEffect>,
    activeDebuffs: {} as Record<string, ActiveEffect>,
  },
}));

vi.mock("../store/gameSessionStore", () => ({
  useGameSessionStore: (
    selector: (
      state: typeof storeState & { purchaseIcing: typeof purchaseIcingMock },
    ) => unknown,
  ) => selector({ ...storeState, purchaseIcing: purchaseIcingMock }),
}));

import { ICING_PRICE } from "../data/designSteps";
import { ITEM_IMAGES } from "../data/itemImages";
import RecipeTab from "./RecipeTab";

describe("RecipeTab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    storeState.gameType = "baking";
    storeState.selectedRecipe = [{ id: "cosmopolitan", name: "Cosmopolitan" }];
    storeState.unlocks = { ingredients: [], designs: [], icing: false };
    storeState.points = 100;
    storeState.inventory = [];
    storeState.activeBuffs = {};
    storeState.activeDebuffs = {};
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

  it("shows each ingredient's quantity alongside its name", () => {
    render(<RecipeTab />);

    expect(screen.getByText("1½ oz")).toBeInTheDocument();
    expect(screen.getByText("1 oz")).toBeInTheDocument();
    expect(screen.getByText("¾ oz")).toBeInTheDocument();
    expect(screen.getByText("½ oz fresh")).toBeInTheDocument();
  });

  it.each(["small-bowl", "medium-bowl", "large-bowl"])("ticks off the Yule Log's equipment as it's bought (%s)", (bowl) => {
    const tool = (id: string): StoreItem => ({ id, name: id, category: "tool", price: 10 });
    storeState.selectedRecipe = [{ id: "yule-log", name: "Yule Log" }];
    storeState.inventory = [tool(bowl), tool("whisk")];
    render(<RecipeTab />);
    const list = screen.getByRole("list", { name: "Equipment you need" });
    const rows = within(list).getAllByRole("listitem");
    expect(rows.map((row) => within(row).queryByTitle("Bought") !== null)).toEqual([false, true, true, false]);
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringContaining("Station"),
      expect.stringContaining("Bowl (any size)"),
      expect.stringContaining("Whisk"),
      expect.stringContaining("Baking Pan"),
    ]);
    expect(screen.queryByText(/Recipe complete/)).not.toBeInTheDocument();
  });

  it("ticks off the station once it's bought", () => {
    storeState.selectedRecipe = [{ id: "yule-log", name: "Yule Log" }];
    storeState.inventory = [{ id: "station", name: "Station", category: "tool", price: 50 }];
    render(<RecipeTab />);
    const rows = within(screen.getByRole("list", { name: "Equipment you need" })).getAllByRole("listitem");
    expect(rows.map((row) => within(row).queryByTitle("Bought") !== null)).toEqual([true, false, false, false]);
  });

  it("shows no equipment list for a recipe without one, or during Solar Flare", () => {
    const { unmount } = render(<RecipeTab />);
    expect(screen.queryByText("Equipment you need")).not.toBeInTheDocument();
    unmount();
    storeState.selectedRecipe = [{ id: "yule-log", name: "Yule Log" }];
    storeState.activeDebuffs = {
      "solar-flare": {
        item: { id: "solar-flare", name: "Solar Flare", category: "debuff", price: 130 },
        expiresAt: Date.now() + 60_000,
      },
    };
    render(<RecipeTab />);
    expect(screen.queryByText("Equipment you need")).not.toBeInTheDocument();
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

  it("shows the game mode name instead of the design names for a Design Game", () => {
    storeState.gameType = "design";
    storeState.selectedRecipe = [
      { id: "snowman", name: "Snowman" },
      { id: "star", name: "Star" },
    ];
    render(<RecipeTab />);

    expect(screen.getByText("Design Game")).toBeInTheDocument();
    expect(screen.queryByText("Snowman")).not.toBeInTheDocument();
    expect(screen.queryByText("Star")).not.toBeInTheDocument();
    expect(screen.queryByText("Snowman & Star")).not.toBeInTheDocument();
  });

  it("still shows the actual recipe name as the header outside a Design Game", () => {
    render(<RecipeTab />);

    expect(screen.getByRole("heading", { name: "Cosmopolitan" })).toBeInTheDocument();
  });

  it("shows a placeholder dish image with a caption for a single selected recipe", () => {
    render(<RecipeTab />);

    const image = screen.getByRole("img", { name: "Cosmopolitan" });
    expect(image).toHaveAttribute("src", "/recipe-images/placeholder.svg");
    expect(screen.getByText("Reference image")).toBeInTheDocument();
  });

  it("shows the generic game-type icon instead of a dish image in a Design Game (Designs tab owns the image reveal)", () => {
    storeState.gameType = "design";
    storeState.selectedRecipe = [
      { id: "snowman", name: "Snowman" },
      { id: "star", name: "Star" },
    ];
    render(<RecipeTab />);

    expect(screen.queryByRole("img", { name: "Snowman" })).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Star" })).not.toBeInTheDocument();
    expect(screen.getByTestId("PaletteIcon")).toBeInTheDocument();
  });

  it("does not show the Steps or icing unlock section outside a Design Game", () => {
    render(<RecipeTab />);

    expect(screen.queryByText("Steps")).not.toBeInTheDocument();
    expect(screen.queryByText(/Unlock icing/)).not.toBeInTheDocument();
  });

  it("shows the numbered Steps list and a locked icing panel for a Design Game", () => {
    storeState.gameType = "design";
    storeState.selectedRecipe = [{ id: "snowman", name: "Snowman" }];
    render(<RecipeTab />);

    expect(screen.getByText("Steps")).toBeInTheDocument();
    expect(screen.getByText(/Cream softened butter with sugar\./)).toBeInTheDocument();
    expect(
      screen.getByText("Unlock icing recipes to see Royal, Glaze, Buttercream."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Unlock icing (100 pts)" }),
    ).toBeInTheDocument();
  });

  it("disables the icing unlock button when the player can't afford it", () => {
    storeState.gameType = "design";
    storeState.selectedRecipe = [{ id: "snowman", name: "Snowman" }];
    storeState.points = 50;
    render(<RecipeTab />);

    expect(screen.getByRole("button", { name: "Unlock icing (100 pts)" })).toBeDisabled();
  });

  it("calls purchaseIcing when the unlock button is clicked", () => {
    storeState.gameType = "design";
    storeState.selectedRecipe = [{ id: "snowman", name: "Snowman" }];
    render(<RecipeTab />);

    fireEvent.click(screen.getByRole("button", { name: "Unlock icing (100 pts)" }));

    expect(purchaseIcingMock).toHaveBeenCalled();
  });

  it("shows unlocked icing types instead of the lock panel once unlocked", () => {
    storeState.gameType = "design";
    storeState.selectedRecipe = [{ id: "snowman", name: "Snowman" }];
    storeState.unlocks = { ingredients: [], designs: [], icing: true };
    render(<RecipeTab />);

    expect(screen.getByText("Icing recipes unlocked")).toBeInTheDocument();
    expect(screen.getByText("Royal")).toBeInTheDocument();
    expect(screen.getByText("Glaze")).toBeInTheDocument();
    expect(screen.getByText("Buttercream")).toBeInTheDocument();
    expect(screen.queryByText(/Unlock icing/)).not.toBeInTheDocument();
  });

  it("hides the recipe and shows a Solar Flare message while the debuff is active", () => {
    storeState.activeDebuffs = {
      "solar-flare": {
        item: { id: "solar-flare", name: "Solar Flare", category: "debuff", price: 130 },
        expiresAt: Date.now() + 60_000,
      },
    };
    render(<RecipeTab />);

    expect(screen.getByText("Solar Flare!")).toBeInTheDocument();
    expect(screen.queryByText("Cosmopolitan")).not.toBeInTheDocument();
    expect(screen.queryByText("Vodka")).not.toBeInTheDocument();
  });

  it("unlocks icing at the discounted price with Haggler", () => {
    storeState.gameType = "design";
    storeState.selectedRecipe = [{ id: "snowman", name: "Snowman" }];
    storeState.activeBuffs = { haggler: { item: { id: "haggler", name: "Haggler", category: "buff", price: 100 }, expiresAt: Date.now() + 5000 } };
    storeState.points = Math.round(ICING_PRICE * 0.75);
    render(<RecipeTab />);

    fireEvent.click(screen.getByRole("button", { name: /^Unlock icing/ }));
    expect(purchaseIcingMock).toHaveBeenCalled();
  });

  describe("steps", () => {
    const OVEN = /Heat the oven to 400°F/;

    it("shows a baking recipe's steps when it has them", () => {
      storeState.selectedRecipe = [{ id: "yule-log", name: "Yule Log" }];
      render(<RecipeTab />);
      expect(screen.getByText("0/10 collected")).toBeInTheDocument();
      expect(screen.getByText("Steps")).toBeInTheDocument();
      expect(screen.getByText(OVEN)).toBeInTheDocument();
      expect(screen.getByText("13")).toBeInTheDocument();
    });

    it("shows no steps section for a recipe without them", () => {
      storeState.selectedRecipe = [{ id: "layer-cake", name: "Layer Cake" }];
      render(<RecipeTab />);
      expect(screen.queryByText("Steps")).not.toBeInTheDocument();
    });

    it("keeps the Design Game's own steps", () => {
      storeState.gameType = "design";
      storeState.selectedRecipe = [{ id: "snowman", name: "Snowman" }];
      render(<RecipeTab />);
      expect(screen.getByText("Cream softened butter with sugar.")).toBeInTheDocument();
    });

    it("hides them during Solar Flare", () => {
      storeState.selectedRecipe = [{ id: "yule-log", name: "Yule Log" }];
      storeState.activeDebuffs = {
        "solar-flare": {
          item: { id: "solar-flare", name: "Solar Flare", category: "debuff", price: 130 },
          expiresAt: Date.now() + 60_000,
        },
      };
      render(<RecipeTab />);
      expect(screen.queryByText(OVEN)).not.toBeInTheDocument();
    });
  });

  it("crosses out a collected ingredient's name but not its amount", () => {
    storeState.unlocks = { ingredients: ["vodka"], designs: [], icing: false };
    render(<RecipeTab />);
    expect(screen.getByText("Vodka")).toHaveStyle({ textDecoration: "line-through" });
    expect(screen.getByText("1½ oz")).not.toHaveStyle({ textDecoration: "line-through" });
  });

  it("shows a photo only for ingredients that have one", () => {
    ITEM_IMAGES.vodka = "/item-images/test.jpg";
    const { container } = render(<RecipeTab />);
    delete ITEM_IMAGES.vodka;
    expect(container.querySelectorAll('img[src="/item-images/test.jpg"]')).toHaveLength(1);
    expect(screen.getByText("Triple Sec")).toBeInTheDocument();
  });

  it("names the progress bar", () => {
    render(<RecipeTab />);
    expect(screen.getByRole("progressbar", { name: "Ingredients collected" })).toBeInTheDocument();
  });
});
