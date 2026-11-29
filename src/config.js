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
  SAVE_KEY: 'meadow_save_v3'
};

export const TENT_LEVELS = [
  { level: 1, w: 4, h: 4, label: 'Tent (4×4)', cost: null },
  {
    level: 2,
    w: 6,
    h: 5,
    label: 'Tent (6×5)',
    cost: [
      { id: 'timber', count: 10 },
      { id: 'stone_block', count: 10 }
    ]
  },
  {
    level: 3,
    w: 8,
    h: 6,
    label: 'Tent (8×6)',
    cost: [
      { id: 'timber', count: 20 },
      { id: 'stone_block', count: 20 }
    ]
  }
];

export const CRAFTING_TABLE_LEVELS = [
  { level: 1, label: 'Crafting Table (Lv.1)', cost: null },
  {
    level: 2,
    label: 'Crafting Table (Lv.2)',
    cost: [
      { id: 'timber', count: 5 },
      { id: 'stone_block', count: 5 }
    ]
  }
];