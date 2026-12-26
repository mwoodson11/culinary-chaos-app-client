import type { EventLogCategory } from "../types/game";

const CATEGORY_COLORS: Record<string, string> = {
  purchase: "success.main",
  buff: "info.main",
  debuff: "error.main",
  host: "secondary.main",
  system: "text.secondary",
  challenge: "warning.main",
};

const NEUTRAL_COLOR = "grey.500";

// Unknown categories (added by a later feature) get a neutral marker rather
// than breaking the log.
export function eventCategoryColor(category: EventLogCategory): string {
  return CATEGORY_COLORS[category] ?? NEUTRAL_COLOR;
}
