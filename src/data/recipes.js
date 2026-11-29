export const RECIPES = [
  {
    id: 'timber',
    output: 'timber',
    count: 1,
    minTableLevel: 1,
    ingredients: [{ category: 'wood', name: 'Any Wood', count: 10 }]
  },
  {
    id: 'stone_block',
    output: 'stone_block',
    count: 1,
    minTableLevel: 1,
    ingredients: [{ category: 'stone', name: 'Any Stone', count: 10 }]
  },
  {
    id: 'chest',
    output: 'chest',
    count: 1,
    minTableLevel: 1,
    ingredients: [{ id: 'timber', count: 5 }]
  },
  {
    id: 'stone_pickaxe',
    output: 'stone_pickaxe',
    count: 1,
    minTableLevel: 2,
    ingredients: [
      { id: 'timber', count: 1 },
      { category: 'stone', name: 'Any Stone', count: 3 }
    ]
  },
  {
    id: 'stone_hatchet',
    output: 'stone_hatchet',
    count: 1,
    minTableLevel: 2,
    ingredients: [
      { id: 'timber', count: 1 },
      { category: 'stone', name: 'Any Stone', count: 2 }
    ]
  }
];