import {
  WOOD_TIERS,
  STONE_TIERS,
  TIMBER_TIERS,
  BLOCK_TIERS,
  BAR_TIERS,
  HELMET_TIERS,
  LEGS_TIERS,
  BODY_TIERS,
  SWORD_TIERS,
  FISH_TIERS,
  COOKED_FISH_TIERS,
  FISH_DISH_TIERS,
  TOOLS_BY_SKILL,
  BACKPACK_TIERS
} from './items.js';

const timberRecipes = TIMBER_TIERS.map((t, idx) => ({
  id: t.id,
  output: t.id,
  count: 1,
  minTableLevel: t.tier,
  reqSkill: { id: 'woodcutting', level: t.unlockLevel },
  xp: (WOOD_TIERS[idx]?.xp ?? 25) * 4,
  ingredients: [{ id: t.sourceId, count: 10 }]
}));

const blockRecipes = BLOCK_TIERS.map((b, idx) => ({
  id: b.id,
  output: b.id,
  count: 1,
  minTableLevel: b.tier,
  reqSkill: { id: 'mining', level: b.unlockLevel },
  xp: (STONE_TIERS[idx]?.xp ?? 25) * 4,
  ingredients: [{ id: b.sourceId, count: 10 }]
}));

const starterToolRecipes = [
  {
    id: 'pickaxe',
    output: 'pickaxe',
    count: 1,
    minTableLevel: 1,
    xp: 60,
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
    xp: 60,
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
    xp: 60,
    ingredients: [
      { id: 'wood_pine', count: 2 }
    ]
  }
];

