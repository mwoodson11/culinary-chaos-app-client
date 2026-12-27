import { assetUrl } from "../utils/assetUrl";

// Photos for ingredients and tools, by item id, under client/public/. An item
// without one shows its generic icon. Sources are in client/IMAGE_CREDITS.md.
export const ITEM_IMAGES: Partial<Record<string, string>> = {
  flour: "/item-images/cake-flour.jpg",
  "cocoa-powder": "/item-images/cocoa-powder.jpg",
  "baking-powder": "/item-images/baking-powder.jpg",
  salt: "/item-images/salt.jpg",
  eggs: "/item-images/eggs.jpg",
  sugar: "/item-images/sugar.jpg",
  "vegetable-oil": "/item-images/vegetable-oil.jpg",
  "vanilla-extract": "/item-images/vanilla-extract.jpg",
  butter: "/item-images/butter.jpg",
  "heavy-cream": "/item-images/heavy-cream.jpg",
  "powdered-sugar": "/item-images/powdered-sugar.jpg",
  "dark-chocolate": "/item-images/semisweet-chocolate.jpg",
  "small-bowl": "/item-images/mixing-bowl.jpg",
  "medium-bowl": "/item-images/mixing-bowl.jpg",
  "large-bowl": "/item-images/mixing-bowl.jpg",
  whisk: "/item-images/whisk.jpg",
  "rolling-pin": "/item-images/rolling-pin.jpg",
  "parchment-paper": "/item-images/parchment-paper.jpg",
  sieve: "/item-images/sieve.jpg",
  "oven-mitts": "/item-images/oven-mitts.jpg",
  "kitchen-towel": "/item-images/kitchen-towel.jpg",
};

export function getItemImage(itemId: string): string | undefined {
  const path = ITEM_IMAGES[itemId];
  return path && assetUrl(path);
}
