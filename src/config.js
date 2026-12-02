import { GAME_CONFIG } from './data/dataLoader.js';

export const CONFIG = GAME_CONFIG.constants;
export const XP_FORMULA = GAME_CONFIG.xpFormula;
export const TENT_LEVELS = GAME_CONFIG.tentLevels;

function buildStationLevels(labelPrefix) {
  return GAME_CONFIG.stationUpgradeCosts.map((cost, idx) => ({
    level: idx + 1,
    label: `${labelPrefix} (Lv.${idx + 1})`,
    cost
  }));
}

export const STATION_LEVELS = {
  craft: buildStationLevels('Crafting Table'),
  stove: buildStationLevels('Stove'),
  anvil: buildStationLevels('Anvil'),
  alchemy_table: buildStationLevels('Alchemy Table'),
  tanning_rack: buildStationLevels('Tanning Rack')
};