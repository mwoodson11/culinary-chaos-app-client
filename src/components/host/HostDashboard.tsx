import EmojiEventsOutlinedIcon from "@mui/icons-material/EmojiEventsOutlined";
import PeopleOutlineIcon from "@mui/icons-material/PeopleOutline";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import { Box, Tab, Tabs, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import { useGameSessionStore } from "../../store/gameSessionStore";
import EventLogPanel from "./EventLogPanel";
import HostHeader from "./HostHeader";
import HostStoreTab from "./HostStoreTab";
import PlayerStatusTab from "./PlayerStatusTab";
import TimeUpDialog from "./TimeUpDialog";

type HostTab = "players" | "challenges" | "store";

export default function HostDashboard() {
  const gameid = useGameSessionStore((state) => state.gameid);
  const requestHostPlayers = useGameSessionStore((state) => state.requestHostPlayers);
  const requestEventLog = useGameSessionStore((state) => state.requestEventLog);
  const requestStoreState = useGameSessionStore((state) => state.requestStoreState);
  const [tab, setTab] = useState<HostTab>("players");

  // Everything the dashboard shows is (re)loaded on mount, which is also what
  // a reconnecting host will rely on once feature 13 restores host identity.
  // Keyed on gameid: after a reload the dashboard mounts before the rejoin
  // snapshot arrives, so it must (re)load once the game is known.
  useEffect(() => {
    if (!gameid) return;
    requestHostPlayers();
    requestEventLog();
    requestStoreState();
  }, [gameid, requestHostPlayers, requestEventLog, requestStoreState]);

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <HostHeader />
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) 340px" },
          gap: 3,
          alignItems: "start",
          px: { xs: 2, md: 3 },
          py: 3,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Tabs
            value={tab}
            onChange={(_event, value: HostTab) => setTab(value)}
            variant="scrollable"
            allowScrollButtonsMobile
            sx={{ mb: 2, borderBottom: 1, borderColor: "divider" }}
          >
            <Tab value="players" label="Player Status" icon={<PeopleOutlineIcon />} iconPosition="start" />
            <Tab value="challenges" label="Challenges" icon={<EmojiEventsOutlinedIcon />} iconPosition="start" />
            <Tab value="store" label="Store" icon={<StorefrontOutlinedIcon />} iconPosition="start" />
          </Tabs>
          {tab === "players" && <PlayerStatusTab />}
          {tab === "challenges" && (
            <Typography variant="body2" color="text.secondary" sx={{ py: 4, textAlign: "center" }}>
              Challenges are coming soon.
            </Typography>
          )}
          {tab === "store" && <HostStoreTab />}
        </Box>
        <EventLogPanel />
      </Box>
      <TimeUpDialog />
    </Box>
  );
}
