import type { StatDefinition } from "../data/gameStats";
import type { PlayerResult } from "../types/game";

export interface Highlight {
  definition: StatDefinition;
  value: number;
  // Every player tied at the top value; empty when nobody did it (top is 0).
  usernames: string[];
}

// "Who had the most X?" per stat. Not a ranking — only the top value matters,
// and ties name everyone at it.
export function computeHighlights(
  players: PlayerResult[],
  definitions: StatDefinition[],
): Highlight[] {
  return definitions.map((definition) => {
    const value = Math.max(0, ...players.map((player) => player.stats[definition.key] ?? 0));
    const usernames =
      value === 0
        ? []
        : players
            .filter((player) => (player.stats[definition.key] ?? 0) === value)
            .map((player) => player.username);
    return { definition, value, usernames };
  });
}
