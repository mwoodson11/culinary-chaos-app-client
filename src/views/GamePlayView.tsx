import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import PaletteIcon from "@mui/icons-material/Palette";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import SportsEsportsIcon from "@mui/icons-material/SportsEsports";
import {
  Avatar,
  Box,
  BottomNavigation,
  BottomNavigationAction,
  Stack,
  Typography,
} from "@mui/material";
import { useEffect, useState, type ReactElement } from "react";
import { useGameSessionStore } from "../store/gameSessionStore";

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

function formatRecipeNames(recipe: { id: string; name: string }[]): string {
  if (recipe.length <= 1) return recipe[0]?.name ?? "";
  const names = recipe.map((option) => option.name);
  return `${names.slice(0, -1).join(", ")} & ${names[names.length - 1]}`;
}

export default function GamePlayView() {
  const role = useGameSessionStore((state) => state.role);
  const username = useGameSessionStore((state) => state.username);
  const gameType = useGameSessionStore((state) => state.gameType);
  const selectedRecipe = useGameSessionStore((state) => state.selectedRecipe);
  const points = useGameSessionStore((state) => state.points);
  const timerState = useGameSessionStore((state) => state.timerState);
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
        <Box sx={{ bgcolor: "action.hover", borderRadius: 2, px: 1.5, py: 0.5 }}>
          <Typography variant="body2" fontWeight={700}>
            {formatTime(timerState.timeRemaining)}
          </Typography>
        </Box>
      </Box>

      <Box sx={{ flex: 1, p: 2, textAlign: "center" }}>
        {activeTab === "recipe" && (
          <>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 1 }}>
              {recipeNames}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Ingredient checklist coming soon.
            </Typography>
          </>
        )}
        {activeTab === "designs" && (
          <Typography variant="body2" color="text.secondary">
            Cake designs coming soon.
          </Typography>
        )}
        {activeTab === "store" && (
          <Typography variant="body2" color="text.secondary">
            The store is coming soon.
          </Typography>
        )}
        {activeTab === "minigames" && (
          <Typography variant="body2" color="text.secondary">
            Minigames are coming soon.
          </Typography>
        )}
        {activeTab === "challenges" && (
          <Typography variant="body2" color="text.secondary">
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
