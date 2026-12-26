import { Avatar, Box, Paper, Stack, Typography, alpha } from "@mui/material";
import { STAT_DEFINITIONS } from "../../data/gameStats";
import type { PlayerResult } from "../../types/game";
import { TONE_COLOR } from "./statTone";

interface StatCardProps {
  player: PlayerResult;
  // Replaces the avatar + name heading (the player's own "Your game stats").
  title?: string;
}

export default function StatCard({ player, title }: StatCardProps) {
  return (
    <Paper
      component="article"
      variant="outlined"
      aria-label={title ?? `${player.username}'s stats`}
      sx={{ borderRadius: 3, p: 2.5, textAlign: "left" }}
    >
      {title ? (
        <Typography variant="overline" color="text.secondary" fontWeight={700}>
          {title}
        </Typography>
      ) : (
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Avatar sx={{ bgcolor: "action.hover", color: "text.primary", fontWeight: 700 }}>
            {player.username.charAt(0).toUpperCase()}
          </Avatar>
          <Typography variant="subtitle1" fontWeight={700}>
            {player.username}
          </Typography>
        </Stack>
      )}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(3, minmax(0, 1fr))" },
          gap: 1.25,
          mt: 2,
        }}
      >
        {STAT_DEFINITIONS.map((definition) => {
          const Icon = definition.icon;
          const color = TONE_COLOR[definition.tone];
          return (
            <Box key={definition.key} sx={{ bgcolor: "action.hover", borderRadius: 2.5, p: 1.5 }}>
              <Avatar
                variant="rounded"
                sx={{
                  width: 32,
                  height: 32,
                  bgcolor: (theme) => alpha(theme.palette[color].main, 0.15),
                  color: `${color}.main`,
                }}
              >
                <Icon fontSize="small" />
              </Avatar>
              <Typography variant="h6" fontWeight={700} sx={{ fontFamily: "monospace", mt: 1 }}>
                {(player.stats[definition.key] ?? 0).toLocaleString()}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {definition.label}
              </Typography>
            </Box>
          );
        })}
      </Box>
    </Paper>
  );
}
