import { ITEMS, isStackableInInventory, isStackableInContainer } from '../data/items.js';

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

export function getAllResourceSources(state) {
  const containers = state.tentObjects
    .filter((obj) => Array.isArray(obj.container))
    .map((obj) => obj.container);
  return [...containers, state.inventory];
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

  // Category consumption: take lowest eligible quality tier first so rare materials are preserved
  const startTier = ing.minTier || 1;
  for (let tier = startTier; tier <= 10 && remaining > 0; tier++) {
    for (const grid of sources) {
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
    const lvl = state.skills?.[recipe.reqSkill.id]?.level ?? 1;
    if (lvl < recipe.reqSkill.level) return { ok: false, reason: 'skill' };
  }

  const sources = getAllResourceSources(state);
  if (!canCraftFromSources(sources, recipe.ingredients)) return { ok: false, reason: 'missing' };

  const snapshot = state.inventory.map((s) => (s ? { ...s } : null));
  if (!addItem(snapshot, recipe.output, recipe.count, false)) {
    return { ok: false, reason: 'full' };
  }

  for (const ing of recipe.ingredients) {
    consumeIngredientFromSources(sources, ing);
  }
  addItem(state.inventory, recipe.output, recipe.count, false);
  return { ok: true };
}