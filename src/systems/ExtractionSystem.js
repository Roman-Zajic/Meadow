import { CONFIG } from '../config.js';
import { addItem } from './InventorySystem.js';
import { grantSkillXp, rollHarvestItem, getBestToolTier } from './SkillsSystem.js';
import { getEffectiveSkillLevel, getBonusResourceChance } from './MasterySystem.js';

function targetToSkill(targetType) {
  if (targetType === 'stone') return 'mining';
  if (targetType === 'tree') return 'woodcutting';
  if (targetType === 'herb') return 'foraging';
  if (targetType === 'hunt') return 'hunting';
  return 'fishing';
}

export function startExtraction(state, target) {
  const skillId = targetToSkill(target.type);
  const toolTier = getBestToolTier(state, skillId);
  const duration = toolTier >= 2 ? CONFIG.FAST_EXTRACTION_SECONDS : CONFIG.EXTRACTION_SECONDS;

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
    const skillLevel = getEffectiveSkillLevel(state, skillId);
    const toolTier = getBestToolTier(state, skillId);
    if (toolTier < 1) {
      cancelExtraction(state);
      return;
    }

    const itemDef = rollHarvestItem(skillId, skillLevel, toolTier);

    if (itemDef && addItem(state.inventory, itemDef.id, 1, false)) {
      ext.targetRef.remaining = Math.max(0, ext.targetRef.remaining - 1);
      if (ext.targetRef.remaining === 0) {
        ext.targetRef.regenTimer = CONFIG.RESOURCE_REGEN_SECONDS || 60;
      }

      const bonusPct = getBonusResourceChance(state, skillId);
      const extraRolls = Math.floor(bonusPct / 100) + (Math.random() < (bonusPct % 100) / 100 ? 1 : 0);
      let bonusAdded = 0;
      for (let i = 0; i < extraRolls; i++) {
        if (addItem(state.inventory, itemDef.id, 1, false)) {
          bonusAdded++;
        } else {
          break;
        }
      }

      const xpGain = itemDef.xp ?? (20 + itemDef.tier * 5);
      const levelResult = grantSkillXp(state, skillId, xpGain);
      onComplete({ itemDef, count: 1 + bonusAdded, skillId, xpGain, levelResult });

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

  for (const patch of world.stones || []) for (const r of patch.rocks) tickNode(r);
  for (const forest of world.forests || []) for (const t of forest.trees) tickNode(t);
  for (const pond of world.ponds || []) for (const spot of pond.spots) tickNode(spot);
  for (const patch of world.herbs || []) for (const h of patch.bushes) tickNode(h);
  for (const patch of world.hunting || []) for (const a of patch.animals) tickNode(a);
}