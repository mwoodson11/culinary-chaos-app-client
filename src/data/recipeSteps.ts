// How to make each recipe, by recipe id. A recipe without an entry shows no
// steps on the Recipe tab. (Design Game shapes share DESIGN_GAME_STEPS.)
export const RECIPE_STEPS: Partial<Record<string, string[]>> = {
  // Amounts and times follow Sally's Baking Addiction's Bûche de Noël, without
  // its decorations: https://sallysbakingaddiction.com/buche-de-noel-yule-log/
  "yule-log": [
    "Heat the oven to 350°F (175°C). Grease a 12×17-inch pan, line it with parchment, and grease the parchment.",
    "Whisk the cake flour, 2 tbsp cocoa, the baking powder, and the salt.",
    "Beat the egg whites with ½ cup sugar to stiff peaks, 4–5 minutes. Move them to another bowl.",
    "Beat the egg yolks, the other ½ cup sugar, the oil, and the vanilla until thick and pale, 3–4 minutes.",
    "Gently mix in the egg whites in two parts, then the flour mixture in two parts. Stop as soon as it's combined.",
    "Spread in the pan and bake 15–16 minutes, until the top springs back.",
    "Sift 3 tbsp cocoa over a kitchen towel. Turn the hot cake out onto it and peel off the parchment.",
    "Roll the cake up in the towel from a short end while it's hot. Cool completely, about 3 hours.",
    "Whip 1½ cups cream with the powdered sugar and 1 tbsp cocoa to medium-stiff peaks, 2–3 minutes.",
    "Slowly unroll the cake, spread the cream to ½ inch from the edges, and roll it up without the towel. Chill at least 30 minutes.",
    "Heat ¾ cup cream until it just simmers. Pour over the chocolate, wait 2–3 minutes, and stir smooth. Chill 30–60 minutes to thicken.",
    "Cut a 3–4 inch piece off one end at an angle and set it against the side as a branch.",
    "Spread the ganache over the log and drag a fork through it for bark. Keep the cake in the fridge.",
  ],
};
