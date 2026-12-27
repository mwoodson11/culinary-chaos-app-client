import { Alert, Stack, Typography } from "@mui/material";
import { EFFECTS_OFF_TEXT } from "../../data/buffsDebuffs";
import { useGameSessionStore } from "../../store/gameSessionStore";
import PlayerStatusRow from "./PlayerStatusRow";

export default function PlayerStatusTab() {
  const hostPlayers = useGameSessionStore((state) => state.hostPlayers);
  const effectsLocked = useGameSessionStore((state) => state.effectsLocked);

  if (hostPlayers.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        Loading players…
      </Typography>
    );
  }

  return (
    <Stack spacing={2}>
      {effectsLocked && <Alert severity="info">{EFFECTS_OFF_TEXT}</Alert>}
      {hostPlayers.map((player) => (
        <PlayerStatusRow key={player.username} player={player} />
      ))}
    </Stack>
  );
}
