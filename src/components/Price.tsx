import { Box } from "@mui/material";

const VISUALLY_HIDDEN = {
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
} as const;

// A price, with the full one crossed out next to it when it's discounted.
export default function Price({ full, price }: { full: number; price: number }) {
  if (price === full) return <>{full}</>;
  return (
    <>
      {price}{" "}
      <Box component="s" sx={{ position: "relative", fontWeight: 400 }}>
        <Box component="span" sx={VISUALLY_HIDDEN}>
          full price
        </Box>{" "}
        {full}
      </Box>
    </>
  );
}
