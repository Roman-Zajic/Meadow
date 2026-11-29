import { CONFIG } from '../config.js';
import { ITEMS } from '../data/items.js';
import { createDefaultInventory, hasItem } from './InventorySystem.js';
import { createInitialSkills } from './SkillsSystem.js';
import { createDefaultTentObjects } from '../world/WorldState.js';

function normalizeGrid(rawGrid) {
  const result = new Array(16).fill(null);
  if (!rawGrid) return result;

  for (let i = 0; i < 16; i++) {
    const slot = rawGrid[i];
    if (!slot || !slot.id) continue;
    let id = slot.id;
    if (id === 'crate') id = 'chest';
    else if (id === 'wood') id = 'wood_pine';
    else if (id === 'stone') id = 'stone_rough';
    else if (id === 'timber') id = 'timber_pine';
    else if (id === 'stone_block') id = 'block_rough';
    if (ITEMS[id]) {
      result[i] = { id, count: Number(slot.count) || 1 };
    }
  }
  return result;
}

function getStorageKey(accountKey) {
  return accountKey ? `${CONFIG.SAVE_KEY}_${accountKey}` : CONFIG.SAVE_KEY;
}

export function buildSavePayload(state) {
  return {
    location: state.location,
    playerX: Number(state.player.x.toFixed(3)),
    playerY: Number(state.player.y.toFixed(3)),
    tentReturnX: Number(state.tentReturnX.toFixed(3)),
    tentReturnY: Number(state.tentReturnY.toFixed(3)),
    tentLevel: state.tentLevel,
    craftingTableLevel: state.craftingTableLevel,
    tentSize: state.tentSize,
    tentObjects: state.tentObjects,
    skills: state.skills,
    roundEndsAt: state.roundEndsAt,
    world: state.world,
    inventory: state.inventory,
    savedAt: Date.now()
  };
}

export function saveGame(state) {
  const payload = buildSavePayload(state);
  localStorage.setItem(getStorageKey(state.account?.key), JSON.stringify(payload));
  return payload;
}

export function loadSavedGame(accountKey) {
  try {
    const raw = localStorage.getItem(getStorageKey(accountKey));
    if (!raw) return null;
    const data = JSON.parse(raw);
    return typeof data.playerX === 'number' ? data : null;
  } catch {
    return null;
  }
}

export function applySaveToState(state, data) {
  state.location = data.location === 'tent' ? 'tent' : 'plain';
  state.player.x = data.playerX ?? 20.5;
  state.player.y = data.playerY ?? 20.5;
  state.tentReturnX = data.tentReturnX ?? 20.5;
  state.tentReturnY = data.tentReturnY ?? 22.5;
  state.tentLevel = data.tentLevel ?? 1;
  state.craftingTableLevel = data.craftingTableLevel ?? 1;
  state.tentSize = data.tentSize ?? { w: 4, h: 4 };

  const baseSkills = createInitialSkills();
  if (data.skills) {
    for (const k of Object.keys(baseSkills)) {
      if (data.skills[k]) baseSkills[k] = { ...baseSkills[k], ...data.skills[k] };
    }
  }
  state.skills = baseSkills;

  const objs = Array.isArray(data.tentObjects) && data.tentObjects.length > 0
    ? data.tentObjects : createDefaultTentObjects();
  state.tentObjects = objs.map((o) => {
    const type = o.type === 'crate' ? 'chest' : o.type;
    if (type === 'chest' || o.container) {
      return { ...o, type, container: normalizeGrid(o.container) };
    }
    return { ...o, type };
  });

  state.roundEndsAt = data.roundEndsAt ?? (Date.now() + CONFIG.ROUND_MS);
  const hasNewWorldFormat = data.world &&
    Array.isArray(data.world.stones?.[0]?.rocks) &&
    Array.isArray(data.world.ponds?.[0]?.spots);
  state.world = hasNewWorldFormat ? data.world : null;

  state.inventory = data.inventory
    ? normalizeGrid(data.inventory)
    : createDefaultInventory();

  const hasRodAnywhere = hasItem(state.inventory, 'fishing_rod') ||
    state.tentObjects.some((o) => Array.isArray(o.container) && hasItem(o.container, 'fishing_rod'));
  if (!hasRodAnywhere) {
    const emptyIdx = state.inventory.findIndex((s) => s === null);
    if (emptyIdx !== -1) state.inventory[emptyIdx] = { id: 'fishing_rod', count: 1 };
  }
}