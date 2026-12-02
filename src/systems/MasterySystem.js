import { MASTERY_DATA } from '../data/dataLoader.js';
import { ITEMS, TOOLS_BY_SKILL } from '../data/items.js';
import { SKILLS, SKILL_ORDER } from '../data/skills.js';
import { addItem, getInventoryCapacity, resizeInventory } from './InventorySystem.js';

const TOOL_SKILLS = Object.keys(TOOLS_BY_SKILL);

export const BONUS_CHANCE_PERKS = MASTERY_DATA.bonusChancePerks;

export function getPermLevelCost(currentPerm = 0) {
  return MASTERY_DATA.permLevelBaseCost + currentPerm * MASTERY_DATA.permLevelStepCost;
}

export function getStartToolCost(quality) {
  return Math.pow(MASTERY_DATA.toolCostBase, quality - 1);
}

export function getStartBagCost(quality) {
  return Math.pow(MASTERY_DATA.bagCostBase, quality);
}

export function getStartStationCost(tier) {
  return Math.pow(MASTERY_DATA.stationCostBase, tier - 1);
}

export function getStartCraftingTableCost(tier) {
  return Math.pow(MASTERY_DATA.toolCostBase, tier - 1);
}

export function createInitialMastery() {
  const points = {};
  const earned = {};
  const permLevels = {};
  const bonusChances = {};
  for (const k of SKILL_ORDER) {
    points[k] = 0;
    earned[k] = 0;
    permLevels[k] = 0;
    bonusChances[k] = {};
  }

  const startTools = {};
  for (const k of TOOL_SKILLS) startTools[k] = 1;

  const mastery = {
    points,
    earned,
    permLevels,
    bonusChances,
    startTools,
    startBagTier: 0,
    startCraftingTableTier: 1
  };

  for (const cfg of Object.values(MASTERY_DATA.skillUnlocks)) {
    mastery[cfg.unlockKey] = false;
  }
  for (const cfg of Object.values(MASTERY_DATA.stations)) {
    mastery[cfg.tierKey] = 0;
  }
  return mastery;
}

export function normalizeMastery(raw) {
  const base = createInitialMastery();
  if (!raw || typeof raw !== 'object') return base;

  for (const k of SKILL_ORDER) {
    base.points[k] = Number(raw.points?.[k]) || 0;
    base.earned[k] = Number(raw.earned?.[k]) || 0;
    base.permLevels[k] = Number(raw.permLevels?.[k]) || 0;
    if (raw.bonusChances?.[k] && typeof raw.bonusChances[k] === 'object') {
      base.bonusChances[k] = { ...raw.bonusChances[k] };
    }
  }
  for (const k of TOOL_SKILLS) {
    base.startTools[k] = Math.max(1, Math.min(10, Number(raw.startTools?.[k]) || 1));
  }
  base.startBagTier = Math.max(0, Math.min(10, Number(raw.startBagTier) || 0));
  base.startCraftingTableTier = Math.max(1, Math.min(10, Number(raw.startCraftingTableTier) || 1));

  for (const [skillId, cfg] of Object.entries(MASTERY_DATA.skillUnlocks)) {
    const stationCfg = MASTERY_DATA.stations[skillId];
    if (stationCfg) {
      base[stationCfg.tierKey] = Math.max(0, Math.min(10, Number(raw[stationCfg.tierKey]) || 0));
    }
    base[cfg.unlockKey] = Boolean(
      raw[cfg.unlockKey] ||
      (stationCfg && base[stationCfg.tierKey] > 0) ||
      base.points[skillId] > 0 ||
      base.earned[skillId] > 0 ||
      base.permLevels[skillId] > 0
    );
  }
  return base;
}

export function isSkillUnlocked(state, skillId) {
  if (SKILLS[skillId]?.unlockedByDefault) return true;
  const unlockCfg = MASTERY_DATA.skillUnlocks[skillId];
  if (!unlockCfg) return true;
  return Boolean(state.mastery?.[unlockCfg.unlockKey]);
}

