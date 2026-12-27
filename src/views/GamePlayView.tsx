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
import { useNavigate } from "react-router-dom";
import ActiveEffectsBar from "../components/ActiveEffectsBar";
import ChallengeTab from "../components/challenges/ChallengeTab";
import DesignsTab from "../components/DesignsTab";
import DirtyHandsOverlay from "../components/DirtyHandsOverlay";
import FreezeOverlay from "../components/FreezeOverlay";
import HostAwayBanner from "../components/HostAwayBanner";
import HostDashboard from "../components/host/HostDashboard";
import InventoryModal from "../components/InventoryModal";
import MinigamesTab from "../components/minigames/MinigamesTab";
import RecipeTab from "../components/RecipeTab";
import StoreTab from "../components/StoreTab";
import TimeUpOverlay from "../components/TimeUpOverlay";
import ViewingEyeStatus from "../components/ViewingEyeStatus";
import { useFreeze } from "../hooks/useFreeze";
import { useGameSessionStore } from "../store/gameSessionStore";
import { formatClock } from "../utils/formatClock";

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

export default function GamePlayView() {
  const navigate = useNavigate();
  const gameid = useGameSessionStore((state) => state.gameid);
  const role = useGameSessionStore((state) => state.role);
  const username = useGameSessionStore((state) => state.username);
  const gameType = useGameSessionStore((state) => state.gameType);
  const gameEnded = useGameSessionStore((state) => state.gameEnded);
  const points = useGameSessionStore((state) => state.points);
  const timerState = useGameSessionStore((state) => state.timerState);
  const inventory = useGameSessionStore((state) => state.inventory);
  const lastGameEvent = useGameSessionStore((state) => state.lastGameEvent);
  // A new challenge is open and this player hasn't joined yet.
  const challengeWaiting = useGameSessionStore(
    (state) =>
      state.challenge?.status === "open" &&
      !state.challenge.participants.includes(state.username ?? ""),
  );
  const resumeChallenge = useGameSessionStore((state) => state.resumeChallenge);
  const clearResumeChallenge = useGameSessionStore((state) => state.clearResumeChallenge);
  const requestTimerState = useGameSessionStore(
    (state) => state.requestTimerState,
  );
  const requestPlayerStatus = useGameSessionStore(
    (state) => state.requestPlayerStatus,
  );

  // Keyed on gameid so a reload (which mounts before the rejoin snapshot
  // arrives) still syncs once the game is known.
  useEffect(() => {
    if (!gameid) return;
    requestTimerState();
    requestPlayerStatus();
  }, [gameid, requestTimerState, requestPlayerStatus]);

  useEffect(() => {
    if (gameEnded) navigate("/game/results");
  }, [gameEnded, navigate]);

  const isHost = role === "host";
  const visibleTabs = TABS.filter((tab) => !tab.designOnly || gameType === "design");
  const [activeTab, setActiveTab] = useState<TabValue>("recipe");
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const freeze = useFreeze();
  const timeUp = useGameSessionStore((state) => state.timeUp);
  const hasDirtyHands = useGameSessionStore((state) => "dirty-hands" in state.activeDebuffs);
  const blocked = freeze !== null || hasDirtyHands || timeUp;

  // Stays closed when the overlay goes away.
  useEffect(() => {
    if (blocked) setInventoryOpen(false);
  }, [blocked]);

  // After a rejoin, not on mount: a reload mounts before the snapshot arrives,
  // and a reconnect doesn't remount at all.
  useEffect(() => {
    if (!resumeChallenge) return;
    setActiveTab("challenges");
    clearResumeChallenge();
  }, [resumeChallenge, clearResumeChallenge]);

  useEffect(() => {
    if (lastGameEvent) setSnackbarOpen(true);
  }, [lastGameEvent]);

  if (isHost) {
    return <HostDashboard />;
  }

  return (
    <Stack sx={{ minHeight: "100vh" }}>
      {freeze && <FreezeOverlay freeze={freeze} />}
      {hasDirtyHands && !freeze && <DirtyHandsOverlay />}
      <TimeUpOverlay />
      <InventoryModal open={inventoryOpen && !blocked} onClose={() => setInventoryOpen(false)} />
      {/* Keyed so a new message gets its full time on screen. */}
      <Snackbar
        key={lastGameEvent?.id}
        open={snackbarOpen && Boolean(lastGameEvent)}
        autoHideDuration={4000}
        onClose={() => setSnackbarOpen(false)}
        message={lastGameEvent?.message}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      />

      {/* Nothing behind a blocking overlay can be reached by keyboard. */}
      <Stack sx={{ flex: 1 }} inert={blocked}>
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
            <IconButton
              size="small"
              aria-label={`Inventory, ${inventory.length} ${inventory.length === 1 ? "item" : "items"}`}
              onClick={() => setInventoryOpen(true)}
            >
              <Badge badgeContent={inventory.length} color="primary">
                <Inventory2Icon />
              </Badge>
            </IconButton>
            <Box sx={{ bgcolor: "action.hover", borderRadius: 2, px: 1.5, py: 0.5 }}>
              <Typography variant="body2" fontWeight={700}>
                {formatClock(timerState.timeRemaining)}
              </Typography>
            </Box>
          </Stack>
        </Box>

        <HostAwayBanner />
        <ActiveEffectsBar />
        <ViewingEyeStatus />

        <Box sx={{ flex: 1, p: 2 }}>
          {activeTab === "recipe" && <RecipeTab />}
          {activeTab === "designs" && <DesignsTab />}
          {activeTab === "store" && <StoreTab />}
          {activeTab === "minigames" && <MinigamesTab />}
          {activeTab === "challenges" && <ChallengeTab />}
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
              icon={
                tab.value === "challenges" ? (
                  <Badge
                    variant="dot"
                    color="error"
                    invisible={!challengeWaiting}
                    slotProps={{ badge: { "aria-label": challengeWaiting ? "New challenge" : undefined } }}
                  >
                    {tab.icon}
                  </Badge>
                ) : (
                  tab.icon
                )
              }
            />
          ))}
        </BottomNavigation>
      </Stack>
    </Stack>
  );
}
