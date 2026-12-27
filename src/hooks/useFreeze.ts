import { useGameSessionStore } from "../store/gameSessionStore";
import type { ActiveEffect } from "../types/game";
import { useNow } from "./useNow";

export interface Freeze {
  effect: ActiveEffect;
  now: number;
}

// This player's Freeze while it lasts, with the time it was checked against.
export function useFreeze(): Freeze | null {
  const effect = useGameSessionStore((state) => state.activeDebuffs.freeze);
  const now = useNow();
  if (!effect || (effect.expiresAt !== null && effect.expiresAt <= now)) return null;
  return { effect, now };
}
