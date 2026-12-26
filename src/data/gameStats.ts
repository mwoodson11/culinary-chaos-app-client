import AcUnitIcon from "@mui/icons-material/AcUnit";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import BoltIcon from "@mui/icons-material/Bolt";
import PaidOutlinedIcon from "@mui/icons-material/PaidOutlined";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import SportsEsportsIcon from "@mui/icons-material/SportsEsports";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import type { ComponentType } from "react";
import type { PlayerStats } from "../types/game";

export type StatTone = "neutral" | "buff" | "debuff";

export interface StatDefinition {
  key: keyof PlayerStats;
  label: string;
  highlightLabel: string;
  tone: StatTone;
  icon: ComponentType<{ fontSize?: "small" | "medium" | "large" }>;
}

// One entry per stat the server tracks (game-stats spec), in the order the
// results screenshots show them. Features 11/12 add challenge/minigame stats
// here alongside the server's PlayerStats field.
export const STAT_DEFINITIONS: StatDefinition[] = [
  {
    key: "pointsEarned",
    label: "Points earned",
    highlightLabel: "Most points earned",
    tone: "neutral",
    icon: TrendingUpIcon,
  },
  {
    key: "buffsUsed",
    label: "Buffs used",
    highlightLabel: "Most buffs used",
    tone: "buff",
    icon: AutoAwesomeIcon,
  },
  {
    key: "debuffsApplied",
    label: "Debuffs applied",
    highlightLabel: "Most debuffs applied",
    tone: "debuff",
    icon: BoltIcon,
  },
  {
    key: "debuffsAffectedBy",
    label: "Debuffs affected by",
    highlightLabel: "Most debuffed",
    tone: "debuff",
    icon: AcUnitIcon,
  },
  {
    key: "pointsStolen",
    label: "Points stolen",
    highlightLabel: "Most points stolen",
    tone: "neutral",
    icon: PaidOutlinedIcon,
  },
  {
    key: "debuffsDeflected",
    label: "Debuffs deflected",
    highlightLabel: "Most debuffs deflected",
    tone: "buff",
    icon: ShieldOutlinedIcon,
  },
  {
    key: "minigamesPlayed",
    label: "Minigames played",
    highlightLabel: "Most minigames played",
    tone: "neutral",
    icon: SportsEsportsIcon,
  },
  {
    key: "challengesWon",
    label: "Challenges won",
    highlightLabel: "Most challenges won",
    tone: "buff",
    icon: EmojiEventsIcon,
  },
];
