import { MATERIALS_BY_CATEGORY } from './items.js';

export const SKILLS = {
  woodcutting: { id: 'woodcutting', name: 'Woodcutting', category: 'wood' },
  mining:      { id: 'mining',      name: 'Mining',      category: 'stone' },
  fishing:     { id: 'fishing',     name: 'Fishing',     category: 'fish' }
};

export const SKILL_ORDER = ['woodcutting', 'mining', 'fishing'];

export function xpForNextLevel(level) {
  return Math.floor(40 + level * 12 + level * level * 0.4);
}

export function getSkillUnlocks(skillId) {
  const skill = SKILLS[skillId];
  if (!skill) return [];
  const materials = MATERIALS_BY_CATEGORY[skill.category] || [];
  return materials.map((mat) => ({
    level: mat.unlockLevel,
    itemId: mat.id,
    itemName: mat.name,
    tier: mat.tier
  }));
}