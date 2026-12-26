import BakeryDiningIcon from "@mui/icons-material/BakeryDining";
import CakeIcon from "@mui/icons-material/Cake";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CookieIcon from "@mui/icons-material/Cookie";
import EmojiFoodBeverageIcon from "@mui/icons-material/EmojiFoodBeverage";
import IcecreamIcon from "@mui/icons-material/Icecream";
import LocalPizzaIcon from "@mui/icons-material/LocalPizza";
import LunchDiningIcon from "@mui/icons-material/LunchDining";
import RamenDiningIcon from "@mui/icons-material/RamenDining";
import { Box, ButtonBase } from "@mui/material";
import { useEffect, useRef, useState, type ComponentType } from "react";
import { useGameSessionStore } from "../../store/gameSessionStore";
import type { MinigameConfig } from "../../types/game";
import { buildDeck } from "./buildDeck";
import MinigameFrame from "./MinigameFrame";
import { useCountdown } from "./useCountdown";

const FOOD_ICONS: { name: string; Icon: ComponentType }[] = [
  { name: "Cake", Icon: CakeIcon },
  { name: "Cookie", Icon: CookieIcon },
  { name: "Ice cream", Icon: IcecreamIcon },
  { name: "Pizza", Icon: LocalPizzaIcon },
  { name: "Croissant", Icon: BakeryDiningIcon },
  { name: "Burger", Icon: LunchDiningIcon },
  { name: "Ramen", Icon: RamenDiningIcon },
  { name: "Tea", Icon: EmojiFoodBeverageIcon },
];

const MISMATCH_FLIP_BACK_MS = 700;

export default function MemoryMatchGame({ config }: { config: MinigameConfig["games"]["memoryMatch"] }) {
  const completeMinigame = useGameSessionStore((state) => state.completeMinigame);
  const pairs = Math.min(config.pairs, FOOD_ICONS.length);
  const [deck] = useState(() => buildDeck(pairs));
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<Set<number>>(() => new Set());
  const [moves, setMoves] = useState(0);
  const reportedRef = useRef(false);

  const report = (solved: boolean) => {
    if (reportedRef.current) return;
    reportedRef.current = true;
    completeMinigame({ solved });
  };

  const secondsLeft = useCountdown(config.durationMs, () => report(false));

  useEffect(() => {
    if (matched.size !== pairs || reportedRef.current) return;
    reportedRef.current = true;
    completeMinigame({ solved: true });
  }, [matched, pairs, completeMinigame]);

  useEffect(() => {
    if (flipped.length !== 2) return;
    const [a, b] = flipped;
    if (deck[a] === deck[b]) {
      setMatched((current) => new Set(current).add(deck[a]));
      setFlipped([]);
      return;
    }
    const timeout = setTimeout(() => setFlipped([]), MISMATCH_FLIP_BACK_MS);
    return () => clearTimeout(timeout);
  }, [flipped, deck]);

  const flip = (index: number) => {
    if (reportedRef.current || flipped.length === 2 || flipped.includes(index) || matched.has(deck[index])) return;
    if (flipped.length === 1) setMoves((m) => m + 1);
    setFlipped((current) => [...current, index]);
  };

  return (
    <MinigameFrame title={config.name} status={`Moves: ${moves} · ${secondsLeft}s left`}>
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 1 }}>
        {deck.map((value, index) => {
          const isMatched = matched.has(value);
          const faceUp = isMatched || flipped.includes(index);
          const { name, Icon } = FOOD_ICONS[value];
          return (
            <ButtonBase
              key={index}
              aria-label={faceUp ? name : `Card ${index + 1}`}
              onClick={() => flip(index)}
              sx={{
                aspectRatio: "1",
                borderRadius: 2,
                border: 2,
                borderColor: isMatched ? "success.main" : "divider",
                bgcolor: faceUp ? "background.paper" : "primary.light",
                color: "primary.main",
                position: "relative",
              }}
            >
              {faceUp && <Icon />}
              {isMatched && (
                <CheckCircleIcon
                  fontSize="small"
                  color="success"
                  sx={{ position: "absolute", top: 2, right: 2 }}
                />
              )}
            </ButtonBase>
          );
        })}
      </Box>
    </MinigameFrame>
  );
}
