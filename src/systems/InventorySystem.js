import { ITEMS, isStackableInInventory, isStackableInContainer } from '../data/items.js';
import { getEffectiveSkillLevel } from './MasterySystem.js';
import { grantSkillXp } from './SkillsSystem.js';

export const EQUIPMENT_SLOTS = ['head', 'body', 'legs', 'rightHand', 'leftHand', 'bag1', 'bag2', 'bag3'];

export function createDefaultEquipment() {
  return {
    head: null,
    body: null,
    legs: null,
    rightHand: null,
    leftHand: null,
    bag1: { id: 'backpack_starter', count: 1 },
    bag2: null,
    bag3: null
  };
}

export function getInventoryCapacity(equipment) {
  let rows = 0;
  for (const key of ['bag1', 'bag2', 'bag3']) {
    const item = equipment?.[key];
    if (item && ITEMS[item.id]?.bagRows) {
      rows += ITEMS[item.id].bagRows;
    }
  }
  return rows * 4;
}

export function resizeInventory(inventory, newCapacity) {
  const next = new Array(newCapacity).fill(null);
  let overflow = [];

  for (let i = 0; i < inventory.length; i++) {
    if (!inventory[i]) continue;
    if (i < newCapacity) {
      next[i] = inventory[i];
    } else {
      overflow.push(inventory[i]);
    }
  }

  for (const item of overflow) {
    const emptyIdx = next.findIndex((s) => s === null);
    if (emptyIdx !== -1) next[emptyIdx] = item;
  }
  return next;
}

export function createDefaultInventory() {
  const inv = new Array(16).fill(null);
  inv[0] = { id: 'pickaxe', count: 1 };
  inv[1] = { id: 'hatchet', count: 1 };
  inv[2] = { id: 'fishing_rod', count: 1 };
  return inv;
}

export function createDefaultChest() {
  return new Array(16).fill(null);
}

export function hasItem(grid, itemId) {
  return grid.some((slot) => slot && slot.id === itemId && slot.count > 0);
}

export function countItem(grid, itemId) {
  return grid.reduce((sum, slot) => (slot && slot.id === itemId ? sum + slot.count : sum), 0);
}

export function countByCategory(grid, category, minTier = 1) {
  return grid.reduce((sum, slot) => {
    const def = slot ? ITEMS[slot.id] : null;
    if (def && def.category === category && (def.tier || 1) >= minTier) {
      return sum + slot.count;
    }
    return sum;
  }, 0);
}

export function addItem(grid, itemId, amount = 1, isContainer = false) {
  if (!ITEMS[itemId]) return false;
  const allowStack = isContainer ? isStackableInContainer(itemId) : isStackableInInventory(itemId);

  if (allowStack) {
    for (const slot of grid) {
      if (slot && slot.id === itemId) {
        slot.count += amount;
        return true;
      }
    }
    for (let i = 0; i < grid.length; i++) {
      if (!grid[i]) {
        grid[i] = { id: itemId, count: amount };
        return true;
      }
    }
    return false;
  }

  let added = 0;
  for (let i = 0; i < grid.length && added < amount; i++) {
    if (!grid[i]) {
      grid[i] = { id: itemId, count: 1 };
      added++;
    }
  }
  return added === amount;
}

export function canEquipInSlot(itemId, equipKey) {
  const def = ITEMS[itemId];
  if (!def) return false;
  if (equipKey === 'rightHand' || equipKey === 'leftHand') {
    return def.equipSlot === 'hand' || Boolean(def.toolSkill);
  }
  if (equipKey === 'bag1' || equipKey === 'bag2' || equipKey === 'bag3') {
    return def.equipSlot === 'bag';
  }
  return def.equipSlot === equipKey;
}

export function equipFromInventory(state, invIdx, targetEquipKey = null) {
  const slot = state.inventory[invIdx];
  if (!slot) return { ok: false, reason: 'empty' };
  const def = ITEMS[slot.id];
  if (!def || (!def.equipSlot && !def.toolSkill)) return { ok: false, reason: 'invalid' };

  if (!state.equipment) state.equipment = createDefaultEquipment();
  const eq = state.equipment;
  let key = targetEquipKey;

  if (def.toolSkill) {
    const existingHand = ['rightHand', 'leftHand'].find(
      (h) => eq[h] && ITEMS[eq[h].id]?.toolSkill === def.toolSkill
    );
    if (existingHand) {
      key = existingHand;
    } else if (!key) {
      key = !eq.rightHand ? 'rightHand' : (!eq.leftHand ? 'leftHand' : 'rightHand');
    }
  } else if (!key) {
    if (def.equipSlot === 'hand') {
      key = !eq.rightHand ? 'rightHand' : (!eq.leftHand ? 'leftHand' : 'rightHand');
    } else if (def.equipSlot === 'bag') {
      key = !eq.bag1 ? 'bag1' : (!eq.bag2 ? 'bag2' : (!eq.bag3 ? 'bag3' : 'bag1'));
    } else {
      key = def.equipSlot;
    }
  }

  if (!canEquipInSlot(slot.id, key)) return { ok: false, reason: 'mismatch' };

  const prevEquip = eq[key];

  if (def.equipSlot === 'bag') {
    const oldRows = ITEMS[prevEquip?.id]?.bagRows || 0;
    const newRows = def.bagRows || 0;
    const newCap = state.inventory.length + (newRows - oldRows) * 4;
    const otherUsed = state.inventory.filter((s, i) => i !== invIdx && s !== null).length;
    const needed = otherUsed + (prevEquip ? 1 : 0);
    if (needed > newCap) return { ok: false, reason: 'space' };

    state.inventory[invIdx] = prevEquip ? { id: prevEquip.id, count: 1 } : null;
    eq[key] = { id: slot.id, count: 1 };
    state.inventory = resizeInventory(state.inventory, newCap);
    return { ok: true, equipKey: key };
  }

  state.inventory[invIdx] = prevEquip ? { id: prevEquip.id, count: 1 } : null;
  eq[key] = { id: slot.id, count: 1 };
  return { ok: true, equipKey: key };
}

