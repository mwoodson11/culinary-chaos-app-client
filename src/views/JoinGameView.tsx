import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import GroupsIcon from "@mui/icons-material/Groups";
import {
  Alert,
  Box,
  Button,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useGameSessionStore } from "../store/gameSessionStore";

export default function JoinGameView() {
  const navigate = useNavigate();
  const gameid = useGameSessionStore((state) => state.gameid);
  const usernameTaken = useGameSessionStore((state) => state.usernameTaken);
  const joinGame = useGameSessionStore((state) => state.joinGame);
  const clearUsernameTaken = useGameSessionStore(
    (state) => state.clearUsernameTaken,
  );

  const [username, setUsername] = useState("");
  const [roomCode, setRoomCode] = useState("");

  useEffect(() => {
    if (gameid) navigate("/lobby");
  }, [gameid, navigate]);

  const canJoin = username.trim().length > 0 && /^\d{4}$/.test(roomCode);

  const handleJoin = () => {
    joinGame(username.trim(), roomCode);
  };

  return (
    <Stack alignItems="center" spacing={3} sx={{ py: 6, px: 2 }}>
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate("/")}
        sx={{ alignSelf: "flex-start" }}
      >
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

        <TextField
          label="Game code"
          fullWidth
          value={roomCode}
          onChange={(event) =>
            setRoomCode(event.target.value.replace(/\D/g, "").slice(0, 4))
          }
          inputProps={{ inputMode: "numeric", maxLength: 4 }}
          sx={{ mb: 2 }}
        />
        <TextField
          label="Your name"
          fullWidth
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          sx={{ mb: 2 }}
        />

        <Button
          variant="contained"
          fullWidth
          size="large"
          disabled={!canJoin}
          onClick={handleJoin}
        >
          Join game
        </Button>
      </Box>
    </Stack>
  );
}
