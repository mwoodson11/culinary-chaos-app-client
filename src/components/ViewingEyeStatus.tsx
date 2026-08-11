import VisibilityIcon from "@mui/icons-material/Visibility";
import { Alert, Chip, Stack } from "@mui/material";
import { useNow } from "../hooks/useNow";
import { useGameSessionStore } from "../store/gameSessionStore";

export default function ViewingEyeStatus() {
  const viewingEyeInfo = useGameSessionStore((state) => state.viewingEyeInfo);
  const watchedBy = useGameSessionStore((state) => state.watchedBy);
  const now = useNow();

  const watchingActive =
    viewingEyeInfo !== null &&
    (viewingEyeInfo.expiresAt === null || viewingEyeInfo.expiresAt > now);
  const watchedActive =
    watchedBy !== null && (watchedBy.expiresAt === null || watchedBy.expiresAt > now);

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
      {watchedActive && watchedBy && (
        <Chip
          size="small"
          icon={<VisibilityIcon fontSize="small" />}
          label={`${watchedBy.username} is watching you`}
        />
      )}
    </Stack>
  );
}
