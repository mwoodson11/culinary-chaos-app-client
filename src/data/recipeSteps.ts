// How to make each recipe, by recipe id. A recipe without an entry shows no
// steps on the Recipe tab. (Design Game shapes share DESIGN_GAME_STEPS.)
export const RECIPE_STEPS: Partial<Record<string, string[]>> = {
  // Amounts and times follow a What's For Tea video. It gives no pan size, so
  // 10×15 inches is our choice for a 4-egg sponge.
  "yule-log": [
    "Heat the oven to 400°F (200°C). Brush a 10×15-inch pan with the melted butter and line it with parchment, snipping the corners to fit.",
    "Whisk the egg whites and salt until stiff. That takes 5–10 minutes by hand.",
    "Whisk in the sugar until glossy, about 1 minute, then the egg yolks until just combined.",
    "Sift in the cocoa, flour, and baking powder. Fold in gently with a large metal spoon to keep the air in.",
    "Spread evenly in the pan and bake on the top rack for about 10 minutes, until springy.",
    "Dust a larger sheet of parchment with about half the powdered sugar. Turn the hot cake out onto it and peel off the old parchment.",
    "Gently roll the cake up while it's warm. Leave it until almost completely cool, 15–20 minutes.",
    "Whip 1 cup (250ml) cream until thick and spreadable, 3–5 minutes by hand.",
    "Gently unroll the cake, spread the cream to the edges, and roll it back up without the parchment. Trim the ends.",
    "Heat the other 1 cup (250ml) cream until it boils. Pour it over the chocolate, wait 1 minute, and whisk smooth. It thickens as it stands.",
    "Cover the whole log with the ganache, ends included. Chill for 5 minutes.",
    "Drag a fork through the ganache to look like bark.",
    "Dust with the rest of the powdered sugar, decorate, and chill for 10 minutes.",
  ],
};
