import type { StoreItem, StoreItemConfig } from "../types/game";

export const MAX_STORE_PRICE = 9999;

export interface EffectiveStoreItem {
  item: StoreItem;
  enabled: boolean;
}

// Applies the host's per-room store config (enabled state, price override) on
// top of a catalog item. Buffs and debuffs can be
// turned off but always keep their catalog price. Shared by the player Store
// and the host's Store tab so the two can't disagree.
export function getEffectiveStoreItem(
  item: StoreItem,
  config: Record<string, StoreItemConfig>,
): EffectiveStoreItem {
  const itemConfig = config[item.id];
  const isEffect = item.category === "buff" || item.category === "debuff";
  return {
    item: isEffect ? item : { ...item, price: itemConfig?.price ?? item.price },
    enabled: itemConfig?.enabled !== false,
  };
}

export function isValidStorePrice(value: string): boolean {
  if (!/^\d+$/.test(value)) return false;
  const price = Number(value);
  return price >= 0 && price <= MAX_STORE_PRICE;
}
