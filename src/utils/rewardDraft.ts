import { HOST_GRANTABLE_BUFFS, HOST_GRANTABLE_DEBUFFS } from "../data/buffsDebuffs";
import type { ChallengeReward } from "../types/game";

export type RewardKind = "points" | "buff" | "debuff";

// A reward being edited in a form: every kind's value is kept so switching
// the kind back and forth doesn't lose what was typed.
export interface RewardDraft {
  kind: RewardKind;
  points: string;
  buffId: string;
  debuffId: string;
}

export function initialRewardDraft(defaultPoints: number): RewardDraft {
  return {
    kind: "points",
    points: String(defaultPoints),
    buffId: HOST_GRANTABLE_BUFFS[0].id,
    debuffId: HOST_GRANTABLE_DEBUFFS[0].id,
  };
}

export function toReward(draft: RewardDraft): ChallengeReward {
  if (draft.kind === "points") return { kind: "points", amount: Number(draft.points) };
  if (draft.kind === "buff") return { kind: "buff", id: draft.buffId };
  return { kind: "debuff", id: draft.debuffId };
}

export function isRewardDraftValid(draft: RewardDraft, maxPoints: number): boolean {
  if (draft.kind !== "points") return true;
  const amount = Number(draft.points);
  return draft.points !== "" && Number.isInteger(amount) && amount >= 1 && amount <= maxPoints;
}
