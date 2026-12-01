import {
  MATERIALS_BY_CATEGORY,
  TOOLS_BY_SKILL,
  HELMET_TIERS,
  LEGS_TIERS,
  BODY_TIERS,
  SWORD_TIERS
} from './items.js';

export const SKILLS = {
  woodcutting: { id: 'woodcutting', name: 'Woodcutting', categories: ['wood', 'timber'] },
  mining:      { id: 'mining',      name: 'Mining',      categories: ['stone', 'block'] },
  fishing:     { id: 'fishing',     name: 'Fishing',     categories: ['fish'] },
  cooking:     { id: 'cooking',     name: 'Cooking',     categories: ['cooked_fish', 'fish_dish'] },
  smithing:    { id: 'smithing',    name: 'Smithing',    categories: ['bar'] }
};

export const SKILL_ORDER = ['woodcutting', 'mining', 'fishing', 'cooking', 'smithing'];

export function xpForNextLevel(level) {
  return Math.floor(40 + level * 12 + level * level * 0.4);
}

export function getSkillUnlocks(skillId) {
  const skill = SKILLS[skillId];
  if (!skill) return [];

  const list = [];
  for (const cat of skill.categories) {
    const materials = MATERIALS_BY_CATEGORY[cat] || [];
    for (const mat of materials) {
      list.push({
        level: mat.unlockLevel,
        itemId: mat.id,
        itemName: mat.name,
        tier: mat.tier,
        xp: mat.xp || null,
        stoveLevel: (cat === 'cooked_fish' || cat === 'fish_dish') ? mat.tier : null,
        anvilLevel: cat === 'bar' ? mat.tier : null
      });
    }
  }

  if (skillId === 'smithing') {
    for (const g of [...HELMET_TIERS, ...LEGS_TIERS, ...BODY_TIERS, ...SWORD_TIERS]) {
      list.push({
        level: g.unlockLevel,
        itemId: g.id,
        itemName: g.name,
        tier: g.tier,
        xp: g.xp || null,
        anvilLevel: g.tier
      });
    }
  }

  const tools = TOOLS_BY_SKILL[skillId] || [];
  for (const tool of tools) {
    if (tool.toolTier >= 2) {
      list.push({
        level: tool.unlockLevel,
        itemId: tool.id,
        itemName: `Craft ${tool.name}`,
        tier: tool.toolTier,
        isTool: true,
        tableLevel: tool.toolTier
      });
    }
  }

  return list.sort((a, b) => (a.level - b.level) || (a.tier - b.tier));
}