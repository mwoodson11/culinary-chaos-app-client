import VisibilityIcon from "@mui/icons-material/Visibility";
import { Alert, Chip, Stack } from "@mui/material";
import { useNow } from "../hooks/useNow";
import { useGameSessionStore } from "../store/gameSessionStore";

export default function ViewingEyeStatus() {
  const viewingEyeInfo = useGameSessionStore((state) => state.viewingEyeInfo);
  // The target's side is the debuff itself, so it goes when the debuff does.
  const watched = useGameSessionStore((state) => state.activeDebuffs["viewing-eye"]);
  const now = useNow();

  const watchingActive =
    viewingEyeInfo !== null &&
    (viewingEyeInfo.expiresAt === null || viewingEyeInfo.expiresAt > now);
  const watchedActive =
    watched !== undefined && (watched.expiresAt === null || watched.expiresAt > now);

  if (!watchingActive && !watchedActive) return null;

  return (
    <Stack spacing={1} sx={{ px: 2, pt: 1 }}>
      {watchingActive && viewingEyeInfo && (
        <Alert severity="info" icon={<VisibilityIcon fontSize="small" />}>
          Watching {viewingEyeInfo.username}: {viewingEyeInfo.points} pts ·{" "}
          {viewingEyeInfo.inventory.length} item
          {viewingEyeInfo.inventory.length === 1 ? "" : "s"}
        </Alert>
      )}
      {watchedActive && watched.sender && (
        <Chip
          size="small"
          icon={<VisibilityIcon fontSize="small" />}
          label={`${watched.sender} is watching you`}
        />
      )}
    </Stack>
  );
}
