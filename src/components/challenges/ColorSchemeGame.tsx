import { Button, Stack, Typography } from "@mui/material";
import { useGameSessionStore } from "../../store/gameSessionStore";
import { INK_COLORS, INK_PANEL } from "./inkColors";

interface GameProps {
  score: number;
}

const MATCH_CHOICES = [0, 1, 2];

function matchText(matches: number): string {
  return matches === 1 ? "1 match" : `${matches} matches`;
}

// Two color words, each printed in some color; the player says how many are
// printed in their own (challenges spec).
export default function ColorSchemeGame({ score }: GameProps) {
  const question = useGameSessionStore((state) => state.colorQuestion);
  const feedback = useGameSessionStore((state) => state.colorFeedback);
  const locked = useGameSessionStore((state) => state.answerLocked);
  const submitAnswer = useGameSessionStore((state) => state.submitColorAnswer);

  let feedbackText = "";
  if (locked) feedbackText = `${feedback ? `It was ${matchText(feedback.matches)}. ` : ""}Wait 2 seconds… · `;
  else if (feedback?.correct) feedbackText = "Correct! · ";

  return (
    <Stack spacing={1.5} sx={{ bgcolor: "action.hover", borderRadius: 2, p: 2, textAlign: "center" }}>
      <Typography variant="body2" color="text.secondary">
        How many words match their color?
      </Typography>
      <Stack data-testid="color-words" sx={{ minHeight: 136, justifyContent: "center", bgcolor: INK_PANEL, color: "common.white", borderRadius: 2 }}>
        {question ? (
          question.words.map(({ word, ink }) => (
            <Typography key={word} variant="h3" component="p" fontWeight={800} sx={{ color: INK_COLORS[ink] }}>
              {word.toUpperCase()}
            </Typography>
          ))
        ) : (
          <Typography variant="h3" component="p" fontWeight={800}>
            {locked ? "Locked" : "…"}
          </Typography>
        )}
      </Stack>
      <Stack direction="row" spacing={1} justifyContent="center" role="group" aria-label="Number of matches">
        {MATCH_CHOICES.map((matches) => (
          <Button
            key={matches}
            variant="outlined"
            size="large"
            disabled={!question}
            onClick={() => submitAnswer(matches)}
            sx={{ minWidth: 80, fontSize: 24 }}
          >
            {matches}
          </Button>
        ))}
      </Stack>
      <Typography
        variant="body2"
        color={locked ? "error.main" : feedback?.correct ? "success.main" : "text.secondary"}
      >
        {feedbackText}
        {score} correct
      </Typography>
    </Stack>
  );
}
