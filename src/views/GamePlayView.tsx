import { Stack, Typography } from "@mui/material";
import { useGameSessionStore } from "../store/gameSessionStore";

// Minimal placeholder verifying the rules sequence -> gameplay handoff from
// feature 05. The full gameplay shell (timer, points, tabs) is feature 06.
export default function GamePlayView() {
  const selectedRecipe = useGameSessionStore((state) => state.selectedRecipe);

  return (
    <Stack spacing={2} sx={{ py: 6, px: 2, textAlign: "center" }}>
      <Typography variant="h5" component="h1" fontWeight={700} color="primary">
        Let's cook!
      </Typography>
      <Typography variant="body2" color="text.secondary">
        {selectedRecipe.map((option) => option.name).join(", ")}
      </Typography>
    </Stack>
  );
}
