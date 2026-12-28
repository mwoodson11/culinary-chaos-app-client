import { describe, expect, it } from "vitest";
import { ITEM_IMAGES } from "./itemImages";
import { RECIPE_INGREDIENTS } from "./recipeIngredients";
import { RECIPE_OPTIONS } from "./recipes";
import { RECIPE_STEPS } from "./recipeSteps";
import { getToolsForGameType } from "./storeItems";

const PUBLIC_FILES = Object.keys(import.meta.glob("/public/**/*.{svg,png,jpg,webp}"));

describe("recipe data", () => {
  it("lists the Yule Log's 10 ingredients", () => {
    expect(RECIPE_INGREDIENTS["yule-log"].map((ingredient) => ingredient.name)).toEqual([
      "Flour",
      "Cocoa Powder",
      "Baking Powder",
      "Salt",
      "Eggs",
      "Sugar",
      "Butter",
      "Heavy Cream",
      "Powdered Sugar",
      "Dark Chocolate",
    ]);
  });

  it("uses every Yule Log ingredient in its steps, and none it doesn't list", () => {
    const steps = RECIPE_STEPS["yule-log"]!.join(" ").toLowerCase();
    for (const word of ["flour", "cocoa", "baking powder", "salt", "egg", "sugar", "butter", "cream", "powdered sugar", "chocolate"]) {
      expect(steps).toContain(word);
    }
    for (const word of ["cake flour", "vanilla", "vegetable oil", "the oil", "towel"]) expect(steps).not.toContain(word);
  });

  it("gives the Yule Log's temperature, pan size, and times", () => {
    const steps = RECIPE_STEPS["yule-log"]!.join(" ");
    for (const detail of ["400°F (200°C)", "10×15-inch", "5–10 minutes by hand", "3–5 minutes by hand", "about 10 minutes", "15–20 minutes", "Chill for 5 minutes", "chill for 10 minutes"]) {
      expect(steps).toContain(detail);
    }
  });

  it("has a photo for every Yule Log ingredient", () => {
    for (const { id } of RECIPE_INGREDIENTS["yule-log"]) expect(ITEM_IMAGES[id]).toBeDefined();
  });

  it("never lists an ingredient twice in one recipe", () => {
    for (const ingredients of Object.values(RECIPE_INGREDIENTS)) {
      const ids = ingredients.map((ingredient) => ingredient.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("offers the extra tools in the Baking Game only", () => {
    const list = (gameType: "baking" | "design") =>
      getToolsForGameType(gameType).map((tool) => [tool.id, tool.price]);
    // Matches the server's TOOL_CATALOG.
    const shared = [
      ["small-bowl", 10],
      ["medium-bowl", 20],
      ["large-bowl", 35],
      ["whisk", 15],
      ["rolling-pin", 15],
      ["oven-mitts", 10],
    ];
    expect(list("design")).toEqual(shared);
    expect(list("baking")).toEqual([
      ...shared,
      ["station", 50],
      ["baking-pan", 20],
      ["parchment-paper", 5],
      ["sieve", 10],
      ["kitchen-towel", 5],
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
