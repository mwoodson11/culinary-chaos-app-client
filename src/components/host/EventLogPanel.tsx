import { Box, Divider, Paper, Stack, Typography } from "@mui/material";
import { useGameSessionStore } from "../../store/gameSessionStore";
import { eventCategoryColor } from "../../utils/eventCategoryColor";

function formatTimeOfDay(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export default function EventLogPanel() {
  const eventLog = useGameSessionStore((state) => state.eventLog);
  const newestFirst = [...eventLog].reverse();

  return (
    <Paper
      component="section"
      aria-label="Event log"
      variant="outlined"
      sx={{ borderRadius: 3, overflow: "hidden", textAlign: "left" }}
    >
      <Box sx={{ px: 2.5, py: 2 }}>
        <Typography variant="h6" component="h2" fontWeight={700}>
          Event log
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Live player activity
        </Typography>
      </Box>
      <Divider />
      {/* Focusable so a long log can be scrolled with the keyboard. */}
      <Box
        role="group"
        aria-label="Event log entries"
        tabIndex={0}
        sx={{ maxHeight: { md: "70vh" }, overflowY: "auto", px: 2.5, py: 2 }}
      >
        {newestFirst.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No activity yet.
          </Typography>
        ) : (
          <Stack component="ul" spacing={2} sx={{ listStyle: "none", m: 0, p: 0 }}>
            {newestFirst.map((entry) => (
              <Stack component="li" key={entry.id} direction="row" spacing={1.5}>
                <Box
                  data-testid="event-marker"
                  data-category={entry.category}
                  sx={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    bgcolor: eventCategoryColor(entry.category),
                    mt: 0.75,
                    flexShrink: 0,
                  }}
                />
                <Box>
                  <Typography variant="body2">{entry.message}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {formatTimeOfDay(entry.timestamp)}
                  </Typography>
                </Box>
              </Stack>
            ))}
          </Stack>
        )}
      </Box>
    </Paper>
  );
}
