// A shuffled Memory Match deck: each card value 0..pairs-1 appears twice.
export function buildDeck(pairs: number, random: () => number = Math.random): number[] {
  const deck = Array.from({ length: pairs }, (_, i) => [i, i]).flat();
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
