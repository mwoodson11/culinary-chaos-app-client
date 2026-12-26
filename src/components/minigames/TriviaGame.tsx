import { Button, Stack, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import { useGameSessionStore } from "../../store/gameSessionStore";
import type { ActiveMinigame } from "../../types/game";
import MinigameFrame from "./MinigameFrame";
import { useCountdown } from "./useCountdown";

const FEEDBACK_PAUSE_MS = 900;
const TIMED_OUT = -1;

// One question at a time; answers are checked on the server (it never sends
// the correct index until after you answer).
export default function TriviaGame({ play }: { play: ActiveMinigame }) {
  const config = useGameSessionStore((state) => state.minigameConfig);
  const feedback = useGameSessionStore((state) => state.triviaFeedback);
  const submitTriviaAnswer = useGameSessionStore((state) => state.submitTriviaAnswer);
  const questions = play.questions ?? [];
  const secondsPerQuestion = play.secondsPerQuestion ?? 10;

  const [index, setIndex] = useState(0);
  const [answered, setAnswered] = useState<number | null>(null);
  const question = questions[index];
  const shownFeedback = feedback?.questionIndex === index ? feedback : null;

  const answer = (answerIndex: number) => {
    if (answered !== null) return;
    setAnswered(answerIndex);
    submitTriviaAnswer(index, answerIndex);
  };

  const secondsLeft = useCountdown(secondsPerQuestion * 1000, () => answer(TIMED_OUT), index);

  // Show right/wrong briefly, then move on (the server finishes the play after
  // the last answer).
  useEffect(() => {
    if (!shownFeedback || index >= questions.length - 1) return;
    const timeout = setTimeout(() => {
      setIndex((i) => i + 1);
      setAnswered(null);
    }, FEEDBACK_PAUSE_MS);
    return () => clearTimeout(timeout);
  }, [shownFeedback, index, questions.length]);

  if (!question) return null;

  const optionColor = (optionIndex: number) => {
    if (!shownFeedback) return answered === optionIndex ? "secondary" : "primary";
    if (optionIndex === shownFeedback.correctIndex) return "success";
    return optionIndex === answered ? "error" : "primary";
  };

  return (
    <MinigameFrame
      title={config?.games.trivia.name ?? "Trivia"}
      status={`Question ${index + 1} of ${questions.length} · ${answered === null ? `${secondsLeft}s left` : "…"}`}
    >
      <Typography variant="subtitle1" fontWeight={700}>
        {question.prompt}
      </Typography>
      <Stack spacing={1}>
        {question.options.map((option, optionIndex) => (
          <Button
            key={option}
            variant={answered === optionIndex || shownFeedback?.correctIndex === optionIndex ? "contained" : "outlined"}
            color={optionColor(optionIndex)}
            disabled={answered !== null && !shownFeedback}
            onClick={() => answer(optionIndex)}
            sx={{ justifyContent: "flex-start", textTransform: "none" }}
          >
            {option}
          </Button>
        ))}
      </Stack>
      {shownFeedback && (
        <Typography variant="body2" color={shownFeedback.correct ? "success.main" : "error.main"}>
          {shownFeedback.correct ? "Correct!" : answered === TIMED_OUT ? "Time's up for this one." : "Not quite."}
        </Typography>
      )}
    </MinigameFrame>
  );
}
