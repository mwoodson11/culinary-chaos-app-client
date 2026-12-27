import AcUnitIcon from "@mui/icons-material/AcUnit";
import AutoFixHighIcon from "@mui/icons-material/AutoFixHigh";
import BackHandIcon from "@mui/icons-material/BackHand";
import LinkIcon from "@mui/icons-material/Link";
import SoapIcon from "@mui/icons-material/Soap";
import SellIcon from "@mui/icons-material/Sell";
import ShieldIcon from "@mui/icons-material/Shield";
import StorefrontIcon from "@mui/icons-material/Storefront";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import VisibilityIcon from "@mui/icons-material/Visibility";
import WbSunnyIcon from "@mui/icons-material/WbSunny";
import type { ComponentType } from "react";
import type { StoreItem } from "../types/game";
import { formatClock } from "../utils/formatClock";

export interface BuffDebuffDefinition {
  id: string;
  name: string;
  description: string;
  price: number;
  category: "buff" | "debuff";
  durationLabel: string | null;
  icon: ComponentType<{ fontSize?: "small" | "medium" | "large" }>;
}

// Mirrors the server's EFFECTS_LOCK_SECONDS, for text only. During a game the
// server says when effects are off (timer payloads' effectsLocked).
export const EFFECTS_OFF_MINUTES = 5;
export const EFFECTS_OFF_TEXT = `Buffs and debuffs are off for the final ${EFFECTS_OFF_MINUTES} minutes.`;

// secondsLeft: the server's debuffsOpenIn (sabotage-limits spec).
export function debuffsOpenText(secondsLeft: number): string {
  return `Debuffs can't be used yet. They open in ${formatClock(secondsLeft)}.`;
}

export const BUFF_DEFINITIONS: BuffDebuffDefinition[] = [
  {
    id: "double-points",
    name: "Double Points",
    description: "Doubles all points you earn for 3 minutes. Stolen points aren't doubled.",
    price: 150,
    category: "buff",
    durationLabel: "3 min",
    icon: TrendingUpIcon,
  },
  {
    id: "immunity",
    name: "Immunity",
    description: "Blocks the next debuff used directly on you. Doesn't block reflected debuffs.",
    price: 100,
    category: "buff",
    durationLabel: null,
    icon: ShieldIcon,
  },
  {
    id: "debuff-cleanse",
    name: "Debuff Cleanse",
    description: "Removes your oldest active debuff.",
    price: 80,
    category: "buff",
    durationLabel: null,
    icon: AutoFixHighIcon,
  },
  {
    id: "debuff-reflect",
    name: "Debuff Reflect",
    description: "Sends the next debuff used on you back to its sender. Lasts 5 minutes.",
    price: 120,
    category: "buff",
    durationLabel: "5 min",
    icon: SwapHorizIcon,
  },
  {
    id: "haggler",
    name: "Haggler",
    description: "25% off everything except debuffs for 3 minutes.",
    price: 100,
    category: "buff",
    durationLabel: "3 min",
    icon: SellIcon,
  },
];

export const DEBUFF_DEFINITIONS: BuffDebuffDefinition[] = [
  {
    id: "freeze",
    name: "Freeze Player",
    description: "Target must keep their hands up for 1 minute.",
    price: 150,
    category: "debuff",
    durationLabel: "1 min",
    icon: AcUnitIcon,
  },
  {
    id: "steal-points",
    name: "Steal Points",
    description: "Steal 25–100 points at random. Always leaves the target at least 50.",
    price: 100,
    category: "debuff",
    durationLabel: null,
    icon: LinkIcon,
  },
  {
    id: "steal-item",
    name: "Steal Item",
    description: "Steal a random buff, debuff, or custom item. Never ingredients or tools.",
    price: 120,
    category: "debuff",
    durationLabel: null,
    icon: BackHandIcon,
  },
  {
    id: "store-closed",
    name: "Store Closed",
    description: "Target cannot access the store for 1 minute.",
    price: 70,
    category: "debuff",
    durationLabel: "1 min",
    icon: StorefrontIcon,
  },
  {
    id: "solar-flare",
    name: "Solar Flare",
    description: "Target cannot see the recipe for 3 minutes.",
    price: 130,
    category: "debuff",
    durationLabel: "3 min",
    icon: WbSunnyIcon,
  },
  {
    id: "viewing-eye",
    name: "Viewing Eye",
    description: "Shows you a snapshot of another player's points and items for 2 minutes.",
    price: 60,
    category: "debuff",
    durationLabel: "2 min",
    icon: VisibilityIcon,
  },
  {
    id: "dirty-hands",
    name: "Dirty Hands",
    description: "Target must stop and wash their hands with soap and water.",
    price: 150,
    category: "debuff",
    durationLabel: null,
    icon: SoapIcon,
  },
];

export const BUFF_DEBUFF_DEFINITIONS: BuffDebuffDefinition[] = [
  ...BUFF_DEFINITIONS,
  ...DEBUFF_DEFINITIONS,
];

export function getBuffDebuffDefinition(id: string): BuffDebuffDefinition | undefined {
  return BUFF_DEBUFF_DEFINITIONS.find((definition) => definition.id === id);
}

// Mirrors HAGGLER_DISCOUNT in the server's buffCatalog.ts.
export const HAGGLER_DISCOUNT = 0.25;

// Mirrors the server's HOST_GRANTABLE_BUFFS/DEBUFFS: no Debuff Cleanse (the
// host removes debuffs directly), and only debuffs that last.
const HOST_GRANTABLE_BUFF_IDS = ["double-points", "immunity", "debuff-reflect", "haggler"];
const HOST_GRANTABLE_DEBUFF_IDS = ["freeze", "dirty-hands", "store-closed", "solar-flare"];
// Mirrors the server's CHALLENGE_DEBUFFS.
const CHALLENGE_DEBUFF_IDS = ["freeze", "store-closed", "solar-flare"];

export const HOST_GRANTABLE_BUFFS = BUFF_DEFINITIONS.filter((definition) =>
  HOST_GRANTABLE_BUFF_IDS.includes(definition.id),
);
export const HOST_GRANTABLE_DEBUFFS = DEBUFF_DEFINITIONS.filter((definition) =>
  HOST_GRANTABLE_DEBUFF_IDS.includes(definition.id),
);
export const CHALLENGE_DEBUFFS = DEBUFF_DEFINITIONS.filter((definition) =>
  CHALLENGE_DEBUFF_IDS.includes(definition.id),
);

export function toStoreItem(definition: BuffDebuffDefinition): StoreItem {
  return {
    id: definition.id,
    name: definition.name,
    category: definition.category,
    price: definition.price,
  };
}
