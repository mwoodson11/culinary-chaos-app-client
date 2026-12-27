import { ButtonBase, Stack, Typography } from "@mui/material";
import { useGameSessionStore } from "../../store/gameSessionStore";
import type { ReflexRoundResult } from "../../types/game";

function resultText({ round, winner, ms }: ReflexRoundResult, username: string | null): string {
  if (winner === null) return `Nobody won round ${round}.`;
  const time = ms === null ? "" : ` in ${ms} ms`;
  return winner === username ? `You won round ${round}${time}!` : `${winner} won round ${round}${time}.`;
}

// Be first to press after GO!. The button works while waiting too: pressing
// early puts you out for the round. The server judges every press.
export default function ReflexGame() {
  const username = useGameSessionStore((state) => state.username);
  const challenge = useGameSessionStore((state) => state.challenge);
  const winsNeeded = useGameSessionStore((state) => state.challengeConfig?.winsNeeded ?? 3);
  const prompt = useGameSessionStore((state) => state.reflexPrompt);
  const early = useGameSessionStore((state) => state.reflexEarly);
  const result = useGameSessionStore((state) => state.reflexResult);
  const press = useGameSessionStore((state) => state.submitReflexPress);

  const roundOver = prompt !== null && result?.round === prompt.round;
  const canPress = prompt !== null && !early && !roundOver;
  const go = canPress && prompt.state === "go";

  let label = "Wait…";
  if (roundOver) label = result.winner === username ? "You won it!" : "Round over";
  else if (early) label = "Too early!";
  else if (go) label = "GO!";

  return (
    <Stack spacing={1.5} sx={{ textAlign: "center" }}>
      <Typography variant="body2" color="text.secondary">
        {prompt ? `Round ${prompt.round} · first to ${winsNeeded} wins` : "Get ready…"}
      </Typography>
      <ButtonBase
        onClick={press}
        disabled={!canPress}
        aria-label={go ? "Press now" : canPress ? "Wait for GO" : label}
        sx={{
          height: 180,
          borderRadius: 3,
          bgcolor: go ? "success.main" : "action.selected",
          color: go ? "success.contrastText" : "text.secondary",
        }}
      >
        <Typography variant="h3" component="span" fontWeight={800}>
          {label}
        </Typography>
      </ButtonBase>
      <Typography variant="body2" color={early && !roundOver ? "error.main" : "text.primary"} role="status">
        {early && !roundOver
          ? "You pressed too early. You're out for this round."
          : result
            ? resultText(result, username)
            : "Press as soon as you see GO!"}
      </Typography>
      <Typography variant="body2" color="text.secondary">
        Wins:{" "}
        {challenge?.participants
          .map((name) => `${name === username ? "You" : name} ${challenge.progress[name]?.score ?? 0}`)
          .join(" · ")}
      </Typography>
    </Stack>
  );
}