const toolRecipes = [
  ...TOOLS_BY_SKILL.mining.slice(1).map((tool) => {
    const prevTier = tool.toolTier - 1;
    const prevTool = TOOLS_BY_SKILL.mining[prevTier - 1];
    const prevTimber = TIMBER_TIERS[prevTier - 1];
    const prevBlock = BLOCK_TIERS[prevTier - 1];
    return {
      id: tool.id,
      output: tool.id,
      count: 1,
      minTableLevel: tool.toolTier,
      reqSkill: { id: 'mining', level: tool.unlockLevel },
      xp: Math.round((STONE_TIERS[tool.toolTier - 1]?.xp ?? 35) * 4),
      ingredients: [
        { id: prevTool.id, count: 1 },
        { category: 'timber', minTier: prevTier, name: `${prevTimber.name.replace(/ Timber$/, '')}+ Timber`, count: 2 },
        { category: 'block', minTier: prevTier, name: `${prevBlock.name.replace(/ Block$/, '')}+ Block`, count: 2 }
      ]
    };
  }),
  ...TOOLS_BY_SKILL.woodcutting.slice(1).map((tool) => {
    const prevTier = tool.toolTier - 1;
    const prevTool = TOOLS_BY_SKILL.woodcutting[prevTier - 1];
    const prevTimber = TIMBER_TIERS[prevTier - 1];
    const prevBlock = BLOCK_TIERS[prevTier - 1];
    return {
      id: tool.id,
      output: tool.id,
      count: 1,
      minTableLevel: tool.toolTier,
      reqSkill: { id: 'woodcutting', level: tool.unlockLevel },
      xp: Math.round((WOOD_TIERS[tool.toolTier - 1]?.xp ?? 35) * 4),
      ingredients: [
        { id: prevTool.id, count: 1 },
        { category: 'timber', minTier: prevTier, name: `${prevTimber.name.replace(/ Timber$/, '')}+ Timber`, count: 2 },
        { category: 'block', minTier: prevTier, name: `${prevBlock.name.replace(/ Block$/, '')}+ Block`, count: 2 }
      ]
    };
  }),
  ...TOOLS_BY_SKILL.fishing.slice(1).map((tool) => {
    const prevTier = tool.toolTier - 1;
    const prevTool = TOOLS_BY_SKILL.fishing[prevTier - 1];
    const prevTimber = TIMBER_TIERS[prevTier - 1];
    const prevFish = FISH_TIERS[prevTier - 1];
    return {
      id: tool.id,
      output: tool.id,
      count: 1,
      minTableLevel: tool.toolTier,
      reqSkill: { id: 'fishing', level: tool.unlockLevel },
      xp: Math.round((FISH_TIERS[tool.toolTier - 1]?.xp ?? 35) * 4),
      ingredients: [
        { id: prevTool.id, count: 1 },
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
    xp: (WOOD_TIERS[idx]?.xp ?? 25) * 6,
    xpSkills: ['woodcutting', 'mining', 'fishing'],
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
    xp: 75,
    xpSkills: ['woodcutting'],
    ingredients: [{ category: 'timber', name: 'Any Timber', count: 5 }]
  },
  {
    id: 'stove',
    output: 'stove',
    count: 1,
    minTableLevel: 1,
    requiresCookingUnlocked: true,
    xp: 60,
    xpSkills: ['woodcutting', 'mining'],
    ingredients: [
      { category: 'timber', name: 'Any Timber', count: 1 },
      { category: 'block', name: 'Any Block', count: 1 }
    ]
  },
  {
    id: 'anvil',
    output: 'anvil',
    count: 1,
    minTableLevel: 1,
    requiresSmithingUnlocked: true,
    xp: 60,
    xpSkills: ['woodcutting', 'mining'],
    ingredients: [
      { category: 'timber', name: 'Any Timber', count: 1 },
      { category: 'block', name: 'Any Block', count: 1 }
    ]
  },
  ...backpackRecipes,
  ...starterToolRecipes,
  ...toolRecipes
];

const cookedFishRecipes = COOKED_FISH_TIERS.map((cf) => ({
  id: cf.id,
  output: cf.id,
  count: 1,
  minStoveLevel: cf.tier,
  reqSkill: { id: 'cooking', level: cf.unlockLevel },
  xp: cf.xp,
  xpSkills: ['cooking'],
  ingredients: [{ id: cf.sourceId, count: 1, exact: true }]
}));

const fishDishRecipes = FISH_DISH_TIERS.map((fd) => ({
  id: fd.id,
  output: fd.id,
  count: 1,
  minStoveLevel: fd.tier,
  reqSkill: { id: 'cooking', level: fd.unlockLevel },
  xp: fd.xp,
  xpSkills: ['cooking'],
  ingredients: [{ id: fd.sourceId, count: 10, exact: true }]
}));

export const COOKING_RECIPES = [
  ...cookedFishRecipes,
  ...fishDishRecipes
];

const barRecipes = BAR_TIERS.map((bar) => ({
  id: bar.id,
  output: bar.id,
  count: 1,
  smithType: 'bar',
  minAnvilLevel: bar.tier,
  reqSkill: { id: 'smithing', level: bar.unlockLevel },
  xp: bar.xp,
  xpSkills: ['smithing'],
  ingredients: [{ id: bar.sourceId, count: 2 }]
}));

const helmetRecipes = HELMET_TIERS.map((h) => ({
  id: h.id,
  output: h.id,
  count: 1,
  smithType: 'armor',
  minAnvilLevel: h.tier,
  reqSkill: { id: 'smithing', level: h.unlockLevel },
  xp: h.xp,
  xpSkills: ['smithing'],
  ingredients: [{ id: h.sourceId, count: 2 }]
}));

const legsRecipes = LEGS_TIERS.map((l) => ({
  id: l.id,
  output: l.id,
  count: 1,
  smithType: 'armor',
  minAnvilLevel: l.tier,
  reqSkill: { id: 'smithing', level: l.unlockLevel },
  xp: l.xp,
  xpSkills: ['smithing'],
  ingredients: [{ id: l.sourceId, count: 3 }]
}));

const bodyRecipes = BODY_TIERS.map((b) => ({
  id: b.id,
  output: b.id,
  count: 1,
  smithType: 'armor',
  minAnvilLevel: b.tier,
  reqSkill: { id: 'smithing', level: b.unlockLevel },
  xp: b.xp,
  xpSkills: ['smithing'],
  ingredients: [{ id: b.sourceId, count: 5 }]
}));

const swordRecipes = SWORD_TIERS.map((s) => ({
  id: s.id,
  output: s.id,
  count: 1,
  smithType: 'sword',
  minAnvilLevel: s.tier,
  reqSkill: { id: 'smithing', level: s.unlockLevel },
  xp: s.xp,
  xpSkills: ['smithing'],
  ingredients: [{ id: s.sourceId, count: 3 }]
}));

export const SMITHING_RECIPES = [
  ...barRecipes,
  ...helmetRecipes,
  ...legsRecipes,
  ...bodyRecipes,
  ...swordRecipes
];