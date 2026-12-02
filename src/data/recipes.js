import { RECIPES_DATA } from './dataLoader.js';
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
  HERB_TIERS,
  ANIMAL_TIERS,
  COOKED_FISH_TIERS,
  FISH_DISH_TIERS,
  COOKED_MEAT_TIERS,
  MEAT_DISH_TIERS,
  LEATHER_TIERS,
  LEATHER_HELMET_TIERS,
  LEATHER_LEGS_TIERS,
  LEATHER_BODY_TIERS,
  SLING_TIERS,
  HERB_BUNDLE_TIERS,
  POTION_TIERS,
  TOOLS_BY_SKILL,
  BACKPACK_TIERS
} from './items.js';

const tc = RECIPES_DATA.tieredCrafting;
const CATEGORY_TIERS = {
  timber: TIMBER_TIERS,
  block: BLOCK_TIERS,
  fish: FISH_TIERS,
  herb: HERB_TIERS
};

const timberRecipes = TIMBER_TIERS.map((t, idx) => ({
  id: t.id, output: t.id, count: 1, minTableLevel: t.tier,
  reqSkill: { id: tc.timber.skillId, level: t.unlockLevel },
  xp: WOOD_TIERS[idx].xp * tc.timber.xpMultiplier,
  ingredients: [{ id: t.sourceId, count: tc.timber.inputCount }]
}));

const blockRecipes = BLOCK_TIERS.map((b, idx) => ({
  id: b.id, output: b.id, count: 1, minTableLevel: b.tier,
  reqSkill: { id: tc.block.skillId, level: b.unlockLevel },
  xp: STONE_TIERS[idx].xp * tc.block.xpMultiplier,
  ingredients: [{ id: b.sourceId, count: tc.block.inputCount }]
}));

const toolRecipes = Object.entries(tc.tools).flatMap(([skillId, cfg]) => {
  const tools = TOOLS_BY_SKILL[skillId] || [];
  const baseXpTiers = skillId === 'woodcutting' ? WOOD_TIERS : skillId === 'fishing' ? FISH_TIERS : skillId === 'foraging' ? HERB_TIERS : STONE_TIERS;
  const extraTiers = CATEGORY_TIERS[cfg.extraCategory];

  return tools.slice(1).map((tool) => {
    const prevTier = tool.toolTier - 1;
    const prevTool = tools[prevTier - 1];
    const prevTimber = TIMBER_TIERS[prevTier - 1];
    const prevExtra = extraTiers[prevTier - 1];
    return {
      id: tool.id, output: tool.id, count: 1,
      minTableLevel: tool.toolTier,
      reqSkill: { id: skillId, level: tool.unlockLevel },
      xp: Math.round(baseXpTiers[tool.toolTier - 1].xp * cfg.xpMultiplier),
      single: true,
      ingredients: [
        { id: prevTool.id, count: 1 },
        { category: 'timber', minTier: prevTier, name: `${prevTimber.name.replace(/ Timber$/, '')}+ Timber`, count: cfg.count },
        { category: cfg.extraCategory, minTier: prevTier, name: `${prevExtra.name.replace(/ Block$/, '')}+`, count: cfg.count }
      ]
    };
  });
});

const backpackRecipes = BACKPACK_TIERS.map((bp, idx) => ({
  id: bp.id, output: bp.id, count: 1, minTableLevel: bp.tier,
  xp: WOOD_TIERS[idx].xp * tc.backpack.xpMultiplier,
  xpSkills: tc.backpack.xpSkills,
  ingredients: [
    { id: TIMBER_TIERS[idx].id, count: tc.backpack.perMaterialCount },
    { id: BLOCK_TIERS[idx].id, count: tc.backpack.perMaterialCount },
    { id: FISH_TIERS[idx].id, count: tc.backpack.perMaterialCount }
  ]
}));

export const RECIPES = [
  ...timberRecipes,
  ...blockRecipes,
  ...RECIPES_DATA.craftingStandalone,
  ...backpackRecipes,
  ...toolRecipes
];

