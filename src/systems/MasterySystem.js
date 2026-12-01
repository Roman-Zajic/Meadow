import { ITEMS, TOOLS_BY_SKILL } from '../data/items.js';
import { SKILL_ORDER } from '../data/skills.js';
import { addItem, getInventoryCapacity, resizeInventory } from './InventorySystem.js';

export function getPermLevelCost(currentPerm = 0) {
  return currentPerm + 1;
}

export const BONUS_CHANCE_PERKS = [
  { id: 'bonus_5',   pct: 5,   cost: 2 },
  { id: 'bonus_10',  pct: 10,  cost: 5 },
  { id: 'bonus_20',  pct: 20,  cost: 10 },
  { id: 'bonus_50',  pct: 50,  cost: 50 },
  { id: 'bonus_100', pct: 100, cost: 150 }
];

export function getStartToolCost(quality) {
  return Math.pow(2, quality - 1); // Q2 = 2, Q3 = 4, Q4 = 8, ..., Q10 = 512
}

export function getStartBagCost(quality) {
  return Math.pow(2, quality); // Q1 = 2, Q2 = 4, Q3 = 8, ..., Q10 = 1024 (all 3 skills)
}

export function createInitialMastery() {
  return {
    points: { woodcutting: 0, mining: 0, fishing: 0 },
    earned: { woodcutting: 0, mining: 0, fishing: 0 },
    permLevels: { woodcutting: 0, mining: 0, fishing: 0 },
    bonusChances: { woodcutting: {}, mining: {}, fishing: {} },
    startTools: { woodcutting: 1, mining: 1, fishing: 1 },
    startBagTier: 0
  };
}

export function normalizeMastery(raw) {
  const base = createInitialMastery();
  if (!raw || typeof raw !== 'object') return base;

  for (const k of SKILL_ORDER) {
    base.points[k] = Number(raw.points?.[k]) || 0;
    base.earned[k] = Number(raw.earned?.[k]) || 0;
    base.permLevels[k] = Number(raw.permLevels?.[k]) || 0;
    base.startTools[k] = Math.max(1, Math.min(10, Number(raw.startTools?.[k]) || 1));
    if (raw.bonusChances?.[k] && typeof raw.bonusChances[k] === 'object') {
      base.bonusChances[k] = { ...raw.bonusChances[k] };
    }
  }
  base.startBagTier = Math.max(0, Math.min(10, Number(raw.startBagTier) || 0));
  return base;
}

export function getEffectiveSkillLevel(state, skillId) {
  const normal = state.skills?.[skillId]?.level ?? 1;
  const perm = state.mastery?.permLevels?.[skillId] ?? 0;
  return normal + perm;
}

export function getTotalPermLevels(state) {
  let sum = 0;
  for (const k of SKILL_ORDER) {
    sum += state.mastery?.permLevels?.[k] ?? 0;
  }
  return sum;
}

export function getBonusResourceChance(state, skillId) {
  const owned = state.mastery?.bonusChances?.[skillId] || {};
  let total = 0;
  for (const perk of BONUS_CHANCE_PERKS) {
    if (owned[perk.id]) total += perk.pct;
  }
  return total;
}

export function hasUnspentMasteryPoints(state) {
  return SKILL_ORDER.some((k) => (state.mastery?.points?.[k] ?? 0) > 0);
}

