import { useGameSessionStore } from "../store/gameSessionStore";
import { hagglerPrice } from "../utils/hagglerPrice";
import { useNow } from "./useNow";

// This player's price for something, going back to full when Haggler runs out.
export function useHagglerPrice(): (price: number) => number {
  const haggler = useGameSessionStore((state) => state.activeBuffs.haggler);
  const now = useNow();
  return (price) => hagglerPrice(price, haggler, now);
}
