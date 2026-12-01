export const CONFIG = {
  GRID_SIZE: 40,
  TILE_W: 46,
  TILE_H: 31, // Foreshortened Y for angled top-down 2.5D view (no rotation)
  SLAB_DEPTH: 24,
  ROUND_MS: 60 * 60 * 1000, // 1 hour per round
  EXTRACTION_SECONDS: 1.4,
  FAST_EXTRACTION_SECONDS: 0.75,
  CRAFTING_SECONDS: 1.4,
  COOKING_SECONDS: 1.4,
  SMITHING_SECONDS: 1.4,
  RESOURCE_REGEN_SECONDS: 60, // 1 minute regeneration when depleted
  MAX_SKILL_LEVEL: 100,
  SAVE_KEY: 'meadow_save_v3',
  FIREBASE_DB_URL: 'https://meadow-b9c36-default-rtdb.firebaseio.com/'
};

export const TENT_LEVELS = [
  { level: 1, w: 4, h: 4, label: 'Tent (4×4)', cost: null },
  {
    level: 2,
    w: 6,
    h: 5,
    label: 'Tent (6×5)',
    cost: [
      { id: 'timber_pine', count: 10 },
      { id: 'block_rough', count: 10 }
    ]
  },
  {
    level: 3,
    w: 8,
    h: 6,
    label: 'Tent (8×6)',
    cost: [
      { id: 'timber_birch', count: 20 },
      { id: 'block_slate', count: 20 }
    ]
  }
];

export const CRAFTING_TABLE_LEVELS = [
  { level: 1, label: 'Crafting Table (Lv.1)', cost: null },
  {
    level: 2,
    label: 'Crafting Table (Lv.2)',
    cost: [
      { id: 'timber_pine', count: 5 },
      { id: 'block_rough', count: 5 }
    ]
  },
  {
    level: 3,
    label: 'Crafting Table (Lv.3)',
    cost: [
      { id: 'timber_birch', count: 5 },
      { id: 'block_slate', count: 5 }
    ]
  },
  {
    level: 4,
    label: 'Crafting Table (Lv.4)',
    cost: [
      { id: 'timber_oak', count: 5 },
      { id: 'block_copper', count: 5 }
    ]
  },
  {
    level: 5,
    label: 'Crafting Table (Lv.5)',
    cost: [
      { id: 'timber_maple', count: 5 },
      { id: 'block_tin', count: 5 }
    ]
  },
  {
    level: 6,
    label: 'Crafting Table (Lv.6)',
    cost: [
      { id: 'timber_ash', count: 5 },
      { id: 'block_iron', count: 5 }
    ]
  },
  {
    level: 7,
    label: 'Crafting Table (Lv.7)',
    cost: [
      { id: 'timber_cedar', count: 5 },
      { id: 'block_silver', count: 5 }
    ]
  },
  {
    level: 8,
    label: 'Crafting Table (Lv.8)',
    cost: [
      { id: 'timber_walnut', count: 5 },
      { id: 'block_gold', count: 5 }
    ]
  },
  {
    level: 9,
    label: 'Crafting Table (Lv.9)',
    cost: [
      { id: 'timber_mahogany', count: 5 },
      { id: 'block_cobalt', count: 5 }
    ]
  },
  {
    level: 10,
    label: 'Crafting Table (Lv.10)',
    cost: [
      { id: 'timber_ironwood', count: 5 },
      { id: 'block_titanium', count: 5 }
    ]
  }
];

export const STOVE_LEVELS = CRAFTING_TABLE_LEVELS.map((lvl) => ({
  level: lvl.level,
  label: `Stove (Lv.${lvl.level})`,
  cost: lvl.cost
}));

export const ANVIL_LEVELS = CRAFTING_TABLE_LEVELS.map((lvl) => ({
  level: lvl.level,
  label: `Anvil (Lv.${lvl.level})`,
  cost: lvl.cost
}));