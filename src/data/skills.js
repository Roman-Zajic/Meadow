import { MATERIALS_BY_CATEGORY } from './items.js';

export const SKILLS = {
  woodcutting: { id: 'woodcutting', name: 'Woodcutting', categories: ['wood', 'timber'] },
  mining:      { id: 'mining',      name: 'Mining',      categories: ['stone', 'block'] },
  fishing:     { id: 'fishing',     name: 'Fishing',     categories: ['fish'] }
};

export const SKILL_ORDER = ['woodcutting', 'mining', 'fishing'];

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
        tier: mat.tier
      });
    }
  }
  return list.sort((a, b) => (a.level - b.level) || (a.tier - b.tier));
}