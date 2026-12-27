import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import LockIcon from "@mui/icons-material/Lock";
import { Box, Button, Card, Typography } from "@mui/material";
import { DESIGN_PRICE } from "../data/designSteps";
import { getRecipeImage } from "../data/recipes";
import { useHagglerPrice } from "../hooks/useHagglerPrice";
import { useGameSessionStore } from "../store/gameSessionStore";
import type { RecipeOption } from "../types/game";
import Price from "./Price";

function DesignCard({ recipe, index }: { recipe: RecipeOption; index: number }) {
  const points = useGameSessionStore((state) => state.points);
  const unlocked = useGameSessionStore((state) =>
    state.unlocks.designs.includes(recipe.id),
  );
  const purchaseDesign = useGameSessionStore((state) => state.purchaseDesign);
  const price = useHagglerPrice()(DESIGN_PRICE);

  return (
    <Card variant="outlined">
      <Box
        sx={{
          aspectRatio: "1 / 1",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: unlocked ? "transparent" : "action.hover",
        }}
      >
        {unlocked ? (
          <Box
            component="img"
            src={getRecipeImage("design", recipe.id)}
            alt={recipe.name}
            sx={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          />
        ) : (
          <LockIcon color="disabled" sx={{ fontSize: 40 }} />
        )}
      </Box>
      <Box sx={{ p: 1.5 }}>
        <Typography variant="body2" fontWeight={700}>
          {unlocked ? recipe.name : `Design #${index + 1}`}
        </Typography>
        {unlocked ? (
          <Typography
            variant="body2"
            color="success.main"
            sx={{ display: "flex", alignItems: "center", gap: 0.5, mt: 0.5 }}
          >
            <CheckCircleIcon fontSize="small" /> Unlocked
          </Typography>
        ) : (
          <Button
            variant="contained"
            size="small"
            fullWidth
            disabled={points < price}
            onClick={() => purchaseDesign(recipe.id)}
            sx={{ mt: 1 }}
          >
            Unlock (<Price full={DESIGN_PRICE} price={price} />)
          </Button>
        )}
      </Box>
    </Card>
  );
}

export default function DesignsTab() {
  const selectedRecipe = useGameSessionStore((state) => state.selectedRecipe);
  const price = useHagglerPrice()(DESIGN_PRICE);

  return (
    <Box sx={{ textAlign: "left" }}>
      <Typography variant="h6" component="h2" fontWeight={700}>
        Cookie designs
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Unlock designs to view decorating examples. Each costs{" "}
        <Price full={DESIGN_PRICE} price={price} /> points.
      </Typography>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(2, 1fr)",
          gap: 1.5,
        }}
      >
        {selectedRecipe.map((recipe, index) => (
          <DesignCard key={recipe.id} recipe={recipe} index={index} />
        ))}
      </Box>
    </Box>
  );
}
