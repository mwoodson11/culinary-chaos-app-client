import { Button, Stack, TextField, Typography } from "@mui/material";
import { useState, type FormEvent } from "react";
import { useGameSessionStore } from "../../store/gameSessionStore";

interface GameProps {
  score: number;
}

// The server sends one problem at a time: the next right after a correct
// answer, or once the lock ends after a wrong one. Only the server knows the answers (challenges spec).
export default function QuickMathsGame({ score }: GameProps) {
  const problem = useGameSessionStore((state) => state.mathProblem);
  const feedback = useGameSessionStore((state) => state.mathFeedback);
  const locked = useGameSessionStore((state) => state.answerLocked);
  const submitAnswer = useGameSessionStore((state) => state.submitMathAnswer);
  const [answer, setAnswer] = useState("");

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!problem || answer.trim() === "") return;
    submitAnswer(Number(answer));
    setAnswer("");
  };

  const feedbackColor = locked ? "error.main" : feedback?.correct ? "success.main" : "text.secondary";

  return (
    <Stack
      component="form"
      onSubmit={handleSubmit}
      spacing={1.5}
      sx={{ bgcolor: "action.hover", borderRadius: 2, p: 2, textAlign: "center" }}
    >
      <Typography variant="h3" component="p" fontWeight={700}>
        {problem ? `${problem} = ?` : locked ? "Locked" : "…"}
      </Typography>
      <TextField
        value={answer}
        onChange={(event) => setAnswer(event.target.value.replace(/[^0-9]/g, ""))}
        autoFocus
        autoComplete="off"
        slotProps={{ htmlInput: { inputMode: "numeric", maxLength: 6, "aria-label": "Your answer" } }}
      />
      <Button type="submit" variant="contained" disabled={!problem}>
        Submit
      </Button>
      <Typography variant="body2" color={feedbackColor}>
        {locked ? "Wrong! Wait 2 seconds… · " : feedback?.correct ? "Correct! · " : ""}
        {score} correct
      </Typography>
    </Stack>
  );
}