export function canUnlockSkill(state, skillId) {
  const cfg = MASTERY_DATA.skillUnlocks[skillId];
  if (!cfg || isSkillUnlocked(state, skillId)) return false;
  if (cfg.requires && !isSkillUnlocked(state, cfg.requires)) return false;
  return Object.entries(cfg.costs).every(([k, amt]) => (state.mastery?.points?.[k] ?? 0) >= amt);
}

export function buyUnlockSkill(state, skillId) {
  if (!state.mastery) state.mastery = createInitialMastery();
  const cfg = MASTERY_DATA.skillUnlocks[skillId];
  if (!cfg) return { ok: false, reason: 'invalid' };
  if (isSkillUnlocked(state, skillId)) return { ok: false, reason: 'owned' };
  if (cfg.requires && !isSkillUnlocked(state, cfg.requires)) return { ok: false, reason: 'requires' };

  const canAfford = Object.entries(cfg.costs).every(([k, amt]) => (state.mastery.points[k] ?? 0) >= amt);
  if (!canAfford) return { ok: false, reason: 'points' };

  for (const [k, amt] of Object.entries(cfg.costs)) {
    state.mastery.points[k] -= amt;
  }
  state.mastery[cfg.unlockKey] = true;

  if (cfg.grantTool) {
    const eq = state.equipment || {};
    const hasTool = [eq.rightHand, eq.leftHand, ...(state.inventory || [])].some(
      (s) => s && ITEMS[s.id]?.toolSkill === skillId
    );
    if (!hasTool) addItem(state.inventory, cfg.grantTool, 1, false);
  }
  return { ok: true };
}

export function getEffectiveSkillLevel(state, skillId) {
  return (state.skills?.[skillId]?.level ?? 1) + (state.mastery?.permLevels?.[skillId] ?? 0);
}

export function getTotalPermLevels(state) {
  let sum = 0;
  for (const k of SKILL_ORDER) {
    if (!isSkillUnlocked(state, k)) continue;
    sum += state.mastery?.permLevels?.[k] ?? 0;
  }
  return sum;
}

export function getBonusResourceChance(state, skillId) {
  const owned = state.mastery?.bonusChances?.[skillId] || {};
  return BONUS_CHANCE_PERKS.reduce((total, perk) => (owned[perk.id] ? total + perk.pct : total), 0);
}

export function hasUnspentMasteryPoints(state) {
  return SKILL_ORDER.some((k) => (state.mastery?.points?.[k] ?? 0) > 0);
}

export function getRoundMasteryGain(state) {
  const gains = {};
  for (const k of SKILL_ORDER) {
    gains[k] = isSkillUnlocked(state, k) ? Math.floor(getEffectiveSkillLevel(state, k) / 10) : 0;
  }
  return gains;
}

export function grantRoundMasteryPoints(state) {
  if (!state.mastery) state.mastery = createInitialMastery();
  const gains = getRoundMasteryGain(state);
  for (const k of SKILL_ORDER) {
    state.mastery.points[k] += gains[k];
    state.mastery.earned[k] += gains[k];
  }
  return gains;
}

export function buyPermLevel(state, skillId) {
  if (!state.mastery) state.mastery = createInitialMastery();
  const currentPerm = state.mastery.permLevels[skillId] ?? 0;
  const cost = getPermLevelCost(currentPerm);
  if ((state.mastery.points[skillId] ?? 0) < cost) return { ok: false, reason: 'points' };
  state.mastery.points[skillId] -= cost;
  state.mastery.permLevels[skillId] = currentPerm + 1;
  return { ok: true, newPerm: state.mastery.permLevels[skillId] };
}