export function unequipToInventory(state, equipKey, targetInvIdx = null) {
  if (!state.equipment) state.equipment = createDefaultEquipment();
  const eqSlot = state.equipment[equipKey];
  if (!eqSlot) return { ok: false, reason: 'empty' };
  const def = ITEMS[eqSlot.id];

  if (def?.equipSlot === 'bag') {
    const removedCap = (def.bagRows || 0) * 4;
    const newCap = state.inventory.length - removedCap;
    if (newCap <= 0) return { ok: false, reason: 'last_bag' };

    const usedCount = state.inventory.filter((s) => s !== null).length;
    if (usedCount + 1 > newCap) return { ok: false, reason: 'space' };

    state.equipment[equipKey] = null;
    state.inventory = resizeInventory(state.inventory, newCap);

    if (targetInvIdx !== null && targetInvIdx < newCap && !state.inventory[targetInvIdx]) {
      state.inventory[targetInvIdx] = { id: eqSlot.id, count: 1 };
    } else {
      addItem(state.inventory, eqSlot.id, 1, false);
    }
    return { ok: true };
  }

  if (targetInvIdx !== null && targetInvIdx < state.inventory.length && !state.inventory[targetInvIdx]) {
    state.inventory[targetInvIdx] = { id: eqSlot.id, count: 1 };
    state.equipment[equipKey] = null;
    return { ok: true };
  }

  if (addItem(state.inventory, eqSlot.id, 1, false)) {
    state.equipment[equipKey] = null;
    return { ok: true };
  }
  return { ok: false, reason: 'full' };
}

export function getAllResourceSources(state) {
  const containers = state.tentObjects
    .filter((obj) => Array.isArray(obj.container))
    .map((obj) => obj.container);
  return [state.inventory, ...containers];
}

export function countIngredientAcrossSources(sources, ing) {
  if (ing.category) {
    return sources.reduce((total, grid) => total + countByCategory(grid, ing.category, ing.minTier || 1), 0);
  }
  return sources.reduce((total, grid) => total + countItem(grid, ing.id), 0);
}

export function canCraftFromSources(sources, ingredients) {
  return ingredients.every((ing) => countIngredientAcrossSources(sources, ing) >= ing.count);
}

export function consumeIngredientFromSources(sources, ing) {
  let remaining = ing.count;

  if (!ing.category) {
    for (const grid of sources) {
      for (let i = 0; i < grid.length && remaining > 0; i++) {
        const slot = grid[i];
        if (slot && slot.id === ing.id) {
          const take = Math.min(slot.count, remaining);
          slot.count -= take;
          remaining -= take;
          if (slot.count <= 0) grid[i] = null;
        }
      }
    }
    return remaining === 0;
  }

  const startTier = ing.minTier || 1;
  for (const grid of sources) {
    for (let tier = startTier; tier <= 10 && remaining > 0; tier++) {
      for (let i = 0; i < grid.length && remaining > 0; i++) {
        const slot = grid[i];
        const def = slot ? ITEMS[slot.id] : null;
        if (def && def.category === ing.category && def.tier === tier) {
          const take = Math.min(slot.count, remaining);
          slot.count -= take;
          remaining -= take;
          if (slot.count <= 0) grid[i] = null;
        }
      }
    }
  }
  return remaining === 0;
}

export function consumeFromSources(sources, itemId, amount) {
  return consumeIngredientFromSources(sources, { id: itemId, count: amount });
}

export function craftRecipe(state, recipe) {
  if ((state.craftingTableLevel || 1) < (recipe.minTableLevel || 1)) {
    return { ok: false, reason: 'table' };
  }

  if (recipe.reqSkill) {
    const lvl = getEffectiveSkillLevel(state, recipe.reqSkill.id);
    if (lvl < recipe.reqSkill.level) return { ok: false, reason: 'skill' };
  }

  const sources = getAllResourceSources(state);
  if (!canCraftFromSources(sources, recipe.ingredients)) return { ok: false, reason: 'missing' };

  const simSources = sources.map((grid) => grid.map((s) => (s ? { ...s } : null)));
  for (const ing of recipe.ingredients) {
    consumeIngredientFromSources(simSources, ing);
  }
  if (!addItem(simSources[0], recipe.output, recipe.count, false)) {
    return { ok: false, reason: 'full' };
  }

  for (const ing of recipe.ingredients) {
    consumeIngredientFromSources(sources, ing);
  }
  addItem(state.inventory, recipe.output, recipe.count, false);

  const itemDef = ITEMS[recipe.output];
  const xp = recipe.xp || 0;
  const xpSkills = recipe.xpSkills ||
    (recipe.reqSkill?.id ? [recipe.reqSkill.id] : (itemDef?.toolSkill ? [itemDef.toolSkill] : []));
  const xpGrants = [];
  if (xp > 0 && xpSkills.length > 0) {
    for (const skillId of xpSkills) {
      const levelResult = grantSkillXp(state, skillId, xp);
      xpGrants.push({ skillId, xp, levelResult });
    }
  }

  return { ok: true, xpGrants };
}