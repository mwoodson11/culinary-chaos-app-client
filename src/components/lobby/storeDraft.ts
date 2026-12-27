import type { CustomItemDefinition, StoreItem, StoreItemConfig } from "../../types/game";
import { isValidStorePrice } from "../../utils/effectiveStoreItem";

// The lobby's Store items section while it's being edited (custom-items spec).

export const MAX_CUSTOM_ITEMS = 10;
export const MAX_CUSTOM_NAME = 40;
export const MAX_CUSTOM_DESCRIPTION = 100;
// Also the most a limit per player can be.
const MAX_CUSTOM_STOCK = 99;

// Per built-in item: on/off and the price as typed (strings so the field can
// hold an in-progress value).
export interface ItemDraft {
  enabled: boolean;
  price: string;
}

export interface CustomItemDraft {
  key: number;
  id: string;
  name: string;
  description: string;
  price: string;
  stock: string;
  limit: string;
  enabled: boolean;
}

export interface StoreDraft {
  items: Record<string, ItemDraft>;
  custom: CustomItemDraft[];
}

let nextKey = 1;

function newCustomId(): string {
  return `custom-${Date.now().toString(36)}-${nextKey}`;
}

export function newCustomItem(): CustomItemDraft {
  const key = nextKey++;
  return { key, id: newCustomId(), name: "", description: "", price: "50", stock: "1", limit: "1", enabled: true };
}

export function itemDraftFor(item: StoreItem, draft: StoreDraft): ItemDraft {
  return draft.items[item.id] ?? { enabled: true, price: String(item.price) };
}

export function fromSettings(
  config: Record<string, StoreItemConfig> | undefined,
  customItems: CustomItemDefinition[] | undefined,
  builtIns: StoreItem[],
): StoreDraft {
  const items: Record<string, ItemDraft> = {};
  for (const item of builtIns) {
    const saved = config?.[item.id];
    if (saved) items[item.id] = { enabled: saved.enabled !== false, price: String(saved.price ?? item.price) };
  }
  const custom = (customItems ?? []).map((item) => ({
    key: nextKey++,
    id: item.id,
    name: item.name,
    description: item.description,
    price: String(item.price),
    stock: String(item.stock),
    limit: String(item.limit),
    enabled: config?.[item.id]?.enabled !== false,
  }));
  return { items, custom };
}

const isWhole = (value: string, min: number, max: number) =>
  /^\d+$/.test(value) && Number(value) >= min && Number(value) <= max;

export function isCustomNameValid(name: string): boolean {
  const trimmed = name.trim();
  return trimmed.length > 0 && trimmed.length <= MAX_CUSTOM_NAME;
}

export function isCustomStockValid(stock: string): boolean {
  return isWhole(stock, 1, MAX_CUSTOM_STOCK);
}

export function isCustomItemValid(item: CustomItemDraft): boolean {
  return (
    isCustomNameValid(item.name) &&
    item.description.trim().length <= MAX_CUSTOM_DESCRIPTION &&
    isValidStorePrice(item.price) &&
    isCustomStockValid(item.stock) &&
    isCustomStockValid(item.limit)
  );
}

export function isStoreDraftValid(draft: StoreDraft): boolean {
  return (
    Object.values(draft.items).every((item) => isValidStorePrice(item.price)) &&
    draft.custom.every(isCustomItemValid)
  );
}

// What gets saved: only the built-in items the host actually changed, plus
// each custom item's definition (and an "off" entry if it's switched off).
export function toSettings(
  draft: StoreDraft,
  builtIns: StoreItem[],
): { storeConfig: Record<string, StoreItemConfig>; customItems: CustomItemDefinition[] } {
  const storeConfig: Record<string, StoreItemConfig> = {};
  for (const item of builtIns) {
    const edited = draft.items[item.id];
    if (!edited) continue;
    const price = Number(edited.price);
    const entry: StoreItemConfig = {
      ...(!edited.enabled && { enabled: false }),
      ...(price !== item.price && { price }),
    };
    if (Object.keys(entry).length > 0) storeConfig[item.id] = entry;
  }
  const customItems = draft.custom.map((item) => {
    if (!item.enabled) storeConfig[item.id] = { enabled: false };
    return {
      id: item.id,
      name: item.name.trim(),
      description: item.description.trim(),
      price: Number(item.price),
      stock: Number(item.stock),
      limit: Number(item.limit),
    };
  });
  return { storeConfig, customItems };
}
