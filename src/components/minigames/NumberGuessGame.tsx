import { Button, List, ListItem, ListItemText, Stack, TextField } from "@mui/material";
import { useState, type FormEvent } from "react";
import { useGameSessionStore } from "../../store/gameSessionStore";
import type { ActiveMinigame } from "../../types/game";
import MinigameFrame from "./MinigameFrame";

const HINT_TEXT = { higher: "go higher", lower: "go lower", correct: "correct!" } as const;

// The secret lives on the server; each guess goes there and comes back as a
// higher/lower/correct hint.
export default function NumberGuessGame({ play }: { play: ActiveMinigame }) {
  const config = useGameSessionStore((state) => state.minigameConfig);
  const feedback = useGameSessionStore((state) => state.numberGuessFeedback);
  const submitGuess = useGameSessionStore((state) => state.submitGuess);
  const [value, setValue] = useState("");

  const min = play.min ?? 1;
  const max = play.max ?? 100;
  const guessesLeft = feedback.at(-1)?.guessesLeft ?? play.maxGuesses ?? 0;
  const parsed = Number(value);
  const valid = /^\d+$/.test(value) && parsed >= min && parsed <= max;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    submitGuess(parsed);
    setValue("");
  };

  return (
    <MinigameFrame
      title={config?.games.numberGuess.name ?? "Number Guess"}
      status={`Guess a number between ${min} and ${max} · ${guessesLeft} guesses left`}
    >
      <Stack component="form" direction="row" spacing={1} onSubmit={submit}>
        <TextField
          label="Your guess"
          value={value}
          onChange={(event) => setValue(event.target.value.trim())}
          inputProps={{ inputMode: "numeric" }}
          size="small"
          sx={{ flex: 1 }}
        />
        <Button type="submit" variant="contained" disabled={!valid}>
          Guess
        </Button>
      </Stack>
      <List dense aria-label="Your guesses">
        {[...feedback].reverse().map((entry, index) => (
          <ListItem key={`${entry.guess}-${index}`} disableGutters>
            <ListItemText primary={`${entry.guess} — ${HINT_TEXT[entry.hint]}`} />
          </ListItem>
        ))}
      </List>
    </MinigameFrame>
  );
}
