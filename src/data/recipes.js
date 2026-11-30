import { TIMBER_TIERS, BLOCK_TIERS, FISH_TIERS, TOOLS_BY_SKILL, BACKPACK_TIERS } from './items.js';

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

const starterToolRecipes = [
  {
    id: 'pickaxe',
    output: 'pickaxe',
    count: 1,
    minTableLevel: 1,
    ingredients: [
      { id: 'wood_pine', count: 2 },
      { id: 'stone_rough', count: 2 }
    ]
  },
  {
    id: 'hatchet',
    output: 'hatchet',
    count: 1,
    minTableLevel: 1,
    ingredients: [
      { id: 'wood_pine', count: 2 },
      { id: 'stone_rough', count: 1 }
    ]
  },
  {
    id: 'fishing_rod',
    output: 'fishing_rod',
    count: 1,
    minTableLevel: 1,
    ingredients: [
      { id: 'wood_pine', count: 2 }
    ]
  }
];

const toolRecipes = [
  ...TOOLS_BY_SKILL.mining.slice(1).map((tool) => {
    const prevTier = tool.toolTier - 1;
    const prevTimber = TIMBER_TIERS[prevTier - 1];
    const prevBlock = BLOCK_TIERS[prevTier - 1];
    return {
      id: tool.id,
      output: tool.id,
      count: 1,
      minTableLevel: tool.toolTier,
      reqSkill: { id: 'mining', level: tool.unlockLevel },
      ingredients: [
        { category: 'timber', minTier: prevTier, name: `${prevTimber.name.replace(/ Timber$/, '')}+ Timber`, count: 2 },
        { category: 'block', minTier: prevTier, name: `${prevBlock.name.replace(/ Block$/, '')}+ Block`, count: 2 }
      ]
    };
  }),
  ...TOOLS_BY_SKILL.woodcutting.slice(1).map((tool) => {
    const prevTier = tool.toolTier - 1;
    const prevTimber = TIMBER_TIERS[prevTier - 1];
    const prevBlock = BLOCK_TIERS[prevTier - 1];
    return {
      id: tool.id,
      output: tool.id,
      count: 1,
      minTableLevel: tool.toolTier,
      reqSkill: { id: 'woodcutting', level: tool.unlockLevel },
      ingredients: [
        { category: 'timber', minTier: prevTier, name: `${prevTimber.name.replace(/ Timber$/, '')}+ Timber`, count: 2 },
        { category: 'block', minTier: prevTier, name: `${prevBlock.name.replace(/ Block$/, '')}+ Block`, count: 2 }
      ]
    };
  }),
  ...TOOLS_BY_SKILL.fishing.slice(1).map((tool) => {
    const prevTier = tool.toolTier - 1;
    const prevTimber = TIMBER_TIERS[prevTier - 1];
    const prevFish = FISH_TIERS[prevTier - 1];
    return {
      id: tool.id,
      output: tool.id,
      count: 1,
      minTableLevel: tool.toolTier,
      reqSkill: { id: 'fishing', level: tool.unlockLevel },
      ingredients: [
        { category: 'timber', minTier: prevTier, name: `${prevTimber.name.replace(/ Timber$/, '')}+ Timber`, count: 2 },
        { category: 'fish', minTier: prevTier, name: `${prevFish.name}+`, count: 2 }
      ]
    };
  })
];

const backpackRecipes = BACKPACK_TIERS.map((bp) => {
  const idx = bp.tier - 1;
  return {
    id: bp.id,
    output: bp.id,
    count: 1,
    minTableLevel: bp.tier,
    ingredients: [
      { id: TIMBER_TIERS[idx].id, count: 10 },
      { id: BLOCK_TIERS[idx].id, count: 10 },
      { id: FISH_TIERS[idx].id, count: 10 }
    ]
  };
});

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
  ...backpackRecipes,
  ...starterToolRecipes,
  ...toolRecipes
];