import HourglassBottomIcon from "@mui/icons-material/HourglassBottom";
import { Box, Stack, Typography, alpha } from "@mui/material";
import { useGameSessionStore } from "../store/gameSessionStore";

// Covers the play screen while the host decides to extend or end. It's an
// overlay (not a route), so the player's tab is untouched underneath and they
// come back exactly where they were when time is extended.
export default function TimeUpOverlay() {
  const timeUp = useGameSessionStore((state) => state.timeUp);
  if (!timeUp) return null;

  return (
    <Box
      role="alertdialog"
      aria-label="Time's up"
      sx={{
        position: "fixed",
        inset: 0,
        // Above the Freeze overlay: time's up pauses everything.
        zIndex: (theme) => theme.zIndex.modal + 2,
        bgcolor: (theme) => alpha(theme.palette.warning.light, 0.85),
        backdropFilter: "blur(3px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        px: 3,
      }}
    >
      <Stack spacing={1.5} alignItems="center" sx={{ textAlign: "center" }}>
        <HourglassBottomIcon sx={{ fontSize: 64, color: "warning.dark" }} />
        <Typography variant="h4" component="h2" fontWeight={800} color="warning.dark">
          Time's up!
        </Typography>
        <Typography variant="body1" color="warning.dark">
          Waiting for the host…
        </Typography>
      </Stack>
    </Box>
  );
}
