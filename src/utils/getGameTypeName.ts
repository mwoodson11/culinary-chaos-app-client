import { GAME_TYPE_OPTIONS, type GameType } from "../types/game";

export function getGameTypeName(gameType: GameType | null): string {
  if (!gameType) return "";
  return GAME_TYPE_OPTIONS.find((option) => option.value === gameType)?.name ?? "";
}
