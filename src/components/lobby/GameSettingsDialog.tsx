import CloseIcon from "@mui/icons-material/Close";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import {
  Avatar,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { useEffect, useMemo, useState } from "react";
import { BUFF_DEFINITIONS, DEBUFF_DEFINITIONS, EFFECTS_OFF_MINUTES, toStoreItem } from "../../data/buffsDebuffs";
import { defaultGameMinutes } from "../../data/gameTime";
import { INGREDIENT_PRICE, getToolsForGameType } from "../../data/storeItems";
import { useGameSessionStore } from "../../store/gameSessionStore";
import type { GameSettings, StoreItem } from "../../types/game";
import { getRequiredIngredients } from "../../utils/getRequiredIngredients";
import AutomatedChallengesSection from "./AutomatedChallengesSection";
import { AUTOMATION_OFF, fromSettings, isAutomationValid, toSettings, type AutomationDraft } from "./scheduleDraft";
import StoreItemsSection from "./StoreItemsSection";
import {
  fromSettings as storeFromSettings,
  isStoreDraftValid,
  toSettings as storeToSettings,
  type StoreDraft,
} from "./storeDraft";

const DEFAULT_STARTING_POINTS = "100";

const isWhole = (value: string, min: number) => value !== "" && Number.isInteger(Number(value)) && Number(value) >= min;

const BUFFS = BUFF_DEFINITIONS.map(toStoreItem);
const DEBUFFS = DEBUFF_DEFINITIONS.map(toStoreItem);

interface GameSettingsDialogProps {
  open: boolean;
  onClose: () => void;
}

// The host's lobby "Game settings" dialog (game-settings spec;
// HostLobbyEditRules1/2.png). Edits a draft; nothing changes until Save.
export default function GameSettingsDialog({ open, onClose }: GameSettingsDialogProps) {
  const gameSettings = useGameSessionStore((state) => state.gameSettings);
  const options = useGameSessionStore((state) => state.challengeFormOptions);
  const updateGameSettings = useGameSessionStore((state) => state.updateGameSettings);
  const requestChallengeState = useGameSessionStore((state) => state.requestChallengeState);
  const gameType = useGameSessionStore((state) => state.gameType);
  const selectedRecipe = useGameSessionStore((state) => state.selectedRecipe);

  // What the Store items section offers besides buffs and debuffs: the
  // selected recipe's ingredients and this game type's tools.
  const ingredients = useMemo<StoreItem[]>(
    () =>
      getRequiredIngredients(selectedRecipe.map((recipe) => recipe.id)).map((ingredient) => ({
        id: ingredient.id,
        name: ingredient.name,
        category: "ingredient",
        price: INGREDIENT_PRICE,
      })),
    [selectedRecipe],
  );
  const tools = useMemo(() => (gameType ? getToolsForGameType(gameType) : []), [gameType]);

  const [gameTime, setGameTime] = useState(String(gameSettings.gameTimeMinutes));
  const [startingPoints, setStartingPoints] = useState(String(gameSettings.startingPoints));
  const [automation, setAutomation] = useState<AutomationDraft>(() => fromSettings(gameSettings.automatedChallenges));
  const [store, setStore] = useState<StoreDraft>(() =>
    storeFromSettings(gameSettings.storeConfig, gameSettings.customItems, [...ingredients, ...tools, ...BUFFS, ...DEBUFFS]),
  );

  // The draft starts from the saved settings when the dialog mounts (it's
  // only mounted while open), so lobby updates arriving mid-edit never wipe
  // it. Fetch the choices (game list, default reward, limits) the rows need.
  useEffect(() => {
    requestChallengeState();
  }, [requestChallengeState]);

  const maxPoints = options?.maxPointsReward ?? Number.MAX_SAFE_INTEGER;
  const valid =
    isWhole(gameTime, 1) &&
    isWhole(startingPoints, 0) &&
    isAutomationValid(automation, maxPoints) &&
    isStoreDraftValid(store);

  const save = () => {
    if (!valid) return;
    const settings: GameSettings = {
      gameTimeMinutes: Number(gameTime),
      startingPoints: Number(startingPoints),
      automatedChallenges: toSettings(automation),
      ...storeToSettings(store, [...ingredients, ...tools, ...BUFFS, ...DEBUFFS]),
    };
    updateGameSettings(settings);
    onClose();
  };

  const reset = () => {
    setGameTime(String(defaultGameMinutes(selectedRecipe)));
    setStartingPoints(DEFAULT_STARTING_POINTS);
    setAutomation(AUTOMATION_OFF);
    setStore({ items: {}, custom: [] });
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="game-settings-title">
      <DialogTitle component="div">
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Avatar variant="rounded" sx={{ bgcolor: "action.hover", color: "text.secondary" }}>
            <SettingsOutlinedIcon />
          </Avatar>
          <Box sx={{ flex: 1 }}>
            <Typography id="game-settings-title" variant="h6" component="h2" fontWeight={700}>
              Game settings
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Configure parameters before starting.
            </Typography>
          </Box>
          <IconButton aria-label="Close" onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </Stack>
      </DialogTitle>
      <Divider />
      <DialogContent>
        <Stack spacing={3} sx={{ textAlign: "left" }}>
          <Stack spacing={1.5}>
            <Typography variant="subtitle1" fontWeight={700}>
              Basic settings
            </Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField
                fullWidth
                label="Game time (minutes)"
                value={gameTime}
                onChange={(event) => setGameTime(event.target.value.replace(/[^0-9.]/g, ""))}
                error={!isWhole(gameTime, 1)}
                helperText={
                  isWhole(gameTime, 1) && Number(gameTime) <= EFFECTS_OFF_MINUTES
                    ? `Buffs and debuffs are off for the final ${EFFECTS_OFF_MINUTES} minutes, so this game won't have any.`
                    : undefined
                }
                slotProps={{ htmlInput: { inputMode: "numeric" } }}
              />
              <TextField
                fullWidth
                label="Starting points"
                value={startingPoints}
                onChange={(event) => setStartingPoints(event.target.value.replace(/[^0-9.]/g, ""))}
                error={!isWhole(startingPoints, 0)}
                slotProps={{ htmlInput: { inputMode: "numeric" } }}
              />
            </Stack>
          </Stack>
          <StoreItemsSection draft={store} onChange={setStore} ingredients={ingredients} tools={tools} buffs={BUFFS} debuffs={DEBUFFS} />
          <AutomatedChallengesSection
            draft={automation}
            onChange={setAutomation}
            options={options}
            gameTimeMinutes={Number(gameTime) || 0}
          />
        </Stack>
      </DialogContent>
      <Divider />
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button variant="outlined" startIcon={<RestartAltIcon />} onClick={reset}>
          Reset to defaults
        </Button>
        <Button variant="contained" disabled={!valid} onClick={save}>
          Save settings
        </Button>
      </DialogActions>
    </Dialog>
  );
}
