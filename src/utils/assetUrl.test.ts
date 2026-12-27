import { afterEach, describe, expect, it, vi } from "vitest";
import { getItemImage } from "../data/itemImages";
import { getRecipeImage } from "../data/recipes";
import { assetUrl } from "./assetUrl";

describe("assetUrl", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("leaves paths alone at the top of a site", () => {
    expect(assetUrl("/item-images/eggs.jpg")).toBe("/item-images/eggs.jpg");
  });

  it("adds the site's path to every kind of image", () => {
    vi.stubEnv("BASE_URL", "/some-repo/");
    expect(assetUrl("/challenge-images/dessert.svg")).toBe("/some-repo/challenge-images/dessert.svg");
    expect(getItemImage("eggs")).toBe("/some-repo/item-images/eggs.jpg");
    expect(getItemImage("stand-mixer")).toBeUndefined();
    expect(getRecipeImage("baking", "yule-log")).toBe("/some-repo/recipe-images/yule-log.jpg");
    expect(getRecipeImage("baking", "unknown")).toBe("/some-repo/recipe-images/placeholder.svg");
  });
});
