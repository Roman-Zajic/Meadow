export const CONFIG = {
  GRID_SIZE: 40,
  TILE_W: 46,
  TILE_H: 31, // Foreshortened Y for angled top-down 2.5D view (no rotation)
  SLAB_DEPTH: 24,
  ROUND_MS: 60 * 60 * 1000, // 1 hour per round
  EXTRACTION_SECONDS: 1.4,
  FAST_EXTRACTION_SECONDS: 0.75,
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
      { category: 'timber', name: 'Any Timber', count: 10 },
      { category: 'block', name: 'Any Stone Block', count: 10 }
    ]
  },
  {
    level: 3,
    w: 8,
    h: 6,
    label: 'Tent (8×6)',
    cost: [
      { category: 'timber', name: 'Any Timber', count: 20 },
      { category: 'block', name: 'Any Stone Block', count: 20 }
    ]
  }
];

export const CRAFTING_TABLE_LEVELS = [
  { level: 1, label: 'Crafting Table (Lv.1)', cost: null },
  {
    level: 2,
    label: 'Crafting Table (Lv.2)',
    cost: [
      { category: 'timber', minTier: 1, name: 'Pine+ Timber', count: 5 },
      { category: 'block', minTier: 1, name: 'Rough+ Block', count: 5 }
    ]
  },
  {
    level: 3,
    label: 'Crafting Table (Lv.3)',
    cost: [
      { category: 'timber', minTier: 2, name: 'Birch+ Timber', count: 5 },
      { category: 'block', minTier: 2, name: 'Slate+ Block', count: 5 }
    ]
  },
  {
    level: 4,
    label: 'Crafting Table (Lv.4)',
    cost: [
      { category: 'timber', minTier: 3, name: 'Oak+ Timber', count: 5 },
      { category: 'block', minTier: 3, name: 'Copper+ Block', count: 5 }
    ]
  },
  {
    level: 5,
    label: 'Crafting Table (Lv.5)',
    cost: [
      { category: 'timber', minTier: 4, name: 'Maple+ Timber', count: 5 },
      { category: 'block', minTier: 4, name: 'Tin+ Block', count: 5 }
    ]
  },
  {
    level: 6,
    label: 'Crafting Table (Lv.6)',
    cost: [
      { category: 'timber', minTier: 5, name: 'Ash+ Timber', count: 5 },
      { category: 'block', minTier: 5, name: 'Iron+ Block', count: 5 }
    ]
  },
  {
    level: 7,
    label: 'Crafting Table (Lv.7)',
    cost: [
      { category: 'timber', minTier: 6, name: 'Cedar+ Timber', count: 5 },
      { category: 'block', minTier: 6, name: 'Silver+ Block', count: 5 }
    ]
  },
  {
    level: 8,
    label: 'Crafting Table (Lv.8)',
    cost: [
      { category: 'timber', minTier: 7, name: 'Walnut+ Timber', count: 5 },
      { category: 'block', minTier: 7, name: 'Gold+ Block', count: 5 }
    ]
  },
  {
    level: 9,
    label: 'Crafting Table (Lv.9)',
    cost: [
      { category: 'timber', minTier: 8, name: 'Mahogany+ Timber', count: 5 },
      { category: 'block', minTier: 8, name: 'Cobalt+ Block', count: 5 }
    ]
  },
  {
    level: 10,
    label: 'Crafting Table (Lv.10)',
    cost: [
      { category: 'timber', minTier: 9, name: 'Ironwood+ Timber', count: 5 },
      { category: 'block', minTier: 9, name: 'Titanium+ Block', count: 5 }
    ]
  }
];