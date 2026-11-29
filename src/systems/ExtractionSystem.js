import { CONFIG } from '../config.js';
import { addItem, hasItem } from './InventorySystem.js';
import { grantSkillXp, rollHarvestItem } from './SkillsSystem.js';

export function startExtraction(state, target) {
  let duration = CONFIG.EXTRACTION_SECONDS;
  if (target.type === 'stone' && hasItem(state.inventory, 'stone_pickaxe')) {
    duration = CONFIG.FAST_EXTRACTION_SECONDS;
  } else if (target.type === 'tree' && hasItem(state.inventory, 'stone_hatchet')) {
    duration = CONFIG.FAST_EXTRACTION_SECONDS;
  }

  state.extraction = {
    active: true,
    targetType: target.type,
    targetRef: target.ref,
    progress: 0,
    duration,
    x: target.x,
    y: target.y
  };
}

export function cancelExtraction(state) {
  if (state.extraction.active) {
    state.extraction.active = false;
    state.extraction.progress = 0;
    state.extraction.targetRef = null;
  }
}

function targetToSkill(targetType) {
  if (targetType === 'stone') return 'mining';
  if (targetType === 'tree') return 'woodcutting';
  return 'fishing';
}

export function updateExtraction(state, dt, onComplete) {
  const ext = state.extraction;
  if (!ext.active || !ext.targetRef) return;

  if (ext.targetRef.remaining <= 0) {
    cancelExtraction(state);
    return;
  }

  ext.progress += dt / ext.duration;
  if (ext.progress >= 1) {
    const skillId = targetToSkill(ext.targetType);
    const skillLevel = state.skills[skillId]?.level ?? 1;
    const itemDef = rollHarvestItem(skillId, skillLevel);

    if (itemDef && addItem(state.inventory, itemDef.id, 1, false)) {
      ext.targetRef.remaining = Math.max(0, ext.targetRef.remaining - 1);
      if (ext.targetRef.remaining === 0) {
        ext.targetRef.regenTimer = CONFIG.RESOURCE_REGEN_SECONDS || 60;
      }

      const xpGain = 20 + itemDef.tier * 5;
      const levelResult = grantSkillXp(state, skillId, xpGain);
      onComplete({ itemDef, skillId, xpGain, levelResult });

      const hasSpace = state.inventory.some((slot) => slot === null);
      if (ext.targetRef.remaining > 0 && hasSpace) {
        ext.progress = 0;
        return;
      }
    } else {
      onComplete({ itemDef: null });
    }
    cancelExtraction(state);
  }
}

export function updateResourceRegen(world, dt) {
  if (!world) return;
  const regenDuration = CONFIG.RESOURCE_REGEN_SECONDS || 60;

  const tickNode = (node) => {
    if (node.remaining <= 0) {
      if (typeof node.regenTimer !== 'number' || node.regenTimer <= 0) {
        node.regenTimer = regenDuration;
      }
      node.regenTimer -= dt;
      if (node.regenTimer <= 0) {
        node.regenTimer = 0;
        node.remaining = 1 + Math.floor(Math.random() * 10);
      }
    }
  };

  for (const patch of world.stones) {
    for (const r of patch.rocks) tickNode(r);
  }
  for (const forest of world.forests) {
    for (const t of forest.trees) tickNode(t);
  }
  for (const pond of world.ponds) {
    for (const spot of pond.spots) tickNode(spot);
  }
}