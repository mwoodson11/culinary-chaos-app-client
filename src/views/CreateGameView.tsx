import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CookieIcon from "@mui/icons-material/Cookie";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Typography,
} from "@mui/material";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useGameSessionStore } from "../store/gameSessionStore";
import { GAME_TYPE_OPTIONS, type GameType } from "../types/game";

export default function CreateGameView() {
  const navigate = useNavigate();
  const gameid = useGameSessionStore((state) => state.gameid);
  const createGame = useGameSessionStore((state) => state.createGame);

  const [gameType, setGameType] = useState<GameType | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (gameid) navigate("/lobby");
  }, [gameid, navigate]);

  const selectedOption = GAME_TYPE_OPTIONS.find(
    (option) => option.value === gameType,
  );

  const handleConfirm = () => {
    if (!gameType) return;
    createGame(gameType);
    setConfirmOpen(false);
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

      <CookieIcon color="primary" sx={{ fontSize: 40 }} />
      <Typography variant="h5" component="h1" fontWeight={700} color="primary">
        Choose a game
      </Typography>
      <Typography variant="body2" color="text.secondary" textAlign="center">
        This device will serve as the host and display game content.
      </Typography>

      <Box sx={{ width: "100%", maxWidth: 480 }}>
        <List component="div" sx={{ width: "100%" }}>
          {GAME_TYPE_OPTIONS.map((option) => {
            const selected = option.value === gameType;
            return (
              <ListItemButton
                key={option.value}
                selected={selected}
                onClick={() => setGameType(option.value)}
                sx={{ border: 1, borderColor: "divider", borderRadius: 2, mb: 1 }}
              >
                <ListItemText
                  primary={option.name}
                  secondary={option.description}
                />
                <ListItemIcon sx={{ minWidth: 0 }}>
                  {selected ? (
                    <CheckCircleIcon color="primary" />
                  ) : (
                    <RadioButtonUncheckedIcon color="disabled" />
                  )}
                </ListItemIcon>
              </ListItemButton>
            );
          })}
        </List>

        <Button
          variant="contained"
          fullWidth
          size="large"
          disabled={gameType === null}
          onClick={() => setConfirmOpen(true)}
          sx={{ mt: 1 }}
        >
          Continue
        </Button>
      </Box>

      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <DialogTitle>Game disclaimer</DialogTitle>
        <DialogContent>
          <DialogContentText>
            By proceeding with <strong>{selectedOption?.name}</strong>, you
            acknowledge that:
          </DialogContentText>
          <List dense>
            {[
              "You will be the host of this game session",
              "Your device will be used to display game content",
              "Other players will need to connect using the game code",
              "You are responsible for managing the game session",
            ].map((item) => (
              <Typography key={item} component="li" variant="body2" sx={{ py: 0.5 }}>
                ✓ {item}
              </Typography>
            ))}
          </List>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleConfirm}>
            I understand, start game
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
