import type { Ingredient } from "../types/game";

export const RECIPE_INGREDIENTS: Record<string, Ingredient[]> = {
  // Baking Game
  "layer-cake": [
    { id: "flour", name: "Flour", quantity: "2 cups all-purpose" },
    { id: "sugar", name: "Sugar", quantity: "1½ cups granulated" },
    { id: "eggs", name: "Eggs", quantity: "3 large eggs" },
    { id: "butter", name: "Butter", quantity: "¾ cup unsalted, softened" },
    { id: "vanilla-extract", name: "Vanilla Extract", quantity: "2 tsp" },
    { id: "baking-powder", name: "Baking Powder", quantity: "2½ tsp" },
    { id: "milk", name: "Milk", quantity: "1 cup whole" },
    { id: "frosting", name: "Frosting", quantity: "2 cups, for layering" },
  ],
  "gingerbread-house": [
    { id: "flour", name: "Flour", quantity: "5 cups all-purpose" },
    { id: "ginger", name: "Ginger", quantity: "2 tbsp ground" },
    { id: "molasses", name: "Molasses", quantity: "1 cup" },
    { id: "brown-sugar", name: "Brown Sugar", quantity: "1 cup packed" },
    { id: "butter", name: "Butter", quantity: "¾ cup unsalted, softened" },
    { id: "eggs", name: "Eggs", quantity: "1 large egg" },
    { id: "royal-icing", name: "Royal Icing", quantity: "2 cups, for assembly" },
  ],
  cheesecake: [
    { id: "cream-cheese", name: "Cream Cheese", quantity: "24 oz, softened" },
    { id: "sugar", name: "Sugar", quantity: "1 cup granulated" },
    { id: "eggs", name: "Eggs", quantity: "3 large eggs" },
    { id: "graham-crackers", name: "Graham Crackers", quantity: "1½ cups crushed" },
    { id: "butter", name: "Butter", quantity: "6 tbsp melted" },
    { id: "vanilla-extract", name: "Vanilla Extract", quantity: "1 tsp" },
    { id: "sour-cream", name: "Sour Cream", quantity: "½ cup" },
  ],
  "macaron-tower": [
    { id: "almond-flour", name: "Almond Flour", quantity: "1¾ cups" },
    { id: "powdered-sugar", name: "Powdered Sugar", quantity: "1½ cups" },
    { id: "egg-whites", name: "Egg Whites", quantity: "3 large, room temp" },
    { id: "granulated-sugar", name: "Granulated Sugar", quantity: "¼ cup" },
    { id: "food-coloring", name: "Food Coloring", quantity: "a few drops" },
  ],
  // One cake in a 12×17-inch pan. Its method is in recipeSteps.ts.
  "yule-log": [
    { id: "cake-flour", name: "Cake Flour", quantity: "1⅓ cups" },
    { id: "cocoa-powder", name: "Cocoa Powder", quantity: "6 tbsp unsweetened (2 sponge, 3 dusting, 1 filling)" },
    { id: "baking-powder", name: "Baking Powder", quantity: "1 tsp" },
    { id: "salt", name: "Salt", quantity: "½ tsp" },
    { id: "eggs", name: "Eggs", quantity: "6 large, separated" },
    { id: "sugar", name: "Sugar", quantity: "1 cup granulated" },
    { id: "vegetable-oil", name: "Vegetable Oil", quantity: "2 tbsp" },
    { id: "vanilla-extract", name: "Vanilla Extract", quantity: "1½ tsp" },
    { id: "heavy-cream", name: "Heavy Cream", quantity: "2¼ cups cold (1½ filling, ¾ ganache)" },
    { id: "powdered-sugar", name: "Powdered Sugar", quantity: "¼ cup" },
    { id: "semisweet-chocolate", name: "Semi-Sweet Chocolate", quantity: "6 oz, finely chopped" },
  ],
  "creme-brulee": [
    { id: "heavy-cream", name: "Heavy Cream", quantity: "2 cups" },
    { id: "egg-yolks", name: "Egg Yolks", quantity: "5 large" },
    { id: "sugar", name: "Sugar", quantity: "½ cup, plus more for topping" },
    { id: "vanilla-bean", name: "Vanilla Bean", quantity: "1 pod, scraped" },
  ],

  // Mixing Game
  cosmopolitan: [
    { id: "vodka", name: "Vodka", quantity: "1½ oz" },
    { id: "triple-sec", name: "Triple Sec", quantity: "1 oz" },
    { id: "cranberry-juice", name: "Cranberry Juice", quantity: "¾ oz" },
    { id: "lime-juice", name: "Lime Juice", quantity: "½ oz fresh" },
  ],
  margarita: [
    { id: "tequila", name: "Tequila", quantity: "2 oz" },
    { id: "triple-sec", name: "Triple Sec", quantity: "1 oz" },
    { id: "lime-juice", name: "Lime Juice", quantity: "1 oz fresh" },
    { id: "salt", name: "Salt", quantity: "for the rim" },
  ],
  mojito: [
    { id: "white-rum", name: "White Rum", quantity: "2 oz" },
    { id: "lime", name: "Lime", quantity: "½, cut into wedges" },
    { id: "mint-leaves", name: "Mint Leaves", quantity: "8–10 leaves" },
    { id: "sugar", name: "Sugar", quantity: "2 tsp" },
    { id: "soda-water", name: "Soda Water", quantity: "top off" },
  ],
  "old-fashioned": [
    { id: "bourbon", name: "Bourbon", quantity: "2 oz" },
    { id: "sugar-cube", name: "Sugar Cube", quantity: "1" },
    { id: "angostura-bitters", name: "Angostura Bitters", quantity: "2 dashes" },
    { id: "orange-peel", name: "Orange Peel", quantity: "1 twist" },
  ],
  "pina-colada": [
    { id: "white-rum", name: "White Rum", quantity: "2 oz" },
    { id: "coconut-cream", name: "Coconut Cream", quantity: "1 oz" },
    { id: "pineapple-juice", name: "Pineapple Juice", quantity: "3 oz" },
  ],
  negroni: [
    { id: "gin", name: "Gin", quantity: "1 oz" },
    { id: "campari", name: "Campari", quantity: "1 oz" },
    { id: "sweet-vermouth", name: "Sweet Vermouth", quantity: "1 oz" },
  ],

  // Design Game (cookie shapes to decorate) — base dough quantities are kept
  // consistent across shapes so aggregating ingredients across a multi-shape
  // selection never has to pick between two different amounts for the same
  // ingredient id (see getRequiredIngredients's dedup).
  snowman: [
    { id: "flour", name: "Flour", quantity: "2½ cups all-purpose" },
    { id: "sugar", name: "Sugar", quantity: "1 cup granulated" },
    { id: "butter", name: "Butter", quantity: "1 cup unsalted, softened" },
    { id: "eggs", name: "Eggs", quantity: "1 large egg" },
    { id: "royal-icing", name: "Royal Icing", quantity: "1 cup, for decorating" },
    { id: "food-coloring", name: "Food Coloring", quantity: "a few drops" },
  ],
  "christmas-tree": [
    { id: "flour", name: "Flour", quantity: "2½ cups all-purpose" },
    { id: "sugar", name: "Sugar", quantity: "1 cup granulated" },
    { id: "butter", name: "Butter", quantity: "1 cup unsalted, softened" },
    { id: "eggs", name: "Eggs", quantity: "1 large egg" },
    { id: "green-icing", name: "Green Icing", quantity: "1 cup" },
    { id: "sprinkles", name: "Sprinkles", quantity: "2 tbsp" },
  ],
  "3d-christmas-tree": [
    { id: "flour", name: "Flour", quantity: "2½ cups all-purpose" },
    { id: "sugar", name: "Sugar", quantity: "1 cup granulated" },
    { id: "butter", name: "Butter", quantity: "1 cup unsalted, softened" },
    { id: "eggs", name: "Eggs", quantity: "1 large egg" },
    { id: "green-icing", name: "Green Icing", quantity: "1 cup" },
    { id: "edible-glitter", name: "Edible Glitter", quantity: "1 tsp" },
  ],
  santa: [
    { id: "flour", name: "Flour", quantity: "2½ cups all-purpose" },
    { id: "sugar", name: "Sugar", quantity: "1 cup granulated" },
    { id: "butter", name: "Butter", quantity: "1 cup unsalted, softened" },
    { id: "eggs", name: "Eggs", quantity: "1 large egg" },
    { id: "red-icing", name: "Red Icing", quantity: "½ cup" },
    { id: "white-icing", name: "White Icing", quantity: "½ cup" },
  ],
  reindeer: [
    { id: "flour", name: "Flour", quantity: "2½ cups all-purpose" },
    { id: "sugar", name: "Sugar", quantity: "1 cup granulated" },
    { id: "butter", name: "Butter", quantity: "1 cup unsalted, softened" },
    { id: "eggs", name: "Eggs", quantity: "1 large egg" },
    { id: "brown-icing", name: "Brown Icing", quantity: "1 cup" },
    { id: "mini-pretzels", name: "Mini Pretzels", quantity: "2, for antlers" },
  ],
  "gingerbread-man": [
    { id: "flour", name: "Flour", quantity: "3 cups all-purpose" },
    { id: "ginger", name: "Ginger", quantity: "1 tbsp ground" },
    { id: "molasses", name: "Molasses", quantity: "⅓ cup" },
    { id: "brown-sugar", name: "Brown Sugar", quantity: "½ cup packed" },
    { id: "butter", name: "Butter", quantity: "½ cup unsalted, softened" },
    { id: "royal-icing", name: "Royal Icing", quantity: "1 cup, for decorating" },
  ],
  star: [
    { id: "flour", name: "Flour", quantity: "2½ cups all-purpose" },
    { id: "sugar", name: "Sugar", quantity: "1 cup granulated" },
    { id: "butter", name: "Butter", quantity: "1 cup unsalted, softened" },
    { id: "eggs", name: "Eggs", quantity: "1 large egg" },
    { id: "yellow-icing", name: "Yellow Icing", quantity: "1 cup" },
    { id: "edible-glitter", name: "Edible Glitter", quantity: "1 tsp" },
  ],
  ornament: [
    { id: "flour", name: "Flour", quantity: "2½ cups all-purpose" },
    { id: "sugar", name: "Sugar", quantity: "1 cup granulated" },
    { id: "butter", name: "Butter", quantity: "1 cup unsalted, softened" },
    { id: "eggs", name: "Eggs", quantity: "1 large egg" },
    { id: "royal-icing", name: "Royal Icing", quantity: "1 cup" },
    { id: "sprinkles", name: "Sprinkles", quantity: "2 tbsp" },
  ],
  snowflake: [
    { id: "flour", name: "Flour", quantity: "2½ cups all-purpose" },
    { id: "sugar", name: "Sugar", quantity: "1 cup granulated" },
    { id: "butter", name: "Butter", quantity: "1 cup unsalted, softened" },
    { id: "eggs", name: "Eggs", quantity: "1 large egg" },
    { id: "white-icing", name: "White Icing", quantity: "1 cup" },
    { id: "edible-glitter", name: "Edible Glitter", quantity: "1 tsp" },
  ],
};
