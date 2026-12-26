import CheckIcon from "@mui/icons-material/Check";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import CookieIcon from "@mui/icons-material/Cookie";
import PowerSettingsNewIcon from "@mui/icons-material/PowerSettingsNew";
import { Avatar, Box, Button, Stack, Typography } from "@mui/material";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import HighlightsRow from "../components/results/HighlightsRow";
import ResultsHeader from "../components/results/ResultsHeader";
import StatCard from "../components/results/StatCard";
import { useGameSessionStore } from "../store/gameSessionStore";
import type { GameResults } from "../types/game";

function HostResults({ results }: { results: GameResults }) {
  const gameid = useGameSessionStore((state) => state.gameid);
  const endSession = useGameSessionStore((state) => state.endSession);

  return (
    <Box sx={{ minHeight: "100vh" }}>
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
            <Typography variant="subtitle1" fontWeight={700} lineHeight={1.2}>
              Culinary Chaos
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Host dashboard
            </Typography>
          </Box>
        </Stack>
        <Box sx={{ border: 1, borderColor: "divider", borderRadius: 2, px: 1.5, py: 0.75 }}>
          <Typography variant="body2">
            Game code <strong>{gameid}</strong>
          </Typography>
        </Box>
      </Box>
      <Stack spacing={3} sx={{ px: { xs: 2, md: 3 }, py: 4 }}>
        <ResultsHeader />
        <HighlightsRow players={results.players} />
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))" },
            gap: 2,
          }}
        >
          {results.players.map((player) => (
            <StatCard key={player.username} player={player} />
          ))}
        </Box>
        <Stack spacing={1} alignItems="center">
          <Button
            variant="contained"
            size="large"
            fullWidth
            startIcon={<PowerSettingsNewIcon />}
            onClick={endSession}
          >
            End session
          </Button>
          <Typography variant="body2" color="text.secondary">
            Only the host can end the session.
          </Typography>
        </Stack>
      </Stack>
    </Box>
  );
}

function PlayerResults({ results }: { results: GameResults }) {
  const username = useGameSessionStore((state) => state.username);
  const leaveGame = useGameSessionStore((state) => state.leaveGame);
  const own = results.players.find((player) => player.username === username);

  return (
    <Stack spacing={3} sx={{ px: 2, py: 5, maxWidth: 720, mx: "auto" }}>
      <Avatar sx={{ bgcolor: "primary.main", width: 56, height: 56, alignSelf: "center" }}>
        <CheckIcon />
      </Avatar>
      <ResultsHeader />
      <HighlightsRow players={results.players} />
      {own && <StatCard player={own} title="Your game stats" />}
      <Button variant="outlined" size="large" startIcon={<ChevronLeftIcon />} onClick={leaveGame}>
        Return to home
      </Button>
    </Stack>
  );
}

export default function GameResultsView() {
  const navigate = useNavigate();
  const gameid = useGameSessionStore((state) => state.gameid);
  const role = useGameSessionStore((state) => state.role);
  const gameResults = useGameSessionStore((state) => state.gameResults);
  const requestGameResults = useGameSessionStore((state) => state.requestGameResults);

  // One rule covers both exits: End session (sessionEnded resets everyone) and
  // a player's Return to home (leaveGame resets just them) both clear gameid.
  useEffect(() => {
    if (!gameid) navigate("/");
  }, [gameid, navigate]);

  useEffect(() => {
    if (gameid && !gameResults) requestGameResults();
  }, [gameid, gameResults, requestGameResults]);

  if (!gameResults) {
    return (
      <Typography variant="body1" color="text.secondary" sx={{ py: 8, textAlign: "center" }}>
        Loading results…
      </Typography>
    );
  }

  return role === "host" ? (
    <HostResults results={gameResults} />
  ) : (
    <PlayerResults results={gameResults} />
  );
}
