import { Stack, Typography } from "@mui/material";
import { useGameSessionStore } from "../../store/gameSessionStore";
import PlayerStatusRow from "./PlayerStatusRow";

export default function PlayerStatusTab() {
  const hostPlayers = useGameSessionStore((state) => state.hostPlayers);

  if (hostPlayers.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        Loading players…
      </Typography>
    );
  }

  return (
    <Stack spacing={2}>
      {hostPlayers.map((player) => (
        <PlayerStatusRow key={player.username} player={player} />
      ))}
    </Stack>
  );
}
