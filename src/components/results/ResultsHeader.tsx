import GavelIcon from "@mui/icons-material/Gavel";
import { Chip, Stack, Typography } from "@mui/material";

// The winner is judged in person, so the header never names one.
export default function ResultsHeader() {
  return (
    <Stack spacing={1.5} alignItems="center" sx={{ textAlign: "center" }}>
      <Typography variant="overline" color="text.secondary" sx={{ letterSpacing: 1.5 }}>
        Culinary Chaos
      </Typography>
      <Typography variant="h4" component="h1" fontWeight={700}>
        Game over — game stats
      </Typography>
      <Chip
        variant="outlined"
        icon={<GavelIcon fontSize="small" />}
        label="Awaiting the judge to crown the winner"
      />
    </Stack>
  );
}
