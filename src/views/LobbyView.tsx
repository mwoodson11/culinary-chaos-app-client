import {
  Avatar,
  Box,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Stack,
  Typography,
} from "@mui/material";
import { useGameSessionStore } from "../store/gameSessionStore";

// Minimal placeholder verifying the create/join -> lobby handoff and live
// player roster from feature 03. Recipe selection, game settings, and the
// "Leave" flow are built out in feature 04.
export default function LobbyView() {
  const gameid = useGameSessionStore((state) => state.gameid);
  const username = useGameSessionStore((state) => state.username);
  const role = useGameSessionStore((state) => state.role);
  const players = useGameSessionStore((state) => state.players);

  return (
    <Stack spacing={3} sx={{ py: 6, px: 2, width: "100%", maxWidth: 420, mx: "auto" }}>
      <Typography variant="h5" component="h1" fontWeight={700} color="primary">
        Game lobby
      </Typography>

      <Box
        sx={{
          bgcolor: "action.hover",
          borderRadius: 2,
          px: 2,
          py: 1,
          display: "flex",
          justifyContent: "space-between",
        }}
      >
        <Typography variant="body2">
          Code <strong>{gameid}</strong>
        </Typography>
        <Typography variant="body2">
          {role === "host" ? (
            "You are hosting"
          ) : (
            <>
              You are <strong>{username}</strong>
            </>
          )}
        </Typography>
      </Box>

      <Box>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>
          Players
        </Typography>
        <List disablePadding>
          {players.map((player) => (
            <ListItem
              key={player}
              disableGutters
              sx={{ border: 1, borderColor: "divider", borderRadius: 2, mb: 1 }}
            >
              <ListItemAvatar>
                <Avatar>{player.charAt(0).toUpperCase()}</Avatar>
              </ListItemAvatar>
              <ListItemText
                primary={player === username ? `${player} (You)` : player}
              />
            </ListItem>
          ))}
        </List>
      </Box>

      <Typography variant="body2" color="text.secondary" textAlign="center">
        Waiting for the host to start...
      </Typography>
    </Stack>
  );
}
