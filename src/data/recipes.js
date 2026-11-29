import { TIMBER_TIERS, BLOCK_TIERS } from './items.js';

const timberRecipes = TIMBER_TIERS.map((t) => ({
  id: t.id,
  output: t.id,
  count: 1,
  minTableLevel: t.tier,
  reqSkill: { id: 'woodcutting', level: t.unlockLevel },
  ingredients: [{ id: t.sourceId, count: 10 }]
}));

const blockRecipes = BLOCK_TIERS.map((b) => ({
  id: b.id,
  output: b.id,
  count: 1,
  minTableLevel: b.tier,
  reqSkill: { id: 'mining', level: b.unlockLevel },
  ingredients: [{ id: b.sourceId, count: 10 }]
}));

export const RECIPES = [
  ...timberRecipes,
  ...blockRecipes,
  {
    id: 'chest',
    output: 'chest',
    count: 1,
    minTableLevel: 1,
    ingredients: [{ category: 'timber', name: 'Any Timber', count: 5 }]
  },
  {
    id: 'stone_pickaxe',
    output: 'stone_pickaxe',
    count: 1,
    minTableLevel: 2,
    ingredients: [
      { category: 'timber', name: 'Any Timber', count: 1 },
      { category: 'stone', name: 'Any Stone', count: 3 }
    ]
  },
  {
    id: 'stone_hatchet',
    output: 'stone_hatchet',
    count: 1,
    minTableLevel: 2,
    ingredients: [
      { category: 'timber', name: 'Any Timber', count: 1 },
      { category: 'stone', name: 'Any Stone', count: 2 }
    ]
  }
];