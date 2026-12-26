import { Button, Stack, Typography } from "@mui/material";
import { useGameSessionStore } from "../../store/gameSessionStore";
import { INK_COLORS } from "./inkColors";

interface GameProps {
  score: number;
}

const capitalize = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

// A color word printed in a different ink; the player picks the ink
// (challenges spec).
export default function ColorSchemeGame({ score }: GameProps) {
  const question = useGameSessionStore((state) => state.colorQuestion);
  const feedback = useGameSessionStore((state) => state.colorFeedback);
  const submitColor = useGameSessionStore((state) => state.submitColorAnswer);
  const feedbackColor = feedback ? (feedback.correct ? "success.main" : "error.main") : "text.secondary";

  return (
    <Stack spacing={1.5} sx={{ bgcolor: "action.hover", borderRadius: 2, p: 2, textAlign: "center" }}>
      <Typography variant="body2" color="text.secondary">
        Pick the color of the ink
      </Typography>
      <Typography
        variant="h3"
        component="p"
        fontWeight={800}
        data-testid="color-word"
        sx={{ color: question ? INK_COLORS[question.ink] : "text.primary" }}
      >
        {question ? question.word.toUpperCase() : "…"}
      </Typography>
      <Stack direction="row" flexWrap="wrap" useFlexGap spacing={1} justifyContent="center">
        {question?.options.map((option) => (
          <Button key={option} variant="outlined" onClick={() => submitColor(option)} sx={{ minWidth: 96 }}>
            {capitalize(option)}
          </Button>
        ))}
      </Stack>
      <Typography variant="body2" color={feedbackColor}>
        {feedback ? (feedback.correct ? "Correct! · " : `It was ${feedback.correctColor} · `) : ""}
        {score} correct
      </Typography>
    </Stack>
  );
}
