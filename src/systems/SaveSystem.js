import { CONFIG } from '../config.js';
import { ITEMS } from '../data/items.js';
import {
  EQUIPMENT_SLOTS,
  createDefaultEquipment,
  createDefaultInventory,
  getInventoryCapacity,
  resizeInventory
} from './InventorySystem.js';
import { createInitialSkills } from './SkillsSystem.js';
import { normalizeMastery } from './MasterySystem.js';
import { createDefaultTentObjects } from '../world/WorldState.js';
import { ensureWorldHerbs, ensureWorldHunting } from '../world/WorldGenerator.js';

function normalizeItemId(rawId) {
  if (!rawId) return null;
  let id = rawId;
  if (id === 'crate') id = 'chest';
  else if (id === 'wood') id = 'wood_pine';
  else if (id === 'stone') id = 'stone_rough';
  else if (id === 'timber') id = 'timber_pine';
  else if (id === 'stone_block') id = 'block_rough';
  return ITEMS[id] ? id : null;
}

function normalizeGrid(rawGrid, size = 16) {
  const result = new Array(size).fill(null);
  if (!rawGrid || typeof rawGrid !== 'object') return result;
  for (let i = 0; i < size; i++) {
    const slot = rawGrid[i];
    if (!slot || !slot.id) continue;
    const id = normalizeItemId(slot.id);
    if (id) result[i] = { id, count: Number(slot.count) || 1 };
  }
  return result;
}

function normalizeEquipment(rawEquip) {
  const eq = createDefaultEquipment();
  if (!rawEquip) return eq;
  for (const key of EQUIPMENT_SLOTS) {
    const id = normalizeItemId(rawEquip[key]?.id);
    eq[key] = id ? { id, count: 1 } : null;
  }
  if (!eq.bag1 && !eq.bag2 && !eq.bag3) {
    eq.bag1 = { id: 'backpack_starter', count: 1 };
  }
  return eq;
}

function hasAnyFishingRod(state) {
  const eqHasRod = ['rightHand', 'leftHand'].some((k) => ITEMS[state.equipment?.[k]?.id]?.toolSkill === 'fishing');
  if (eqHasRod) return true;
  if (state.inventory.some((s) => s && ITEMS[s.id]?.toolSkill === 'fishing')) return true;
  return state.tentObjects.some(
    (o) => Array.isArray(o.container) && o.container.some((s) => s && ITEMS[s.id]?.toolSkill === 'fishing')
  );
}

function getStorageKey(accountKey) {
  return accountKey ? `${CONFIG.SAVE_KEY}_${accountKey}` : CONFIG.SAVE_KEY;
}

export function buildSavePayload(state) {
  return {
    location: state.location,
    playerX: Number(state.player.x.toFixed(3)),
    playerY: Number(state.player.y.toFixed(3)),
    tentLevel: state.tentLevel,
    craftingTableLevel: state.craftingTableLevel,
    stoveLevel: state.stoveLevel,
    anvilLevel: state.anvilLevel,
    alchemyTableLevel: state.alchemyTableLevel,
    tanningRackLevel: state.tanningRackLevel,
    tentSize: state.tentSize,
    tentObjects: state.tentObjects,
    skills: state.skills,
    mastery: state.mastery,
    roundEndsAt: state.roundEndsAt,
    world: state.world,
    equipment: state.equipment,
    inventory: state.inventory,
    savedAt: Date.now()
  };
}

export function saveGame(state) {
  const payload = buildSavePayload(state);
  localStorage.setItem(getStorageKey(state.account?.key), JSON.stringify(payload));
  return payload;
}

export function applySaveToState(state, data) {
  state.location = data.location === 'tent' ? 'tent' : 'plain';
  state.player.x = data.playerX ?? 20.5;
  state.player.y = data.playerY ?? 20.5;
  state.tentLevel = data.tentLevel ?? 1;
  state.craftingTableLevel = data.craftingTableLevel ?? 1;
  state.stoveLevel = data.stoveLevel ?? 1;
  state.anvilLevel = data.anvilLevel ?? 1;
  state.alchemyTableLevel = data.alchemyTableLevel ?? 1;
  state.tanningRackLevel = data.tanningRackLevel ?? 1;
  state.tentSize = data.tentSize ?? { w: 4, h: 4 };

  const baseSkills = createInitialSkills();
  if (data.skills) {
    for (const k of Object.keys(baseSkills)) {
      if (data.skills[k]) baseSkills[k] = { ...baseSkills[k], ...data.skills[k] };
    }
  }
  state.skills = baseSkills;
  state.mastery = normalizeMastery(data.mastery);

  const objs = Array.isArray(data.tentObjects) && data.tentObjects.length > 0
    ? data.tentObjects : createDefaultTentObjects();
  state.tentObjects = objs.map((o) => {
    const type = o.type === 'crate' ? 'chest' : o.type;
    return (type === 'chest' || o.container) ? { ...o, type, container: normalizeGrid(o.container, 16) } : { ...o, type };
  });

  state.roundEndsAt = data.roundEndsAt ?? (Date.now() + CONFIG.ROUND_MS);
  const hasNewWorldFormat = data.world &&
    Array.isArray(data.world.stones?.[0]?.rocks) &&
    Array.isArray(data.world.ponds?.[0]?.spots);
  state.world = hasNewWorldFormat ? data.world : null;
  if (state.world) {
    ensureWorldHerbs(state.world);
    ensureWorldHunting(state.world);
  }

  state.equipment = normalizeEquipment(data.equipment);
  const cap = Math.max(4, getInventoryCapacity(state.equipment));

  if (data.inventory && typeof data.inventory === 'object') {
    const rawLen = Array.isArray(data.inventory)
      ? data.inventory.length
      : Object.keys(data.inventory).reduce((max, k) => Math.max(max, (Number(k) || 0) + 1), 0);
    const rawNormalized = normalizeGrid(data.inventory, Math.max(cap, rawLen));
    state.inventory = resizeInventory(rawNormalized, cap);
  } else if (data.savedAt || data.equipment) {
    state.inventory = new Array(cap).fill(null);
  } else {
    state.inventory = resizeInventory(createDefaultInventory(), cap);
  }

  if (!hasAnyFishingRod(state)) {
    const emptyIdx = state.inventory.findIndex((s) => s === null);
    if (emptyIdx !== -1) state.inventory[emptyIdx] = { id: 'fishing_rod', count: 1 };
  }
}