import { Avatar, Box, Paper, Typography, alpha } from "@mui/material";
import { STAT_DEFINITIONS } from "../../data/gameStats";
import type { PlayerResult } from "../../types/game";
import { computeHighlights } from "../../utils/computeHighlights";
import { TONE_COLOR } from "./statTone";

export default function HighlightsRow({ players }: { players: PlayerResult[] }) {
  const highlights = computeHighlights(players, STAT_DEFINITIONS);

  return (
    <Box
      component="section"
      aria-label="Highlights"
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))", md: "repeat(3, minmax(0, 1fr))" },
        gap: 1.5,
      }}
    >
      {highlights.map(({ definition, value, usernames }) => {
        const Icon = definition.icon;
        const color = TONE_COLOR[definition.tone];
        const nobody = usernames.length === 0;
        return (
          <Paper
            key={definition.key}
            variant="outlined"
            data-testid={`highlight-${definition.key}`}
            sx={{ display: "flex", alignItems: "center", gap: 1.5, p: 1.5, borderRadius: 3, textAlign: "left" }}
          >
            <Avatar
              variant="rounded"
              sx={{ bgcolor: (theme) => alpha(theme.palette[color].main, 0.15), color: `${color}.main` }}
            >
              <Icon fontSize="small" />
            </Avatar>
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography variant="caption" color="text.secondary" display="block">
                {definition.highlightLabel}
              </Typography>
              <Typography variant="body2" fontWeight={700} noWrap={false}>
                {nobody ? "No one" : usernames.join(", ")}
              </Typography>
            </Box>
            {!nobody && (
              <Typography variant="body1" fontWeight={700} sx={{ fontFamily: "monospace" }}>
                {value.toLocaleString()}
              </Typography>
            )}
          </Paper>
        );
      })}
    </Box>
  );
}
