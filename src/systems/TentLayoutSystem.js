import { TENT_LEVELS, CRAFTING_TABLE_LEVELS, STOVE_LEVELS, ANVIL_LEVELS } from '../config.js';
import { rectsOverlap } from '../engine/Collision.js';
import { canCraftFromSources, consumeIngredientFromSources, getAllResourceSources } from './InventorySystem.js';

export function getTentDoorTile(tentSize) {
  return { x: Math.floor(tentSize.w / 2), y: tentSize.h - 1 };
}

export function isPlacementValid(state, objW, objH, gx, gy, ignoreId = null) {
  const { w: tw, h: th } = state.tentSize;
  if (gx < 0 || gy < 0 || gx + objW > tw || gy + objH > th) return false;

  const candidate = { x: gx, y: gy, w: objW, h: objH };

  // Protect the one tile in front of the entrance door
  const door = getTentDoorTile(state.tentSize);
  const doorBox = { x: door.x, y: door.y, w: 1, h: 1 };
  if (rectsOverlap(candidate, doorBox, 0)) return false;

  // Do not overlap other tent furniture
  for (const obj of state.tentObjects) {
    if (obj.id === ignoreId) continue;
    if (rectsOverlap(candidate, { x: obj.x, y: obj.y, w: obj.w, h: obj.h }, 0)) return false;
  }

  // Do not drop directly onto the player
  const pBox = { x: state.player.x - 0.25, y: state.player.y - 0.25, w: 0.5, h: 0.5 };
  if (rectsOverlap(candidate, pBox, 0)) return false;

  return true;
}

export function getNextTentUpgrade(state) {
  return TENT_LEVELS.find((lvl) => lvl.level === state.tentLevel + 1) || null;
}

export function upgradeTent(state) {
  const next = getNextTentUpgrade(state);
  if (!next) return false;

  const sources = getAllResourceSources(state);
  if (!canCraftFromSources(sources, next.cost)) return false;

  for (const ing of next.cost) {
    consumeIngredientFromSources(sources, ing);
  }

  state.tentLevel = next.level;
  state.tentSize = { w: next.w, h: next.h };
  return true;
}

export function getNextCraftingTableUpgrade(state) {
  return CRAFTING_TABLE_LEVELS.find((lvl) => lvl.level === (state.craftingTableLevel || 1) + 1) || null;
}

export function upgradeCraftingTable(state) {
  const next = getNextCraftingTableUpgrade(state);
  if (!next) return false;

  const sources = getAllResourceSources(state);
  if (!canCraftFromSources(sources, next.cost)) return false;

  for (const ing of next.cost) {
    consumeIngredientFromSources(sources, ing);
  }

  state.craftingTableLevel = next.level;
  return true;
}

export function getNextStoveUpgrade(state) {
  return STOVE_LEVELS.find((lvl) => lvl.level === (state.stoveLevel || 1) + 1) || null;
}

export function upgradeStove(state) {
  const next = getNextStoveUpgrade(state);
  if (!next) return false;

  const sources = getAllResourceSources(state);
  if (!canCraftFromSources(sources, next.cost)) return false;

  for (const ing of next.cost) {
    consumeIngredientFromSources(sources, ing);
  }

  state.stoveLevel = next.level;
  return true;
}

export function getNextAnvilUpgrade(state) {
  return ANVIL_LEVELS.find((lvl) => lvl.level === (state.anvilLevel || 1) + 1) || null;
}

export function upgradeAnvil(state) {
  const next = getNextAnvilUpgrade(state);
  if (!next) return false;

  const sources = getAllResourceSources(state);
  if (!canCraftFromSources(sources, next.cost)) return false;

  for (const ing of next.cost) {
    consumeIngredientFromSources(sources, ing);
  }

  state.anvilLevel = next.level;
  return true;
}