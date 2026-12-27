import { Box, LinearProgress, Stack, TextField, Typography } from "@mui/material";
import type { ChangeEvent } from "react";
import { useNow } from "../../hooks/useNow";
import { useGameSessionStore } from "../../store/gameSessionStore";

const ALPHABET_LENGTH = 26;

// Type a→z one letter at a time. Every keystroke goes to the server, which
// only accepts the next letter in order (challenges spec).
export default function AlphabetGame() {
  const score = useGameSessionStore((state) => state.alphabetScore);
  const missed = useGameSessionStore((state) => state.alphabetMiss);
  const submitLetter = useGameSessionStore((state) => state.submitAlphabetLetter);
  const startedAt = useGameSessionStore((state) => state.challengeStartedAt);
  const now = useNow(100);
  const elapsedMs = startedAt === null ? 0 : Math.max(0, now - startedAt);
  const done = score >= ALPHABET_LENGTH;
  const nextLetter = String.fromCharCode(65 + score);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    for (const letter of event.target.value.replace(/[^a-z]/gi, "")) submitLetter(letter);
  };

  return (
    <Stack spacing={1.5} sx={{ bgcolor: "action.hover", borderRadius: 2, p: 2 }}>
      <Typography variant="body2" textAlign="center">
        Progress: {score} / {ALPHABET_LENGTH} letters
      </Typography>
      <LinearProgress variant="determinate" value={(score / ALPHABET_LENGTH) * 100} />
      {done ? (
        <Typography variant="h6" textAlign="center" color="success.main" fontWeight={700}>
          Done! Waiting for the others…
        </Typography>
      ) : (
        <>
          <Box textAlign="center">
            <Typography variant="body2" color="text.secondary">
              Type this letter
            </Typography>
            <Typography variant="h2" component="p" color="primary.main" fontWeight={700}>
              {nextLetter}
            </Typography>
            {missed && (
              <Typography variant="caption" color="error.main">
                Not quite — type {nextLetter}
              </Typography>
            )}
          </Box>
          <TextField
            value=""
            onChange={handleChange}
            placeholder="Start typing…"
            autoFocus
            autoComplete="off"
            slotProps={{ htmlInput: { "aria-label": "Type the next letter", autoCapitalize: "none" } }}
          />
        </>
      )}
      <Typography variant="body2" color="primary.main" textAlign="center" fontFamily="monospace">
        Time: {(elapsedMs / 1000).toFixed(2)}s
      </Typography>
    </Stack>
  );
}
