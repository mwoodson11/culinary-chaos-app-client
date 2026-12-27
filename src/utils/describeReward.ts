import { getBuffDebuffDefinition } from "../data/buffsDebuffs";
import type { ChallengeReward } from "../types/game";

// A challenge reward as players read it: points and buffs go to the winner,
// a debuff lands on everyone else, whether they joined or not.
export function describeReward(reward: ChallengeReward): string {
  if (reward.kind === "points") return `${reward.amount} pts`;
  const name = getBuffDebuffDefinition(reward.id)?.name ?? reward.id;
  return reward.kind === "buff" ? name : `${name} for everyone else`;
}
