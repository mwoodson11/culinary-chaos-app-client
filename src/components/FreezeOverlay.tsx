import AcUnitIcon from "@mui/icons-material/AcUnit";
import { Box, Chip, Stack, Typography, alpha } from "@mui/material";
import { useNow } from "../hooks/useNow";
import { useGameSessionStore } from "../store/gameSessionStore";
import { formatRemaining } from "../utils/formatDuration";

export default function FreezeOverlay() {
  const freeze = useGameSessionStore((state) => state.activeDebuffs.freeze);
  const now = useNow();

  const isActive = freeze && (freeze.expiresAt === null || freeze.expiresAt > now);
  if (!isActive) return null;

  return (
    <Box
      sx={{
        position: "fixed",
        inset: 0,
        zIndex: (theme) => theme.zIndex.modal + 1,
        bgcolor: (theme) => alpha(theme.palette.info.light, 0.55),
        backdropFilter: "blur(2px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Stack spacing={1.5} alignItems="center" sx={{ px: 3, textAlign: "center" }}>
        <AcUnitIcon sx={{ fontSize: 56, color: "info.dark" }} />
        <Typography variant="h6" fontWeight={700} color="info.dark">
          Hands up!
        </Typography>
        <Typography variant="body2" color="info.dark">
          {freeze.sender
            ? `${freeze.sender} used Freeze Player on you. Keep your hands up!`
            : "Keep your hands up!"}
        </Typography>
        {freeze.expiresAt !== null && (
          <Chip
            label={`${formatRemaining(freeze.expiresAt, now)} remaining`}
            sx={{ bgcolor: "background.paper", fontWeight: 700 }}
          />
        )}
      </Stack>
    </Box>
  );
}
