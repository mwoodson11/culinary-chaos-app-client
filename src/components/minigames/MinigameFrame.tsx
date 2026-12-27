import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { Box, Button, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";
import { useGameSessionStore } from "../../store/gameSessionStore";

// Shared header for an in-progress minigame: title, status line, and "Back to
// minigames" (which abandons the play — no points, and its cooldown stays).
export default function MinigameFrame({
  title,
  status,
  children,
}: {
  title: string;
  status?: ReactNode;
  children: ReactNode;
}) {
  const cancelMinigame = useGameSessionStore((state) => state.cancelMinigame);
  return (
    <Stack spacing={2} sx={{ textAlign: "left" }}>
      <Button startIcon={<ArrowBackIcon />} onClick={cancelMinigame} sx={{ alignSelf: "flex-start" }}>
        Back to minigames
      </Button>
      <Box>
        <Typography variant="h6" component="h2" fontWeight={700}>
          {title}
        </Typography>
        {status && (
          <Typography variant="body2" color="text.secondary">
            {status}
          </Typography>
        )}
      </Box>
      {children}
    </Stack>
  );
}
