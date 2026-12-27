import type { StoreItem, StoreItemConfig } from "../types/game";

export const MAX_STORE_PRICE = 9999;

export interface EffectiveStoreItem {
  item: StoreItem;
  enabled: boolean;
}

// Applies the host's per-room store config (enabled state, price override) on
// top of a catalog item. Ingredients, tools, and custom items are
// store-managed; buffs and debuffs always come back unchanged and enabled. Shared by the player Store
// and the host's Store tab so the two can't disagree.
export function getEffectiveStoreItem(
  item: StoreItem,
  config: Record<string, StoreItemConfig>,
): EffectiveStoreItem {
  if (item.category !== "ingredient" && item.category !== "tool" && item.category !== "custom") {
    return { item, enabled: true };
  }
  const itemConfig = config[item.id];
  return {
    item: { ...item, price: itemConfig?.price ?? item.price },
    enabled: itemConfig?.enabled !== false,
  };
}

export function isValidStorePrice(value: string): boolean {
  if (!/^\d+$/.test(value)) return false;
  const price = Number(value);
  return price >= 0 && price <= MAX_STORE_PRICE;
}
