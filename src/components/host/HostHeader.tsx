import AccessTimeIcon from "@mui/icons-material/AccessTime";
import CookieIcon from "@mui/icons-material/Cookie";
import PauseIcon from "@mui/icons-material/Pause";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import PowerSettingsNewIcon from "@mui/icons-material/PowerSettingsNew";
import {
  Avatar,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  Stack,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { useGameSessionStore } from "../../store/gameSessionStore";
import { formatClock } from "../../utils/formatClock";

const ONE_MINUTE = 60;

function TimerControls() {
  const timerState = useGameSessionStore((state) => state.timerState);
  const adjustTimer = useGameSessionStore((state) => state.adjustTimer);
  const pauseTimer = useGameSessionStore((state) => state.pauseTimer);
  const resumeTimer = useGameSessionStore((state) => state.resumeTimer);
  // During time's up the host extends from the dialog; these stay disabled.
  const timeUp = useGameSessionStore((state) => state.timeUp);
  const outOfTime = timerState.timeRemaining <= 0 || timeUp;

  return (
    <Stack
      direction="row"
      spacing={0.5}
      alignItems="center"
      sx={{ bgcolor: "action.hover", borderRadius: 2, px: 1, py: 0.5 }}
    >
      <Button size="small" onClick={() => adjustTimer(-ONE_MINUTE)} disabled={outOfTime}>
        −1 min
      </Button>
      <AccessTimeIcon fontSize="small" color="action" />
      <Typography
        variant="h6"
        component="span"
        fontWeight={700}
        aria-label="Time remaining"
        sx={{ fontFamily: "monospace", minWidth: "4.5ch", textAlign: "center" }}
      >
        {formatClock(timerState.timeRemaining)}
      </Typography>
      <Button size="small" onClick={() => adjustTimer(ONE_MINUTE)} disabled={timeUp}>
        +1 min
      </Button>
      {timerState.isRunning ? (
        <IconButton size="small" aria-label="Pause timer" onClick={pauseTimer} disabled={timeUp}>
          <PauseIcon fontSize="small" />
        </IconButton>
      ) : (
        <IconButton
          size="small"
          aria-label="Resume timer"
          onClick={resumeTimer}
          disabled={outOfTime}
        >
          <PlayArrowIcon fontSize="small" />
        </IconButton>
      )}
    </Stack>
  );
}

function EndGameControl() {
  const endGame = useGameSessionStore((state) => state.endGame);
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <>
      <Button
        variant="outlined"
        color="error"
        startIcon={<PowerSettingsNewIcon />}
        onClick={() => setConfirmOpen(true)}
      >
        End game
      </Button>
      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <DialogTitle>End the game for everyone?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            The clock stops and every player is taken to the results screen. This can't be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)}>Cancel</Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => {
              setConfirmOpen(false);
              endGame();
            }}
          >
            End game
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

export default function HostHeader() {
  const gameid = useGameSessionStore((state) => state.gameid);

  return (
    <Box
      component="header"
      sx={{
        display: "flex",
        flexWrap: "wrap",
        gap: 2,
        justifyContent: "space-between",
        alignItems: "center",
        px: { xs: 2, md: 3 },
        py: 2,
        borderBottom: 1,
        borderColor: "divider",
      }}
    >
      <Stack direction="row" spacing={1.5} alignItems="center">
        <Avatar variant="rounded" sx={{ bgcolor: "primary.main", width: 44, height: 44 }}>
          <CookieIcon />
        </Avatar>
        <Box sx={{ textAlign: "left" }}>
          <Typography variant="subtitle1" component="h1" fontWeight={700} lineHeight={1.2}>
            Culinary Chaos
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Host dashboard
          </Typography>
        </Box>
      </Stack>
      <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap>
        <TimerControls />
        <Box sx={{ border: 1, borderColor: "divider", borderRadius: 2, px: 1.5, py: 0.75 }}>
          <Typography variant="body2">
            Game code <strong>{gameid}</strong>
          </Typography>
        </Box>
        <EndGameControl />
      </Stack>
    </Box>
  );
}
