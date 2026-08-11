import CookieIcon from "@mui/icons-material/Cookie";
import GroupsIcon from "@mui/icons-material/Groups";
import SportsEsportsIcon from "@mui/icons-material/SportsEsports";
import { Box, Button, Card, CardActionArea, Stack, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";

export default function HomeView() {
  const navigate = useNavigate();

  return (
    <Stack alignItems="center" spacing={3} sx={{ py: 8, px: 2 }}>
      <Box
        sx={{
          width: 64,
          height: 64,
          borderRadius: 2,
          bgcolor: "primary.main",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <CookieIcon sx={{ color: "primary.contrastText", fontSize: 32 }} />
      </Box>

      <Typography variant="h4" component="h1" fontWeight={700} color="primary">
        Culinary Chaos
      </Typography>
      <Typography
        variant="body1"
        color="text.secondary"
        textAlign="center"
        sx={{ maxWidth: 420 }}
      >
        A real-time multiplayer cooking showdown. Host a new game on this
        screen or join one with a code.
      </Typography>

      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={2}
        sx={{ width: "100%", maxWidth: 480 }}
      >
        <Card variant="outlined" sx={{ flex: 1 }}>
          <CardActionArea
            onClick={() => navigate("/create")}
            sx={{ p: 3, textAlign: "center" }}
          >
            <SportsEsportsIcon color="primary" sx={{ fontSize: 32, mb: 1 }} />
            <Typography variant="subtitle1" fontWeight={700}>
              Choose Game
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Host a new match
            </Typography>
          </CardActionArea>
        </Card>

        <Card variant="outlined" sx={{ flex: 1 }}>
          <CardActionArea
            onClick={() => navigate("/join")}
            sx={{ p: 3, textAlign: "center" }}
          >
            <GroupsIcon color="primary" sx={{ fontSize: 32, mb: 1 }} />
            <Typography variant="subtitle1" fontWeight={700}>
              Join Game
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Enter a game code
            </Typography>
          </CardActionArea>
        </Card>
      </Stack>

      {import.meta.env.DEV && (
        <Button
          size="small"
          color="inherit"
          onClick={() => navigate("/dev")}
          sx={{ mt: 2, textTransform: "none" }}
        >
          🛠️ Dev: preview game screens
        </Button>
      )}
    </Stack>
  );
}
