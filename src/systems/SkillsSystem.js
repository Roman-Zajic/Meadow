import { CONFIG } from '../config.js';
import { ITEMS, MATERIALS_BY_CATEGORY } from '../data/items.js';
import { SKILLS, SKILL_ORDER, xpForNextLevel, getSkillUnlocks } from '../data/skills.js';

export function createInitialSkills() {
  const skills = {};
  for (const id of SKILL_ORDER) {
    skills[id] = { level: 1, xp: 0 };
  }
  return skills;
}

export function getSkillProgress(skillData) {
  const level = skillData?.level ?? 1;
  const xp = skillData?.xp ?? 0;
  if (level >= CONFIG.MAX_SKILL_LEVEL) {
    return { level, currentXp: xp, requiredXp: 0, remainingXp: 0, percent: 100, isMax: true };
  }
  const requiredXp = xpForNextLevel(level);
  const remainingXp = Math.max(0, requiredXp - xp);
  const percent = Math.min(100, Math.floor((xp / requiredXp) * 100));
  return { level, currentXp: xp, requiredXp, remainingXp, percent, isMax: false };
}

export function getBestToolTier(stateOrInventory, skillId) {
  const slots = Array.isArray(stateOrInventory)
    ? stateOrInventory
    : [
        stateOrInventory?.equipment?.rightHand,
        stateOrInventory?.equipment?.leftHand,
        ...(stateOrInventory?.inventory || [])
      ];

  let best = 0;
  for (const slot of slots) {
    const def = slot ? ITEMS[slot.id] : null;
    if (def && def.toolSkill === skillId && def.toolTier > best) {
      best = def.toolTier;
    }
  }
  return best;
}

export function getUnlockedMaterials(skillId, level, maxToolTier = Infinity) {
  const skill = SKILLS[skillId];
  if (!skill) return [];
  const rawCategory = skill.categories[0];
  const list = MATERIALS_BY_CATEGORY[rawCategory] || [];
  return list.filter((m) => m.unlockLevel <= level && m.tier <= maxToolTier);
}

/**
 * Always returns the highest-tier resource available for the player's skill level & tool tier.
 */
export function rollHarvestItem(skillId, level, maxToolTier = Infinity) {
  const available = getUnlockedMaterials(skillId, level, maxToolTier);
  if (available.length === 0) return null;
  return available[available.length - 1];
}

/**
 * Grants XP and returns any level-ups + newly unlocked items.
 */
export function grantSkillXp(state, skillId, amount) {
  const skill = state.skills?.[skillId];
  const permLevel = state.mastery?.permLevels?.[skillId] ?? 0;
  if (!skill || skill.level >= CONFIG.MAX_SKILL_LEVEL) {
    return { leveledUp: false, newLevel: (skill?.level ?? 1) + permLevel, unlockedItems: [] };
  }

  skill.xp += amount;
  let leveledUp = false;
  const unlockedItems = [];
  const unlocks = getSkillUnlocks(skillId);

  while (skill.level < CONFIG.MAX_SKILL_LEVEL) {
    const req = xpForNextLevel(skill.level);
    if (skill.xp < req) break;

    skill.xp -= req;
    skill.level += 1;
    leveledUp = true;

    const effective = skill.level + permLevel;
    for (const u of unlocks) {
      if (u.level === effective) unlockedItems.push(u.itemName);
    }
  }

  if (skill.level >= CONFIG.MAX_SKILL_LEVEL) {
    skill.xp = 0;
  }

  return { leveledUp, newLevel: skill.level + permLevel, unlockedItems };
}