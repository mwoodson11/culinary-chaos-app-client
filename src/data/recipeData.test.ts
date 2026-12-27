import { describe, expect, it } from "vitest";
import { ITEM_IMAGES } from "./itemImages";
import { RECIPE_INGREDIENTS } from "./recipeIngredients";
import { RECIPE_OPTIONS } from "./recipes";
import { RECIPE_STEPS } from "./recipeSteps";
import { getDefaultStock, getToolsForGameType } from "./storeItems";

const PUBLIC_FILES = Object.keys(import.meta.glob("/public/**/*.{svg,png,jpg,webp}"));

describe("recipe data", () => {
  it("lists the Yule Log's 11 ingredients", () => {
    expect(RECIPE_INGREDIENTS["yule-log"].map((ingredient) => ingredient.name)).toEqual([
      "Cake Flour",
      "Cocoa Powder",
      "Baking Powder",
      "Salt",
      "Eggs",
      "Sugar",
      "Vegetable Oil",
      "Vanilla Extract",
      "Heavy Cream",
      "Powdered Sugar",
      "Semi-Sweet Chocolate",
    ]);
  });

  it("uses every Yule Log ingredient in its steps", () => {
    const steps = RECIPE_STEPS["yule-log"]!.join(" ").toLowerCase();
    for (const word of ["cake flour", "cocoa", "baking powder", "salt", "egg", "sugar", "oil", "vanilla", "cream", "powdered sugar", "chocolate"]) {
      expect(steps).toContain(word);
    }
  });

  it("never lists an ingredient twice in one recipe", () => {
    for (const ingredients of Object.values(RECIPE_INGREDIENTS)) {
      const ids = ingredients.map((ingredient) => ingredient.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("offers the extra tools in the Baking Game only", () => {
    const baking = getToolsForGameType("baking");
    expect(baking).toHaveLength(9);
    expect(getToolsForGameType("design")).toHaveLength(5);
    // Matches the server's TOOL_CATALOG.
    expect(baking.slice(5).map((tool) => [tool.id, tool.price, getDefaultStock(tool)])).toEqual([
      ["baking-pan", 15, 10],
      ["parchment-paper", 5, 10],
      ["sieve", 10, 10],
      ["kitchen-towel", 5, 10],
    ]);
  });

  it("only points at image files that exist", () => {
    const images = [
      ...Object.values(ITEM_IMAGES),
      ...Object.values(RECIPE_OPTIONS).flat().map((recipe) => recipe.image),
    ];
    for (const image of images) expect(PUBLIC_FILES).toContain(`/public${image}`);
  });
});
