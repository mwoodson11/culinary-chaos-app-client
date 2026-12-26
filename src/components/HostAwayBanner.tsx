import { Alert } from "@mui/material";
import { useGameSessionStore } from "../store/gameSessionStore";

// Shown to players while the host is disconnected (session-restore spec).
// Gameplay and the clock keep running underneath.
export default function HostAwayBanner() {
  const role = useGameSessionStore((state) => state.role);
  const hostConnected = useGameSessionStore((state) => state.hostConnected);
  if (role !== "player" || hostConnected) return null;

  return (
    <Alert severity="warning" sx={{ borderRadius: 0 }}>
      Host disconnected — waiting for them to return
    </Alert>
  );
}
