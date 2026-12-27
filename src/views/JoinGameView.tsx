import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import GroupsIcon from "@mui/icons-material/Groups";
import {
  Alert,
  Box,
  Button,
  Divider,
  FormControlLabel,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useGameSessionStore } from "../store/gameSessionStore";
import type { DisconnectedSeats } from "../types/game";

const HOST_SEAT = "host";

// A game in progress only accepts returning people: they pick the
// disconnected seat (player or Host) that's theirs (session-restore spec).
function SeatTakeover({ seats, onClaim }: { seats: DisconnectedSeats; onClaim: (seat: string) => void }) {
  const [selected, setSelected] = useState<string | null>(null);
  const hasOpenSeats = seats.players.length > 0 || seats.hostAvailable;

  if (!hasOpenSeats) {
    return <Alert severity="info">This game is in progress — no open seats.</Alert>;
  }

  return (
    <Stack spacing={2}>
      <Typography variant="body1" fontWeight={700}>
        This game is in progress. Which seat is yours?
      </Typography>
      <RadioGroup
        aria-label="Disconnected seats"
        value={selected ?? ""}
        onChange={(event) => setSelected(event.target.value)}
      >
        {seats.players.map((player) => (
          <FormControlLabel
            key={player.username}
            value={player.username}
            control={<Radio />}
            label={`${player.username} — ${player.points.toLocaleString()} pts`}
          />
        ))}
        {seats.hostAvailable && (
          <FormControlLabel value={HOST_SEAT} control={<Radio />} label="Host" />
        )}
      </RadioGroup>
      <Button
        variant="contained"
        size="large"
        fullWidth
        disabled={selected === null}
        onClick={() => selected && onClaim(selected)}
      >
        Take over
      </Button>
    </Stack>
  );
}

// Matches the server's limit (player-names spec).
const MAX_NAME_LENGTH = 20;

export default function JoinGameView() {
  const navigate = useNavigate();
  const gameid = useGameSessionStore((state) => state.gameid);
  const gameStarted = useGameSessionStore((state) => state.gameStarted);
  const usernameTaken = useGameSessionStore((state) => state.usernameTaken);
  const seatList = useGameSessionStore((state) => state.seatList);
  const joinError = useGameSessionStore((state) => state.joinError);
  const joinGame = useGameSessionStore((state) => state.joinGame);
  const clearUsernameTaken = useGameSessionStore((state) => state.clearUsernameTaken);
  const requestDisconnectedSeats = useGameSessionStore((state) => state.requestDisconnectedSeats);
  const claimSeat = useGameSessionStore((state) => state.claimSeat);
  const clearJoinState = useGameSessionStore((state) => state.clearJoinState);

  const [username, setUsername] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const codeComplete = /^\d{4}$/.test(roomCode);

  // Joining a lobby lands here with gameid set; a mid-game take-over is routed
  // by SessionRestore instead, so don't send it to the lobby.
  useEffect(() => {
    if (gameid && !gameStarted) navigate("/lobby");
  }, [gameid, gameStarted, navigate]);

  // Ask whether this game is in progress (and who's disconnected) as soon as
  // a full code is entered.
  useEffect(() => {
    clearJoinState();
    if (codeComplete) requestDisconnectedSeats(roomCode);
  }, [roomCode, codeComplete, clearJoinState, requestDisconnectedSeats]);

  const listForCode = seatList?.gameid === roomCode ? seatList : null;
  const inProgress = listForCode?.started === true;
  const canJoin = username.trim().length > 0 && codeComplete;

  return (
    <Stack alignItems="center" spacing={3} sx={{ py: 6, px: 2 }}>
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/")} sx={{ alignSelf: "flex-start" }}>
        Back
      </Button>

      <GroupsIcon color="primary" sx={{ fontSize: 40 }} />
      <Typography variant="h5" component="h1" fontWeight={700} color="primary">
        Join a game
      </Typography>
      <Typography variant="body2" color="text.secondary" textAlign="center">
        Enter the game code shown on the host's screen.
      </Typography>

      <Box sx={{ width: "100%", maxWidth: 360 }}>
        {usernameTaken && (
          <Alert severity="error" onClose={clearUsernameTaken} sx={{ mb: 2 }}>
            That username is already taken in this game.
          </Alert>
        )}
        {joinError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {joinError}
          </Alert>
        )}

        <TextField
          label="Game code"
          fullWidth
          value={roomCode}
          onChange={(event) => setRoomCode(event.target.value.replace(/\D/g, "").slice(0, 4))}
          inputProps={{ inputMode: "numeric", maxLength: 4 }}
          sx={{ mb: 2 }}
        />

        {inProgress && listForCode ? (
          <SeatTakeover seats={listForCode} onClaim={(seat) => claimSeat(roomCode, seat)} />
        ) : (
          <>
            <TextField
              label="Your name"
              fullWidth
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              inputProps={{ maxLength: MAX_NAME_LENGTH }}
              sx={{ mb: 2 }}
            />
            <Button
              variant="contained"
              fullWidth
              size="large"
              disabled={!canJoin}
              onClick={() => joinGame(username.trim(), roomCode)}
            >
              Join game
            </Button>
            {/* A host who closed their tab in the lobby can reclaim the room;
                players can still join by name above. */}
            {listForCode?.hostAvailable && (
              <>
                <Divider sx={{ my: 2 }}>or</Divider>
                <Button
                  variant="outlined"
                  fullWidth
                  size="large"
                  onClick={() => claimSeat(roomCode, HOST_SEAT)}
                >
                  Take over as Host
                </Button>
              </>
            )}
          </>
        )}
      </Box>
    </Stack>
  );
}
