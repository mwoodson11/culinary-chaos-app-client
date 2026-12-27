import { Typography } from "@mui/material";
import { useNow } from "../../hooks/useNow";
import type { Challenge } from "../../types/game";
import { formatClock } from "../../utils/formatClock";
import { secondsUntil } from "../../utils/formatDuration";

// "Starts in 0:25" for an automated challenge's join window. Display only:
// the server decides when it actually starts.
export default function AutoStartCountdown({ challenge }: { challenge: Challenge }) {
  const now = useNow(250);
  if (!challenge.automated || challenge.status !== "open" || !challenge.autoStartsAt) return null;
  const secondsLeft = secondsUntil(challenge.autoStartsAt, now);
  return (
    <Typography variant="body2" fontWeight={700} color="warning.dark" textAlign="center">
      Starts in {formatClock(secondsLeft)}
    </Typography>
  );
}
