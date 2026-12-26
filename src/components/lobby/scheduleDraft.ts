import type {
  AutomatedChallengesSettings,
  AutomationMode,
  ChallengeFormOptions,
  ChallengeGame,
  ScheduledChallenge,
} from "../../types/game";
import { initialRewardDraft, isRewardDraftValid, toReward, type RewardDraft } from "../../utils/rewardDraft";

// The Automated challenges section while it's being edited (game-settings spec).

export interface ScheduleRowDraft {
  key: number;
  at: string;
  game: ChallengeGame;
  reward: RewardDraft;
}

export interface AutomationDraft {
  enabled: boolean;
  mode: AutomationMode;
  rows: ScheduleRowDraft[];
}

export const AUTOMATION_OFF: AutomationDraft = { enabled: false, mode: "time", rows: [] };

let nextKey = 1;

export function newRow(options: ChallengeFormOptions, at = ""): ScheduleRowDraft {
  return {
    key: nextKey++,
    at,
    game: options.games[0]?.id ?? "alphabet",
    reward: initialRewardDraft(options.defaultPointsReward),
  };
}

function toRewardDraft(row: ScheduledChallenge): RewardDraft {
  const base = initialRewardDraft(100);
  if (row.reward.kind === "points") return { ...base, kind: "points", points: String(row.reward.amount) };
  if (row.reward.kind === "buff") return { ...base, kind: "buff", buffId: row.reward.id };
  return { ...base, kind: "debuff", debuffId: row.reward.id };
}

export function fromSettings(settings: AutomatedChallengesSettings | undefined): AutomationDraft {
  if (!settings) return AUTOMATION_OFF;
  return {
    enabled: settings.enabled,
    mode: settings.mode,
    rows: settings.schedule.map((row) => ({
      key: nextKey++,
      at: String(row.at),
      game: row.game,
      reward: toRewardDraft(row),
    })),
  };
}

export function isThresholdValid(at: string): boolean {
  const value = Number(at);
  return at !== "" && Number.isInteger(value) && value >= 1;
}

export function isRowValid(row: ScheduleRowDraft, maxPoints: number): boolean {
  return isThresholdValid(row.at) && isRewardDraftValid(row.reward, maxPoints);
}

// Off, or on with at least one row and every row valid.
export function isAutomationValid(draft: AutomationDraft, maxPoints: number): boolean {
  if (!draft.enabled) return true;
  return draft.rows.length > 0 && draft.rows.every((row) => isRowValid(row, maxPoints));
}

// Saved form: rows sorted by threshold (the server sorts too).
export function toSettings(draft: AutomationDraft): AutomatedChallengesSettings {
  if (!draft.enabled) return { enabled: false, mode: draft.mode, schedule: [] };
  return {
    enabled: true,
    mode: draft.mode,
    schedule: draft.rows
      .map((row) => ({ at: Number(row.at), game: row.game, reward: toReward(row.reward) }))
      .sort((a, b) => a.at - b.at),
  };
}

// The lobby summary for players: "On, 3 scheduled" / "Off".
export function automationSummary(settings: AutomatedChallengesSettings | undefined): string {
  if (!settings?.enabled || settings.schedule.length === 0) return "Off";
  return `On, ${settings.schedule.length} scheduled`;
}
