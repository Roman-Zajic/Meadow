import { CONFIG } from '../config.js';
import { MATERIALS_BY_CATEGORY } from '../data/items.js';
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

export function getUnlockedMaterials(skillId, level) {
  const skill = SKILLS[skillId];
  if (!skill) return [];
  const rawCategory = skill.categories[0];
  const list = MATERIALS_BY_CATEGORY[rawCategory] || [];
  return list.filter((m) => m.unlockLevel <= level);
}

/**
 * Rolls one of the unlocked quality tiers (weighted toward higher unlocked tiers).
 */
export function rollHarvestItem(skillId, level) {
  const unlocked = getUnlockedMaterials(skillId, level);
  if (unlocked.length === 0) return null;
  if (unlocked.length === 1) return unlocked[0];

  const weights = unlocked.map((m) => Math.pow(2, m.tier - 1));
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  let roll = Math.random() * totalWeight;

  for (let i = 0; i < unlocked.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return unlocked[i];
  }
  return unlocked[unlocked.length - 1];
}

/**
 * Grants XP and returns any level-ups + newly unlocked items.
 */
export function grantSkillXp(state, skillId, amount) {
  const skill = state.skills?.[skillId];
  if (!skill || skill.level >= CONFIG.MAX_SKILL_LEVEL) {
    return { leveledUp: false, newLevel: skill?.level ?? 1, unlockedItems: [] };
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

    for (const u of unlocks) {
      if (u.level === skill.level) unlockedItems.push(u.itemName);
    }
  }

  if (skill.level >= CONFIG.MAX_SKILL_LEVEL) {
    skill.xp = 0;
  }

  return { leveledUp, newLevel: skill.level, unlockedItems };
}