import { Alert, Backdrop, Box, CircularProgress, Snackbar, Stack, Typography } from "@mui/material";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { socket } from "../socket";
import { useGameSessionStore } from "../store/gameSessionStore";

// Puts a tab back in its seat (session-restore spec): rejoins with the stored
// token on load and whenever the socket reconnects, then routes to the screen
// the server says the game is on. Also surfaces one-off notices like a seat
// being taken over elsewhere.
export default function SessionRestore() {
  const navigate = useNavigate();
  const restoring = useGameSessionStore((state) => state.restoring);
  const restoreRoute = useGameSessionStore((state) => state.restoreRoute);
  const connectionLost = useGameSessionStore((state) => state.connectionLost);
  const notice = useGameSessionStore((state) => state.notice);
  const rejoinStoredSession = useGameSessionStore((state) => state.rejoinStoredSession);
  const clearRestoreRoute = useGameSessionStore((state) => state.clearRestoreRoute);
  const clearNotice = useGameSessionStore((state) => state.clearNotice);

  useEffect(() => {
    // An already-connected socket won't fire "connect" again, so rejoin now;
    // otherwise the "connect" handler below covers it.
    if (socket.connected) rejoinStoredSession();
    const onConnect = () => {
      rejoinStoredSession();
    };
    socket.on("connect", onConnect);
    return () => {
      socket.off("connect", onConnect);
    };
  }, [rejoinStoredSession]);

  useEffect(() => {
    if (!restoreRoute) return;
    navigate(restoreRoute, { replace: true });
    clearRestoreRoute();
  }, [restoreRoute, navigate, clearRestoreRoute]);

  return (
    <>
      {/* In the page flow, so the screen below stays readable and in reach. */}
      <Box role="status" sx={{ position: "sticky", top: 0, zIndex: (theme) => theme.zIndex.modal + 3 }}>
        {connectionLost && (
          <Alert severity="error" variant="filled" role={undefined} sx={{ borderRadius: 0 }}>
            You're offline. Reconnecting… Taps won't count until you're back.
          </Alert>
        )}
      </Box>
      {restoring && (
        <Backdrop open sx={{ zIndex: (theme) => theme.zIndex.modal + 3, color: "common.white" }}>
          <Stack spacing={2} alignItems="center">
            <CircularProgress color="inherit" />
            <Typography variant="h6">Reconnecting…</Typography>
          </Stack>
        </Backdrop>
      )}
      <Snackbar
        open={Boolean(notice)}
        autoHideDuration={6000}
        onClose={clearNotice}
        message={notice}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      />
    </>
  );
}