export function buyBonusChance(state, skillId, perkId) {
  if (!state.mastery) state.mastery = createInitialMastery();
  const perk = BONUS_CHANCE_PERKS.find((p) => p.id === perkId);
  if (!perk) return { ok: false, reason: 'invalid' };
  if (state.mastery.bonusChances[skillId]?.[perkId]) return { ok: false, reason: 'owned' };
  if ((state.mastery.points[skillId] ?? 0) < perk.cost) return { ok: false, reason: 'points' };

  state.mastery.points[skillId] -= perk.cost;
  state.mastery.bonusChances[skillId][perkId] = true;
  return { ok: true, perk };
}

function grantOrUpgradeStartingTool(state, skillId, tier) {
  const newTool = TOOLS_BY_SKILL[skillId]?.[tier - 1];
  if (!newTool) return;

  const eq = state.equipment || {};
  const hasEqualOrBetter = [eq.rightHand, eq.leftHand, ...(state.inventory || [])].some((slot) => {
    const def = slot ? ITEMS[slot.id] : null;
    return def && def.toolSkill === skillId && def.toolTier >= tier;
  });
  if (hasEqualOrBetter) return;

  for (const handKey of ['rightHand', 'leftHand']) {
    const def = eq[handKey] ? ITEMS[eq[handKey].id] : null;
    if (def && def.toolSkill === skillId && def.toolTier < tier) {
      eq[handKey] = { id: newTool.id, count: 1 };
      return;
    }
  }

  for (let i = 0; i < state.inventory.length; i++) {
    const def = state.inventory[i] ? ITEMS[state.inventory[i].id] : null;
    if (def && def.toolSkill === skillId && def.toolTier < tier) {
      state.inventory[i] = { id: newTool.id, count: 1 };
      return;
    }
  }

  addItem(state.inventory, newTool.id, 1, false);
}

function equipTopThreeBags(state, bagPool) {
  const eq = state.equipment;
  if (!eq) return;

  const sorted = [...bagPool]
    .filter((b) => b && ITEMS[b.id]?.bagRows)
    .sort((a, b) => {
      const rowsDiff = (ITEMS[b.id]?.bagRows || 0) - (ITEMS[a.id]?.bagRows || 0);
      if (rowsDiff !== 0) return rowsDiff;
      return (b.id === 'backpack_starter' ? 1 : 0) - (a.id === 'backpack_starter' ? 1 : 0);
    });

  eq.bag1 = sorted[0] ? { id: sorted[0].id, count: 1 } : null;
  eq.bag2 = sorted[1] ? { id: sorted[1].id, count: 1 } : null;
  eq.bag3 = sorted[2] ? { id: sorted[2].id, count: 1 } : null;

  state.inventory = resizeInventory(state.inventory, Math.max(4, getInventoryCapacity(eq)));
}

function grantOrUpgradeStartingBag(state, tier) {
  if (tier <= 0 || !state.equipment) return;
  const pool = ['bag1', 'bag2', 'bag3'].map((k) => state.equipment[k]).filter(Boolean);
  for (let t = 1; t <= tier; t++) {
    const bagId = `backpack_${t}`;
    if (!pool.some((b) => b.id === bagId)) pool.push({ id: bagId, count: 1 });
  }
  equipTopThreeBags(state, pool);
}

export function buyStartTool(state, skillId) {
  if (!state.mastery) state.mastery = createInitialMastery();
  const current = state.mastery.startTools[skillId] || 1;
  if (current >= 10) return { ok: false, reason: 'max' };

  const nextTier = current + 1;
  const cost = getStartToolCost(nextTier);
  if ((state.mastery.points[skillId] ?? 0) < cost) return { ok: false, reason: 'points' };

  state.mastery.points[skillId] -= cost;
  state.mastery.startTools[skillId] = nextTier;
  grantOrUpgradeStartingTool(state, skillId, nextTier);
  return { ok: true, tier: nextTier };
}

