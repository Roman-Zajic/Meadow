import { SKILLS_DATA } from './dataLoader.js';
import { XP_FORMULA } from '../config.js';
import {
  MATERIALS_BY_CATEGORY,
  TOOLS_BY_SKILL,
  HELMET_TIERS,
  LEGS_TIERS,
  BODY_TIERS,
  SWORD_TIERS,
  LEATHER_HELMET_TIERS,
  LEATHER_LEGS_TIERS,
  LEATHER_BODY_TIERS,
  SLING_TIERS
} from './items.js';

export const SKILLS = SKILLS_DATA.skills;
export const SKILL_ORDER = SKILLS_DATA.order;

export function xpForNextLevel(level) {
  return Math.floor(XP_FORMULA.base + level * XP_FORMULA.linear + level * level * XP_FORMULA.quadratic);
}

export function getSkillUnlocks(skillId) {
  const skill = SKILLS[skillId];
  if (!skill) return [];

  const list = [];
  for (const cat of skill.categories) {
    for (const mat of MATERIALS_BY_CATEGORY[cat] || []) {
      list.push({
        level: mat.unlockLevel,
        itemId: mat.id,
        itemName: mat.name,
        tier: mat.tier,
        xp: mat.xp || null,
        stoveLevel: (cat === 'cooked_fish' || cat === 'fish_dish' || cat === 'cooked_meat' || cat === 'meat_dish') ? mat.tier : null,
        anvilLevel: cat === 'bar' ? mat.tier : null,
        alchemyLevel: (cat === 'herb_bundle' || cat === 'potion') ? mat.tier : null,
        tanningLevel: cat === 'leather' ? mat.tier : null
      });
    }
  }

  if (skillId === 'smithing') {
    for (const g of [...HELMET_TIERS, ...LEGS_TIERS, ...BODY_TIERS, ...SWORD_TIERS]) {
      list.push({ level: g.unlockLevel, itemId: g.id, itemName: g.name, tier: g.tier, xp: g.xp || null, anvilLevel: g.tier });
    }
  }

  if (skillId === 'leatherwork') {
    for (const g of [...LEATHER_HELMET_TIERS, ...LEATHER_LEGS_TIERS, ...LEATHER_BODY_TIERS, ...SLING_TIERS]) {
      list.push({ level: g.unlockLevel, itemId: g.id, itemName: g.name, tier: g.tier, xp: g.xp || null, tanningLevel: g.tier });
    }
  }

  for (const tool of TOOLS_BY_SKILL[skillId] || []) {
    if (tool.toolTier >= 2) {
      list.push({ level: tool.unlockLevel, itemId: tool.id, itemName: `Craft ${tool.name}`, tier: tool.toolTier, isTool: true, tableLevel: tool.toolTier });
    }
  }

  return list.sort((a, b) => (a.level - b.level) || (a.tier - b.tier));
}