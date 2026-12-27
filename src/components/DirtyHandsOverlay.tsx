import SoapIcon from "@mui/icons-material/Soap";
import { Box, Button, Stack, Typography } from "@mui/material";
import { useGameSessionStore } from "../store/gameSessionStore";

// Covers the play screen until the player says they've washed their hands. The
// host checks in person (dirty-hands spec).
export default function DirtyHandsOverlay() {
  const confirmHandsWashed = useGameSessionStore((state) => state.confirmHandsWashed);
  return (
    <Box
      role="dialog"
      aria-modal="true"
      aria-labelledby="dirty-hands-title"
      sx={{
        position: "fixed",
        inset: 0,
        zIndex: (theme) => theme.zIndex.modal + 1,
        bgcolor: "background.paper",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Stack spacing={1.5} alignItems="center" sx={{ px: 3, textAlign: "center" }}>
        <SoapIcon sx={{ fontSize: 56, color: "info.dark" }} />
        <Typography id="dirty-hands-title" variant="h6" component="h2" fontWeight={700} color="info.dark">
          Dirty hands!
        </Typography>
        <Typography variant="body2">
          Go wash your hands with soap and water, then show the host.
        </Typography>
        <Typography variant="body2" fontWeight={700}>
          Put down anything hot first.
        </Typography>
        <Button variant="contained" size="large" onClick={confirmHandsWashed}>
          I&apos;ve washed my hands
        </Button>
      </Stack>
    </Box>
  );
}
