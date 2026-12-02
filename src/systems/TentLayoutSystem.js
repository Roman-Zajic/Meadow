import { TENT_LEVELS, STATION_LEVELS } from '../config.js';
import { rectsOverlap } from '../engine/Collision.js';
import { canCraftFromSources, consumeIngredientFromSources, getAllResourceSources } from './InventorySystem.js';

const STATION_LEVEL_KEYS = {
  craft: 'craftingTableLevel',
  stove: 'stoveLevel',
  anvil: 'anvilLevel',
  alchemy_table: 'alchemyTableLevel',
  tanning_rack: 'tanningRackLevel'
};

export function getTentDoorTile(tentSize) {
  return { x: Math.floor(tentSize.w / 2), y: tentSize.h - 1 };
}

export function isPlacementValid(state, objW, objH, gx, gy, ignoreId = null) {
  const { w: tw, h: th } = state.tentSize;
  if (gx < 0 || gy < 0 || gx + objW > tw || gy + objH > th) return false;

  const candidate = { x: gx, y: gy, w: objW, h: objH };
  const door = getTentDoorTile(state.tentSize);
  if (rectsOverlap(candidate, { x: door.x, y: door.y, w: 1, h: 1 }, 0)) return false;

  for (const obj of state.tentObjects) {
    if (obj.id === ignoreId) continue;
    if (rectsOverlap(candidate, { x: obj.x, y: obj.y, w: obj.w, h: obj.h }, 0)) return false;
  }

  const pBox = { x: state.player.x - 0.25, y: state.player.y - 0.25, w: 0.5, h: 0.5 };
  return !rectsOverlap(candidate, pBox, 0);
}

export function getNextTentUpgrade(state) {
  return TENT_LEVELS.find((lvl) => lvl.level === state.tentLevel + 1) || null;
}

export function upgradeTent(state) {
  const next = getNextTentUpgrade(state);
  if (!next) return false;

  const sources = getAllResourceSources(state);
  if (!canCraftFromSources(sources, next.cost)) return false;
  for (const ing of next.cost) consumeIngredientFromSources(sources, ing);

  state.tentLevel = next.level;
  state.tentSize = { w: next.w, h: next.h };
  return true;
}

export function getNextStationUpgrade(state, stationType) {
  const levels = STATION_LEVELS[stationType];
  const key = STATION_LEVEL_KEYS[stationType];
  if (!levels || !key) return null;
  return levels.find((lvl) => lvl.level === (state[key] || 1) + 1) || null;
}

export function upgradeStation(state, stationType) {
  const next = getNextStationUpgrade(state, stationType);
  const key = STATION_LEVEL_KEYS[stationType];
  if (!next || !key) return false;

  const sources = getAllResourceSources(state);
  if (!canCraftFromSources(sources, next.cost)) return false;
  for (const ing of next.cost) consumeIngredientFromSources(sources, ing);

  state[key] = next.level;
  return true;
}