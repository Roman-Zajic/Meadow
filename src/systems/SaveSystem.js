import { CONFIG } from '../config.js';
import { ITEMS } from '../data/items.js';
import { createDefaultInventory, hasItem } from './InventorySystem.js';
import { createInitialSkills } from './SkillsSystem.js';
import { createDefaultTentObjects } from '../world/WorldState.js';

function sanitizeGrid(grid) {
  return grid.map((slot) => {
    if (!slot) return null;
    let id = slot.id;
    if (id === 'crate') id = 'chest';
    else if (id === 'wood') id = 'wood_pine';
    else if (id === 'stone') id = 'stone_rough';
    return ITEMS[id] ? { ...slot, id } : null;
  });
}

export function saveGame(state) {
  const payload = {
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

  localStorage.setItem(CONFIG.SAVE_KEY, JSON.stringify(payload));
  return payload;
}

export function loadSavedGame() {
  try {
    const raw = localStorage.getItem(CONFIG.SAVE_KEY);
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
    return Array.isArray(o.container)
      ? { ...o, type, container: sanitizeGrid(o.container) }
      : { ...o, type };
  });

  state.roundEndsAt = data.roundEndsAt ?? (Date.now() + CONFIG.ROUND_MS);
  state.world = data.world || null;

  const inv = Array.isArray(data.inventory) && data.inventory.length === 16
    ? data.inventory : createDefaultInventory();
  state.inventory = sanitizeGrid(inv);

  // Grant starter Fishing Rod if migrating from an older save
  const hasRodAnywhere = hasItem(state.inventory, 'fishing_rod') ||
    state.tentObjects.some((o) => Array.isArray(o.container) && hasItem(o.container, 'fishing_rod'));
  if (!hasRodAnywhere) {
    const emptyIdx = state.inventory.findIndex((s) => s === null);
    if (emptyIdx !== -1) state.inventory[emptyIdx] = { id: 'fishing_rod', count: 1 };
  }
}