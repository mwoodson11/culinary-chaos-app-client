import { Button, Stack, TextField, Typography } from "@mui/material";
import { useState, type FormEvent } from "react";
import { useGameSessionStore } from "../../store/gameSessionStore";

interface GameProps {
  score: number;
}

// The server sends one problem at a time and the next right after each
// answer. Only the server knows the answers (challenges spec).
export default function QuickMathsGame({ score }: GameProps) {
  const problem = useGameSessionStore((state) => state.mathProblem);
  const feedback = useGameSessionStore((state) => state.mathFeedback);
  const submitAnswer = useGameSessionStore((state) => state.submitMathAnswer);
  const [answer, setAnswer] = useState("");

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (answer.trim() === "") return;
    submitAnswer(Number(answer));
    setAnswer("");
  };

  const feedbackColor = feedback ? (feedback.correct ? "success.main" : "error.main") : "text.secondary";

  return (
    <Stack
      component="form"
      onSubmit={handleSubmit}
      spacing={1.5}
      sx={{ bgcolor: "action.hover", borderRadius: 2, p: 2, textAlign: "center" }}
    >
      <Typography variant="h3" component="p" fontWeight={700}>
        {problem ? `${problem} = ?` : "…"}
      </Typography>
      <TextField
        value={answer}
        onChange={(event) => setAnswer(event.target.value.replace(/[^0-9]/g, ""))}
        autoFocus
        autoComplete="off"
        slotProps={{ htmlInput: { inputMode: "numeric", "aria-label": "Your answer" } }}
      />
      <Button type="submit" variant="contained" disabled={!problem}>
        Submit
      </Button>
      <Typography variant="body2" color={feedbackColor}>
        {feedback ? (feedback.correct ? "Correct! · " : "Wrong, next one! · ") : ""}
        {score} correct
      </Typography>
    </Stack>
  );
}
