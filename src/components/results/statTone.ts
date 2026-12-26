import type { StatTone } from "../../data/gameStats";

// Palette key per stat tone, matching the results screenshots' tile colors.
export const TONE_COLOR: Record<StatTone, "warning" | "success" | "error"> = {
  neutral: "warning",
  buff: "success",
  debuff: "error",
};
