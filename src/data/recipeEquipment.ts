import { BOWL_IDS } from "./storeItems";

export interface EquipmentNeed {
  name: string;
  // Any one of these tools will do.
  toolIds: string[];
}

// Tools a recipe can't be made without, by recipe id (equipment spec). A
// recipe without an entry shows no equipment list on the Recipe tab.
export const RECIPE_EQUIPMENT: Partial<Record<string, EquipmentNeed[]>> = {
  "yule-log": [
    { name: "Station", toolIds: ["station"] },
    { name: "Bowl (any size)", toolIds: BOWL_IDS },
    { name: "Whisk", toolIds: ["whisk"] },
    { name: "Baking Pan", toolIds: ["baking-pan"] },
  ],
};
