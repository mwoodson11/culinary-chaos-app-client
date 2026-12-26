import { Button, Typography } from "@mui/material";
import { useRef, useState } from "react";
import { useGameSessionStore } from "../../store/gameSessionStore";
import type { MinigameConfig } from "../../types/game";
import MinigameFrame from "./MinigameFrame";
import { useCountdown } from "./useCountdown";

// Tap as many times as possible; the click count is reported when time runs
// out and the server caps/scores it.
export default function QuickClickGame({ config }: { config: MinigameConfig["games"]["quickClick"] }) {
  const completeMinigame = useGameSessionStore((state) => state.completeMinigame);
  const [clicks, setClicks] = useState(0);
  const clicksRef = useRef(0);
  const [over, setOver] = useState(false);

  const secondsLeft = useCountdown(config.durationMs, () => {
    setOver(true);
    completeMinigame({ clicks: clicksRef.current });
  });

  const tap = () => {
    if (over) return;
    clicksRef.current += 1;
    setClicks(clicksRef.current);
  };

  return (
    <MinigameFrame title={config.name} status={`${secondsLeft}s left · ${clicks} clicks`}>
      <Button
        variant="contained"
        size="large"
        onClick={tap}
        disabled={over}
        sx={{ py: 6, fontSize: "1.5rem", borderRadius: 4 }}
      >
        Tap!
      </Button>
      {over && (
        <Typography variant="body2" color="text.secondary" textAlign="center">
          Time! Scoring {clicks} clicks…
        </Typography>
      )}
    </MinigameFrame>
  );
}
