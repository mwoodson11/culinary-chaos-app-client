import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import EditIcon from "@mui/icons-material/Edit";
import LogoutIcon from "@mui/icons-material/Logout";
import {
  Avatar,
  Box,
  Button,
  ButtonBase,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  RECIPE_OPTIONS,
  RECIPE_SELECTION_DESCRIPTION,
  RECIPE_SELECTION_LIMIT,
} from "../data/recipes";
import { useGameSessionStore } from "../store/gameSessionStore";
import type { RecipeOption } from "../types/game";

export default function LobbyView() {
  const navigate = useNavigate();
  const gameid = useGameSessionStore((state) => state.gameid);
  const gameType = useGameSessionStore((state) => state.gameType);
  const username = useGameSessionStore((state) => state.username);
  const role = useGameSessionStore((state) => state.role);
  const players = useGameSessionStore((state) => state.players);
  const selectedRecipe = useGameSessionStore((state) => state.selectedRecipe);
  const recipeCount = useGameSessionStore((state) => state.recipeCount);
  const gameSettings = useGameSessionStore((state) => state.gameSettings);
  const updateRecipeSelection = useGameSessionStore(
    (state) => state.updateRecipeSelection,
  );
  const updateGameSettings = useGameSessionStore(
    (state) => state.updateGameSettings,
  );
  const leaveGame = useGameSessionStore((state) => state.leaveGame);
  const startGame = useGameSessionStore((state) => state.startGame);
  const gameStarted = useGameSessionStore((state) => state.gameStarted);

  useEffect(() => {
    if (gameStarted) navigate("/game/rules");
  }, [gameStarted, navigate]);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [draftGameTime, setDraftGameTime] = useState(
    String(gameSettings.gameTimeMinutes),
  );
  const [draftStartingPoints, setDraftStartingPoints] = useState(
    String(gameSettings.startingPoints),
  );

  const isHost = role === "host";
  const hasEnoughPlayers = players.length >= 2;
  const recipeOptions = gameType ? RECIPE_OPTIONS[gameType] : [];
  const selectionLimit = gameType ? RECIPE_SELECTION_LIMIT[gameType] : 1;
  const selectionDescription = gameType
    ? RECIPE_SELECTION_DESCRIPTION[gameType]
    : "";

  const toggleRecipe = (catalogOption: RecipeOption) => {
    // Strip to the wire shape — RECIPE_OPTIONS entries carry a client-only
    // `image` field that has no place in the server's RecipeSelection.
    const option: RecipeOption = { id: catalogOption.id, name: catalogOption.name };
    const isSelected = selectedRecipe.some((r) => r.id === option.id);

    if (selectionLimit === 1) {
      updateRecipeSelection(isSelected ? [] : [option]);
      return;
    }
    if (isSelected) {
      updateRecipeSelection(selectedRecipe.filter((r) => r.id !== option.id));
      return;
    }
    if (selectedRecipe.length >= selectionLimit) return;
    updateRecipeSelection([...selectedRecipe, option]);
  };

  const openSettings = () => {
    setDraftGameTime(String(gameSettings.gameTimeMinutes));
    setDraftStartingPoints(String(gameSettings.startingPoints));
    setSettingsOpen(true);
  };

  const draftGameTimeMinutes = Number(draftGameTime);
  const draftPoints = Number(draftStartingPoints);
  const settingsValid =
    Number.isFinite(draftGameTimeMinutes) &&
    draftGameTimeMinutes > 0 &&
    Number.isFinite(draftPoints) &&
    draftPoints >= 0;

  const saveSettings = () => {
    if (!settingsValid) return;
    updateGameSettings({
      gameTimeMinutes: draftGameTimeMinutes,
      startingPoints: draftPoints,
    });
    setSettingsOpen(false);
  };

  const handleLeave = () => {
    leaveGame();
    navigate("/");
  };

  return (
    <Stack
      spacing={3}
      sx={{ py: 6, px: 2, width: "100%", maxWidth: 480, mx: "auto" }}
    >
      <Typography variant="h5" component="h1" fontWeight={700} color="primary">
        Game lobby
      </Typography>

      <Box
        sx={{
          bgcolor: "action.hover",
          borderRadius: 2,
          px: 2,
          py: 1,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Typography variant="body2">
          Code <strong>{gameid}</strong>
        </Typography>
        {isHost ? (
          <Chip label="Hosting" color="primary" size="small" />
        ) : (
          <Typography variant="body2">
            You are <strong>{username}</strong>
          </Typography>
        )}
      </Box>

      <Box>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>
          Players
        </Typography>
        <List disablePadding>
          {players.map((player) => (
            <ListItem
              key={player}
              disableGutters
              sx={{ border: 1, borderColor: "divider", borderRadius: 2, mb: 1 }}
            >
              <ListItemAvatar>
                <Avatar>{player.charAt(0).toUpperCase()}</Avatar>
              </ListItemAvatar>
              <ListItemText
                primary={player === username ? `${player} (You)` : player}
              />
            </ListItem>
          ))}
        </List>
      </Box>

      <Box>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>
          Recipe
        </Typography>
        {isHost ? (
          <>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              {selectionDescription}
            </Typography>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))",
                gap: 1,
              }}
            >
              {recipeOptions.map((option) => {
                const selected = selectedRecipe.some((r) => r.id === option.id);
                return (
                  <ButtonBase
                    key={option.id}
                    onClick={() => toggleRecipe(option)}
                    sx={{
                      position: "relative",
                      flexDirection: "column",
                      gap: 0.5,
                      py: 2,
                      px: 1,
                      border: 2,
                      borderColor: selected ? "primary.main" : "divider",
                      borderRadius: 2,
                      bgcolor: selected ? "action.selected" : "transparent",
                    }}
                  >
                    {selected && (
                      <CheckCircleIcon
                        color="primary"
                        fontSize="small"
                        sx={{ position: "absolute", top: 4, right: 4 }}
                      />
                    )}
                    <Typography variant="body2" fontWeight={600} textAlign="center">
                      {option.name}
                    </Typography>
                  </ButtonBase>
                );
              })}
            </Box>
            {selectionLimit > 1 && (
              <Typography variant="caption" color="text.secondary">
                Selected {selectedRecipe.length} of {selectionLimit}.
              </Typography>
            )}
          </>
        ) : recipeCount > 0 ? (
          // Players never see which recipe — only that one was picked. The
          // names arrive with gameStart (recipe-reveal).
          <Typography variant="body2">
            {recipeCount === 1
              ? "The host has picked a recipe — revealed when the game starts"
              : `The host has picked ${recipeCount} recipes — revealed when the game starts`}
          </Typography>
        ) : (
          <Typography variant="body2" color="text.secondary">
            Waiting for the host to select a recipe...
          </Typography>
        )}
      </Box>

      <Box sx={{ border: 1, borderColor: "divider", borderRadius: 2, p: 2 }}>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          sx={{ mb: 1 }}
        >
          <Typography variant="subtitle2">Match settings</Typography>
          {isHost && (
            <Button size="small" startIcon={<EditIcon />} onClick={openSettings}>
              Edit
            </Button>
          )}
        </Stack>
        <Stack spacing={0.5}>
          <Stack direction="row" justifyContent="space-between">
            <Typography variant="body2" color="text.secondary">
              Time limit
            </Typography>
            <Typography variant="body2">
              {gameSettings.gameTimeMinutes} min
            </Typography>
          </Stack>
          <Stack direction="row" justifyContent="space-between">
            <Typography variant="body2" color="text.secondary">
              Starting points
            </Typography>
            <Typography variant="body2">{gameSettings.startingPoints}</Typography>
          </Stack>
        </Stack>
      </Box>

      {isHost ? (
        <Stack spacing={1}>
          <Button
            variant="contained"
            size="large"
            disabled={selectedRecipe.length === 0 || !hasEnoughPlayers}
            onClick={startGame}
          >
            Start game
          </Button>
          {!hasEnoughPlayers && (
            <Typography variant="body2" color="text.secondary" textAlign="center">
              Waiting for at least 2 players to join...
            </Typography>
          )}
        </Stack>
      ) : (
        <>
          <Typography variant="body2" color="text.secondary" textAlign="center">
            Waiting for the host to start...
          </Typography>
          <Button
            variant="outlined"
            fullWidth
            startIcon={<LogoutIcon />}
            onClick={handleLeave}
          >
            Leave game
          </Button>
        </>
      )}

      <Dialog open={settingsOpen} onClose={() => setSettingsOpen(false)}>
        <DialogTitle>Game settings</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1, minWidth: 280 }}>
            <TextField
              label="Game time (minutes)"
              type="number"
              value={draftGameTime}
              onChange={(event) => setDraftGameTime(event.target.value)}
              inputProps={{ min: 1 }}
            />
            <TextField
              label="Starting points"
              type="number"
              value={draftStartingPoints}
              onChange={(event) => setDraftStartingPoints(event.target.value)}
              inputProps={{ min: 0 }}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSettingsOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!settingsValid}
            onClick={saveSettings}
          >
            Save settings
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
