import HourglassBottomIcon from "@mui/icons-material/HourglassBottom";
import PowerSettingsNewIcon from "@mui/icons-material/PowerSettingsNew";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Stack,
} from "@mui/material";
import { useGameSessionStore } from "../../store/gameSessionStore";

const EXTENSION_MINUTES = [1, 3, 5];

// Shown to the host when the clock hits zero. Deliberately has no onClose:
// backdrop clicks and Escape do nothing, so the host must extend or end.
export default function TimeUpDialog() {
  const timeUp = useGameSessionStore((state) => state.timeUp);
  const addTime = useGameSessionStore((state) => state.addTime);
  const endGame = useGameSessionStore((state) => state.endGame);

  return (
    <Dialog open={timeUp} aria-labelledby="time-up-title" maxWidth="xs" fullWidth>
      <DialogTitle id="time-up-title" sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <HourglassBottomIcon color="warning" />
        Time's up!
      </DialogTitle>
      <DialogContent>
        <DialogContentText>
          Players are waiting. Give them more time, or end the game and show the stats.
        </DialogContentText>
        <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
          {EXTENSION_MINUTES.map((minutes) => (
            <Button
              key={minutes}
              variant="contained"
              fullWidth
              onClick={() => addTime(minutes * 60)}
            >
              +{minutes} min
            </Button>
          ))}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button
          color="error"
          variant="outlined"
          fullWidth
          startIcon={<PowerSettingsNewIcon />}
          onClick={endGame}
        >
          End game
        </Button>
      </DialogActions>
    </Dialog>
  );
}