function buildStationRecipes(tiers, cfg, skillId, levelField, baseXpTiers, extraProps = {}) {
  return tiers.map((item, idx) => ({
    id: item.id,
    output: item.id,
    count: 1,
    [levelField]: item.tier,
    reqSkill: { id: skillId, level: item.unlockLevel },
    xp: baseXpTiers[idx].xp * cfg.xpMultiplier,
    xpSkills: [skillId],
    single: Boolean(cfg.single),
    ...extraProps,
    ingredients: [{ id: item.sourceId, count: cfg.inputCount, ...(cfg.exact ? { exact: true } : {}) }]
  }));
}

const COOKING_RECIPES = [
  ...buildStationRecipes(COOKED_FISH_TIERS, RECIPES_DATA.stove.cooked_fish, 'cooking', 'minStoveLevel', FISH_TIERS,   { cookType: 'fish' }),
  ...buildStationRecipes(FISH_DISH_TIERS,   RECIPES_DATA.stove.fish_dish,   'cooking', 'minStoveLevel', FISH_TIERS,   { cookType: 'fish' }),
  ...buildStationRecipes(COOKED_MEAT_TIERS, RECIPES_DATA.stove.cooked_meat, 'cooking', 'minStoveLevel', ANIMAL_TIERS, { cookType: 'meat' }),
  ...buildStationRecipes(MEAT_DISH_TIERS,   RECIPES_DATA.stove.meat_dish,   'cooking', 'minStoveLevel', ANIMAL_TIERS, { cookType: 'meat' })
];

const SMITHING_RECIPES = [
  ...buildStationRecipes(BAR_TIERS,    RECIPES_DATA.anvil.bar,    'smithing', 'minAnvilLevel', STONE_TIERS, { smithType: 'bar' }),
  ...buildStationRecipes(HELMET_TIERS, RECIPES_DATA.anvil.helmet, 'smithing', 'minAnvilLevel', STONE_TIERS, { smithType: 'armor' }),
  ...buildStationRecipes(LEGS_TIERS,   RECIPES_DATA.anvil.legs,   'smithing', 'minAnvilLevel', STONE_TIERS, { smithType: 'armor' }),
  ...buildStationRecipes(BODY_TIERS,   RECIPES_DATA.anvil.body,   'smithing', 'minAnvilLevel', STONE_TIERS, { smithType: 'armor' }),
  ...buildStationRecipes(SWORD_TIERS,  RECIPES_DATA.anvil.sword,  'smithing', 'minAnvilLevel', STONE_TIERS, { smithType: 'sword' })
];

const ALCHEMY_RECIPES = [
  ...buildStationRecipes(HERB_BUNDLE_TIERS, RECIPES_DATA.alchemy.herb_bundle, 'alchemy', 'minAlchemyLevel', HERB_TIERS, { alchemyType: 'bundle' }),
  ...buildStationRecipes(POTION_TIERS,      RECIPES_DATA.alchemy.potion,      'alchemy', 'minAlchemyLevel', HERB_TIERS, { alchemyType: 'potion' })
];

const LEATHERWORK_RECIPES = [
  ...buildStationRecipes(LEATHER_TIERS,        RECIPES_DATA.leatherwork.leather, 'leatherwork', 'minTanningLevel', ANIMAL_TIERS, { leatherType: 'leather' }),
  ...buildStationRecipes(LEATHER_HELMET_TIERS, RECIPES_DATA.leatherwork.helmet,  'leatherwork', 'minTanningLevel', ANIMAL_TIERS, { leatherType: 'armor' }),
  ...buildStationRecipes(LEATHER_LEGS_TIERS,   RECIPES_DATA.leatherwork.legs,    'leatherwork', 'minTanningLevel', ANIMAL_TIERS, { leatherType: 'armor' }),
  ...buildStationRecipes(LEATHER_BODY_TIERS,   RECIPES_DATA.leatherwork.body,    'leatherwork', 'minTanningLevel', ANIMAL_TIERS, { leatherType: 'armor' }),
  ...buildStationRecipes(SLING_TIERS,          RECIPES_DATA.leatherwork.sling,   'leatherwork', 'minTanningLevel', ANIMAL_TIERS, { leatherType: 'sling' })
];

export const RECIPES_BY_STATION = {
  stove: COOKING_RECIPES,
  anvil: SMITHING_RECIPES,
  alchemy_table: ALCHEMY_RECIPES,
  tanning_rack: LEATHERWORK_RECIPES
};