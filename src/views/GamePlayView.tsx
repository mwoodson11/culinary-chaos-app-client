import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import PaletteIcon from "@mui/icons-material/Palette";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import SportsEsportsIcon from "@mui/icons-material/SportsEsports";
import {
  Avatar,
  Badge,
  Box,
  BottomNavigation,
  BottomNavigationAction,
  IconButton,
  Snackbar,
  Stack,
  Typography,
} from "@mui/material";
import { useEffect, useState, type ReactElement } from "react";
import ActiveEffectsBar from "../components/ActiveEffectsBar";
import DesignsTab from "../components/DesignsTab";
import FreezeOverlay from "../components/FreezeOverlay";
import InventoryModal from "../components/InventoryModal";
import RecipeTab from "../components/RecipeTab";
import StoreTab from "../components/StoreTab";
import ViewingEyeStatus from "../components/ViewingEyeStatus";
import { useGameSessionStore } from "../store/gameSessionStore";
import { formatRecipeNames } from "../utils/formatRecipeNames";

type TabValue = "recipe" | "designs" | "store" | "minigames" | "challenges";

interface TabConfig {
  value: TabValue;
  label: string;
  icon: ReactElement;
  designOnly?: boolean;
}

const TABS: TabConfig[] = [
  { value: "recipe", label: "Recipe", icon: <MenuBookIcon /> },
  { value: "designs", label: "Designs", icon: <PaletteIcon />, designOnly: true },
  { value: "store", label: "Store", icon: <ShoppingCartIcon /> },
  { value: "minigames", label: "Games", icon: <SportsEsportsIcon /> },
  { value: "challenges", label: "Challenge", icon: <EmojiEventsIcon /> },
];

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export default function GamePlayView() {
  const role = useGameSessionStore((state) => state.role);
  const username = useGameSessionStore((state) => state.username);
  const gameType = useGameSessionStore((state) => state.gameType);
  const selectedRecipe = useGameSessionStore((state) => state.selectedRecipe);
  const points = useGameSessionStore((state) => state.points);
  const timerState = useGameSessionStore((state) => state.timerState);
  const inventory = useGameSessionStore((state) => state.inventory);
  const lastGameEvent = useGameSessionStore((state) => state.lastGameEvent);
  const requestTimerState = useGameSessionStore(
    (state) => state.requestTimerState,
  );
  const requestPlayerStatus = useGameSessionStore(
    (state) => state.requestPlayerStatus,
  );

  useEffect(() => {
    requestTimerState();
    requestPlayerStatus();
  }, [requestTimerState, requestPlayerStatus]);

  const isHost = role === "host";
  const recipeNames = formatRecipeNames(selectedRecipe);
  const visibleTabs = TABS.filter((tab) => !tab.designOnly || gameType === "design");
  const [activeTab, setActiveTab] = useState<TabValue>("recipe");
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [snackbarOpen, setSnackbarOpen] = useState(false);

  useEffect(() => {
    if (lastGameEvent) setSnackbarOpen(true);
  }, [lastGameEvent]);

  if (isHost) {
    return (
      <Stack spacing={2} sx={{ py: 6, px: 2, textAlign: "center" }}>
        <Typography variant="h5" component="h1" fontWeight={700} color="primary">
          Game in progress
        </Typography>
        <Box
          sx={{
            alignSelf: "center",
            bgcolor: "action.hover",
            borderRadius: 2,
            px: 2,
            py: 0.5,
          }}
        >
          <Typography variant="h6" fontWeight={700}>
            {formatTime(timerState.timeRemaining)}
          </Typography>
        </Box>
        <Typography variant="body2" color="text.secondary">
          {recipeNames}
        </Typography>
      </Stack>
    );
  }

  return (
    <Stack sx={{ minHeight: "100vh" }}>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          px: 2,
          py: 1,
          borderBottom: 1,
          borderColor: "divider",
        }}
      >
        <Stack direction="row" spacing={1} alignItems="center">
          <Avatar sx={{ width: 32, height: 32 }}>
            {username?.charAt(0).toUpperCase()}
          </Avatar>
          <Box>
            <Typography variant="body2" fontWeight={700}>
              {username}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {points} pts
            </Typography>
          </Box>
        </Stack>
        <Stack direction="row" spacing={1} alignItems="center">
          <IconButton size="small" onClick={() => setInventoryOpen(true)}>
            <Badge badgeContent={inventory.length} color="primary">
              <Inventory2Icon />
            </Badge>
          </IconButton>
          <Box sx={{ bgcolor: "action.hover", borderRadius: 2, px: 1.5, py: 0.5 }}>
            <Typography variant="body2" fontWeight={700}>
              {formatTime(timerState.timeRemaining)}
            </Typography>
          </Box>
        </Stack>
      </Box>

      <FreezeOverlay />
      <ActiveEffectsBar />
      <ViewingEyeStatus />
      <InventoryModal open={inventoryOpen} onClose={() => setInventoryOpen(false)} />
      <Snackbar
        open={snackbarOpen && Boolean(lastGameEvent)}
        autoHideDuration={4000}
        onClose={() => setSnackbarOpen(false)}
        message={lastGameEvent?.message}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      />

      <Box sx={{ flex: 1, p: 2 }}>
        {activeTab === "recipe" && <RecipeTab />}
        {activeTab === "designs" && <DesignsTab />}
        {activeTab === "store" && <StoreTab />}
        {activeTab === "minigames" && (
          <Typography variant="body2" color="text.secondary" textAlign="center">
            Minigames are coming soon.
          </Typography>
        )}
        {activeTab === "challenges" && (
          <Typography variant="body2" color="text.secondary" textAlign="center">
            Challenges are coming soon.
          </Typography>
        )}
      </Box>

      <BottomNavigation
        value={activeTab}
        onChange={(_event, value: TabValue) => setActiveTab(value)}
        showLabels
        sx={{ borderTop: 1, borderColor: "divider" }}
      >
        {visibleTabs.map((tab) => (
          <BottomNavigationAction
            key={tab.value}
            value={tab.value}
            label={tab.label}
            icon={tab.icon}
          />
        ))}
      </BottomNavigation>
    </Stack>
  );
}