export function buyStartBag(state) {
  if (!state.mastery) state.mastery = createInitialMastery();
  const current = state.mastery.startBagTier || 0;
  if (current >= 10) return { ok: false, reason: 'max' };

  const nextTier = current + 1;
  const cost = getStartBagCost(nextTier);
  const bagSkills = MASTERY_DATA.bagCostSkills;
  if (!bagSkills.every((k) => (state.mastery.points[k] ?? 0) >= cost)) return { ok: false, reason: 'points' };

  for (const k of bagSkills) state.mastery.points[k] -= cost;
  state.mastery.startBagTier = nextTier;
  grantOrUpgradeStartingBag(state, nextTier);
  return { ok: true, tier: nextTier };
}

export function buyStartCraftingTable(state) {
  if (!state.mastery) state.mastery = createInitialMastery();
  const current = state.mastery.startCraftingTableTier || 1;
  if (current >= 10) return { ok: false, reason: 'max' };

  const nextTier = current + 1;
  const cost = getStartCraftingTableCost(nextTier);
  if ((state.mastery.points.woodcutting ?? 0) < cost || (state.mastery.points.mining ?? 0) < cost) {
    return { ok: false, reason: 'points' };
  }

  state.mastery.points.woodcutting -= cost;
  state.mastery.points.mining -= cost;
  state.mastery.startCraftingTableTier = nextTier;
  state.craftingTableLevel = Math.max(state.craftingTableLevel || 1, nextTier);
  return { ok: true, tier: nextTier };
}

export function buyStartStation(state, skillId) {
  if (!state.mastery) state.mastery = createInitialMastery();
  const cfg = MASTERY_DATA.stations[skillId];
  if (!cfg) return { ok: false, reason: 'invalid' };
  if (!isSkillUnlocked(state, skillId)) return { ok: false, reason: 'locked' };

  const current = state.mastery[cfg.tierKey] || 0;
  if (current >= 10) return { ok: false, reason: 'max' };

  const nextTier = current + 1;
  const cost = getStartStationCost(nextTier);
  if ((state.mastery.points[skillId] ?? 0) < cost) return { ok: false, reason: 'points' };

  state.mastery.points[skillId] -= cost;
  state.mastery[cfg.tierKey] = nextTier;
  state[cfg.levelKey] = Math.max(state[cfg.levelKey] || 1, nextTier);

  const hasStation =
    state.tentObjects?.some((o) => o.type === cfg.itemId) ||
    state.inventory?.some((s) => s && s.id === cfg.itemId);
  if (!hasStation) addItem(state.inventory, cfg.itemId, 1, false);

  return { ok: true, tier: nextTier, label: cfg.label };
}

export function applyStartingMasteryGear(state) {
  const m = state.mastery || createInitialMastery();
  state.craftingTableLevel = Math.max(1, m.startCraftingTableTier || 1);

  state.inventory[0] = { id: TOOLS_BY_SKILL.mining[(m.startTools.mining || 1) - 1].id, count: 1 };
  state.inventory[1] = { id: TOOLS_BY_SKILL.woodcutting[(m.startTools.woodcutting || 1) - 1].id, count: 1 };
  state.inventory[2] = { id: TOOLS_BY_SKILL.fishing[(m.startTools.fishing || 1) - 1].id, count: 1 };

  if (state.equipment) {
    const bagPool = [{ id: 'backpack_starter', count: 1 }];
    for (let t = 1; t <= (m.startBagTier || 0); t++) {
      bagPool.push({ id: `backpack_${t}`, count: 1 });
    }
    equipTopThreeBags(state, bagPool);
  }

  if (isSkillUnlocked(state, 'foraging')) {
    addItem(state.inventory, TOOLS_BY_SKILL.foraging[(m.startTools.foraging || 1) - 1].id, 1, false);
  }

  for (const [skillId, cfg] of Object.entries(MASTERY_DATA.stations)) {
    const tier = m[cfg.tierKey] || 0;
    if (isSkillUnlocked(state, skillId) && tier > 0) {
      state[cfg.levelKey] = tier;
      addItem(state.inventory, cfg.itemId, 1, false);
    }
  }
}