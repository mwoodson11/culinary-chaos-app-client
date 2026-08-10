// Design Game recipes are all cut-out sugar cookie shapes sharing the same
// base dough, decorated differently — so one shared steps list covers them.
export const DESIGN_GAME_STEPS: string[] = [
  "Cream softened butter with sugar.",
  "Beat in the egg and vanilla extract.",
  "Whisk dry ingredients in a separate bowl.",
  "Add dry to wet and mix just until a soft dough forms.",
  "Roll between parchment to ~¼ inch thick.",
  "Cut shapes and place on lined baking sheets.",
  "Bake at 350°F (175°C) for 8–10 minutes, then cool before icing.",
];

export const ICING_PRICE = 100;
export const ICING_TYPES = ["Royal", "Glaze", "Buttercream"];

// Each selected shape must be purchased individually before its reference
// image is revealed — see RecipeTab and gameSessionStore's purchaseDesign.
export const DESIGN_PRICE = 100;
