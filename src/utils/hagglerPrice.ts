import { HAGGLER_DISCOUNT } from "../data/buffsDebuffs";
import type { ActiveEffect } from "../types/game";

// What the server will charge: the same formula as its applyHagglerDiscount.
export function hagglerPrice(price: number, haggler: ActiveEffect | undefined, now: number): number {
  const active = haggler !== undefined && (haggler.expiresAt === null || haggler.expiresAt > now);
  return active ? Math.round(price * (1 - HAGGLER_DISCOUNT)) : price;
}