export function getRoundMasteryGain(state) {
  const gains = {};
  for (const k of SKILL_ORDER) {
    const effectiveLevel = getEffectiveSkillLevel(state, k);
    gains[k] = Math.floor(effectiveLevel / 10);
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
  if ((state.mastery.points[skillId] ?? 0) < cost) {
    return { ok: false, reason: 'points' };
  }
  state.mastery.points[skillId] -= cost;
  state.mastery.permLevels[skillId] = currentPerm + 1;
  return { ok: true, newPerm: state.mastery.permLevels[skillId] };
}

export function buyBonusChance(state, skillId, perkId) {
  if (!state.mastery) state.mastery = createInitialMastery();
  const perk = BONUS_CHANCE_PERKS.find((p) => p.id === perkId);
  if (!perk) return { ok: false, reason: 'invalid' };
  if (state.mastery.bonusChances[skillId]?.[perkId]) {
    return { ok: false, reason: 'owned' };
  }
  if ((state.mastery.points[skillId] ?? 0) < perk.cost) {
    return { ok: false, reason: 'points' };
  }
  state.mastery.points[skillId] -= perk.cost;
  state.mastery.bonusChances[skillId][perkId] = true;
  return { ok: true, perk };
}

function grantOrUpgradeStartingTool(state, skillId, tier) {
  const newTool = TOOLS_BY_SKILL[skillId]?.[tier - 1];
  if (!newTool) return;

  const eq = state.equipment || {};
  const hasEqualOrBetter =
    [eq.rightHand, eq.leftHand, ...(state.inventory || [])].some((slot) => {
      const def = slot ? ITEMS[slot.id] : null;
      return def && def.toolSkill === skillId && def.toolTier >= tier;
    });
  if (hasEqualOrBetter) return;

  for (const handKey of ['rightHand', 'leftHand']) {
    const slot = eq[handKey];
    const def = slot ? ITEMS[slot.id] : null;
    if (def && def.toolSkill === skillId && def.toolTier < tier) {
      eq[handKey] = { id: newTool.id, count: 1 };
      return;
    }
  }

  for (let i = 0; i < state.inventory.length; i++) {
    const slot = state.inventory[i];
    const def = slot ? ITEMS[slot.id] : null;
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

  const newCap = Math.max(4, getInventoryCapacity(eq));
  state.inventory = resizeInventory(state.inventory, newCap);
}

function grantOrUpgradeStartingBag(state, tier) {
  if (tier <= 0) return;
  const eq = state.equipment;
  if (!eq) return;

  const currentBags = ['bag1', 'bag2', 'bag3'].map((k) => eq[k]).filter(Boolean);
  const pool = [...currentBags];

  for (let t = 1; t <= tier; t++) {
    const bagId = `backpack_${t}`;
    if (!pool.some((b) => b.id === bagId)) {
      pool.push({ id: bagId, count: 1 });
    }
  }

  equipTopThreeBags(state, pool);
}

export function buyStartTool(state, skillId) {
  if (!state.mastery) state.mastery = createInitialMastery();
  const current = state.mastery.startTools[skillId] || 1;
  if (current >= 10) return { ok: false, reason: 'max' };

  const nextTier = current + 1;
  const cost = getStartToolCost(nextTier);
  if ((state.mastery.points[skillId] ?? 0) < cost) {
    return { ok: false, reason: 'points' };
  }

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
  const canAfford = SKILL_ORDER.every((k) => (state.mastery.points[k] ?? 0) >= cost);
  if (!canAfford) return { ok: false, reason: 'points' };

  for (const k of SKILL_ORDER) {
    state.mastery.points[k] -= cost;
  }
  state.mastery.startBagTier = nextTier;
  grantOrUpgradeStartingBag(state, nextTier);
  return { ok: true, tier: nextTier };
}

export function applyStartingMasteryGear(state) {
  const m = state.mastery || createInitialMastery();
  state.inventory[0] = { id: TOOLS_BY_SKILL.mining[(m.startTools.mining || 1) - 1].id, count: 1 };
  state.inventory[1] = { id: TOOLS_BY_SKILL.woodcutting[(m.startTools.woodcutting || 1) - 1].id, count: 1 };
  state.inventory[2] = { id: TOOLS_BY_SKILL.fishing[(m.startTools.fishing || 1) - 1].id, count: 1 };

  if (state.equipment) {
    const bagPool = [{ id: 'backpack_starter', count: 1 }];
    const maxTier = m.startBagTier || 0;
    for (let t = 1; t <= maxTier; t++) {
      bagPool.push({ id: `backpack_${t}`, count: 1 });
    }
    equipTopThreeBags(state, bagPool);
  }
}