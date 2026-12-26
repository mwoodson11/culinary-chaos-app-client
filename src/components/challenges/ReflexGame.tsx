import { ButtonBase, Stack, Typography } from "@mui/material";
import { useGameSessionStore } from "../../store/gameSessionStore";
import type { ReflexResult } from "../../types/game";

function resultText(result: ReflexResult | undefined): string {
  if (!result) return "";
  if (result.early) return "Too early! That round counts as 1 second.";
  if (result.missed) return "Missed! That round counts as 1 second.";
  return `${result.ms} ms`;
}

// Wait for GO!, then press. The server times every press (challenges spec).
export default function ReflexGame() {
  const prompt = useGameSessionStore((state) => state.reflexPrompt);
  const results = useGameSessionStore((state) => state.reflexResults);
  const press = useGameSessionStore((state) => state.submitReflexPress);
  const go = prompt?.state === "go";
  const pressedThisRound = results.some((result) => result.round === prompt?.round);
  const last = results.at(-1);

  return (
    <Stack spacing={1.5} sx={{ textAlign: "center" }}>
      <Typography variant="body2" color="text.secondary">
        {prompt ? `Round ${prompt.round} of ${prompt.rounds}` : "Get ready…"}
      </Typography>
      <ButtonBase
        onClick={press}
        disabled={!prompt || pressedThisRound}
        aria-label={go ? "Press now" : "Wait for GO"}
        sx={{
          height: 180,
          borderRadius: 3,
          bgcolor: go && !pressedThisRound ? "success.main" : "action.selected",
          color: go && !pressedThisRound ? "success.contrastText" : "text.secondary",
        }}
      >
        <Typography variant="h3" component="span" fontWeight={800}>
          {pressedThisRound ? "✓" : go ? "GO!" : "Wait…"}
        </Typography>
      </ButtonBase>
      <Typography variant="body2" color={last?.early || last?.missed ? "error.main" : "text.primary"}>
        {resultText(last)}
      </Typography>
    </Stack>
  );
}
