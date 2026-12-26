import { Button, Stack, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { useGameSessionStore } from "../store/gameSessionStore";

// Placeholder until feature 14 builds the real results screen on this route.
export default function GameResultsView() {
  const navigate = useNavigate();
  const leaveGame = useGameSessionStore((state) => state.leaveGame);

  return (
    <Stack spacing={3} sx={{ py: 8, px: 2, alignItems: "center", textAlign: "center" }}>
      <Typography variant="h4" component="h1" fontWeight={700}>
        Game over
      </Typography>
      <Typography variant="body1" color="text.secondary">
        Final results are coming soon.
      </Typography>
      <Button
        variant="contained"
        onClick={() => {
          leaveGame();
          navigate("/");
        }}
      >
        Back to Home
      </Button>
    </Stack>
  );
}
