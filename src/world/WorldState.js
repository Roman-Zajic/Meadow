import { CONFIG } from '../config.js';
import { createPlayer } from '../entities/Player.js';
import {
  createDefaultInventory,
  createDefaultChest,
  createDefaultEquipment
} from '../systems/InventorySystem.js';
import { createInitialSkills } from '../systems/SkillsSystem.js';
import { createInitialMastery } from '../systems/MasterySystem.js';

export function createDefaultTentObjects() {
  return [
    { id: 'bed_1', type: 'bed', x: 0, y: 0, w: 2, h: 1 },
    { id: 'chest_1', type: 'chest', x: 3, y: 0, w: 1, h: 1, container: createDefaultChest() },
    { id: 'craft_1', type: 'craft', x: 0, y: 2, w: 1, h: 1 }
  ];
}

export function createInitialState() {
  return {
    started: false,
    account: null, // { key, name, passHash }
    location: 'plain', // 'plain' | 'tent'
    roundEndsAt: Date.now() + CONFIG.ROUND_MS,
    tentReturnX: 20.5,
    tentReturnY: 20.5,
    tentLevel: 1,
    craftingTableLevel: 1,
    stoveLevel: 1,
    anvilLevel: 1,
    tentSize: { w: 4, h: 4 },
    tentObjects: createDefaultTentObjects(),
    skills: createInitialSkills(),
    mastery: createInitialMastery(),
    player: createPlayer(),
    world: null,
    grassDetails: [],
    fish: [],
    equipment: createDefaultEquipment(),
    inventory: createDefaultInventory(),
    highlightedTarget: null,
    extraction: {
      active: false,
      targetType: null,
      targetRef: null,
      progress: 0,
      duration: CONFIG.EXTRACTION_SECONDS,
      x: 0,
      y: 0
    },
    craftTask: {
      active: false,
      mode: null, // 'craft' | 'cook' | 'smith'
      recipe: null,
      label: '',
      progress: 0,
      duration: CONFIG.CRAFTING_SECONDS
    },
    arrange: {
      active: false,
      mode: null,       // 'move' | 'place_chest' | 'place_stove' | 'place_anvil'
      movingObj: null,
      chestSlotIdx: -1,
      hoverX: 0,
      hoverY: 0,
      valid: false
    },
    fadeAlpha: 0
  };
}