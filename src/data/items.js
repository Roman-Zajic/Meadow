export const QUALITY_COLORS = {
  1:  '#adb5bd', // Quality 1 - Grey
  2:  '#51cf66', // Quality 2 - Green
  3:  '#339af0', // Quality 3 - Blue
  4:  '#be4bdb', // Quality 4 - Purple
  5:  '#ff922b', // Quality 5 - Orange
  6:  '#ff4d4d', // Quality 6 - Red
  7:  '#ffd43b', // Quality 7 - Gold
  8:  '#20c997', // Quality 8 - Teal
  9:  '#f06595', // Quality 9 - Pink
  10: '#7df9ff'  // Quality 10 - Cyan
};

export const WOOD_TIERS = [
  { id: 'wood_pine',     name: 'Pine Wood',     tier: 1,  unlockLevel: 1,  xp: 25,  color: '#b07d4f', accent: QUALITY_COLORS[1] },
  { id: 'wood_birch',    name: 'Birch Wood',    tier: 2,  unlockLevel: 10, xp: 35,  color: '#e6ccb2', accent: QUALITY_COLORS[2] },
  { id: 'wood_oak',      name: 'Oak Wood',      tier: 3,  unlockLevel: 20, xp: 50,  color: '#8d5b34', accent: QUALITY_COLORS[3] },
  { id: 'wood_maple',    name: 'Maple Wood',    tier: 4,  unlockLevel: 30, xp: 70,  color: '#b5653b', accent: QUALITY_COLORS[4] },
  { id: 'wood_ash',      name: 'Ash Wood',      tier: 5,  unlockLevel: 40, xp: 95,  color: '#a59e8c', accent: QUALITY_COLORS[5] },
  { id: 'wood_cedar',    name: 'Cedar Wood',    tier: 6,  unlockLevel: 50, xp: 125, color: '#7f4f24', accent: QUALITY_COLORS[6] },
  { id: 'wood_walnut',   name: 'Walnut Wood',   tier: 7,  unlockLevel: 60, xp: 160, color: '#5c3a21', accent: QUALITY_COLORS[7] },
  { id: 'wood_mahogany', name: 'Mahogany Wood', tier: 8,  unlockLevel: 70, xp: 200, color: '#6b3e26', accent: QUALITY_COLORS[8] },
  { id: 'wood_ironwood', name: 'Ironwood',      tier: 9,  unlockLevel: 80, xp: 250, color: '#4a5568', accent: QUALITY_COLORS[9] },
  { id: 'wood_elder',    name: 'Elderwood',     tier: 10, unlockLevel: 90, xp: 310, color: '#2b6cb0', accent: QUALITY_COLORS[10] }
];

export const STONE_TIERS = [
  { id: 'stone_rough',   name: 'Rough Stone',   tier: 1,  unlockLevel: 1,  xp: 25,  color: '#6c757d', accent: QUALITY_COLORS[1] },
  { id: 'stone_slate',   name: 'Slate Stone',   tier: 2,  unlockLevel: 10, xp: 35,  color: '#5c677d', accent: QUALITY_COLORS[2] },
  { id: 'ore_copper',    name: 'Copper Ore',    tier: 3,  unlockLevel: 20, xp: 50,  color: '#7d8597', accent: QUALITY_COLORS[3] },
  { id: 'ore_tin',       name: 'Tin Ore',       tier: 4,  unlockLevel: 30, xp: 70,  color: '#6c757d', accent: QUALITY_COLORS[4] },
  { id: 'ore_iron',      name: 'Iron Ore',      tier: 5,  unlockLevel: 40, xp: 95,  color: '#596068', accent: QUALITY_COLORS[5] },
  { id: 'ore_silver',    name: 'Silver Ore',    tier: 6,  unlockLevel: 50, xp: 125, color: '#6c757d', accent: QUALITY_COLORS[6] },
  { id: 'ore_gold',      name: 'Gold Ore',      tier: 7,  unlockLevel: 60, xp: 160, color: '#6c757d', accent: QUALITY_COLORS[7] },
  { id: 'ore_cobalt',    name: 'Cobalt Ore',    tier: 8,  unlockLevel: 70, xp: 200, color: '#495057', accent: QUALITY_COLORS[8] },
  { id: 'ore_titanium',  name: 'Titanium Ore',  tier: 9,  unlockLevel: 80, xp: 250, color: '#495057', accent: QUALITY_COLORS[9] },
  { id: 'ore_starstone', name: 'Starstone Ore', tier: 10, unlockLevel: 90, xp: 310, color: '#3b3355', accent: QUALITY_COLORS[10] }
];

export const FISH_TIERS = [
  { id: 'fish_minnow',     name: 'Minnow',     tier: 1,  unlockLevel: 1,  xp: 25,  color: '#6c757d', accent: QUALITY_COLORS[1] },
  { id: 'fish_perch',      name: 'Perch',      tier: 2,  unlockLevel: 10, xp: 35,  color: '#2d6a4f', accent: QUALITY_COLORS[2] },
  { id: 'fish_trout',      name: 'Trout',      tier: 3,  unlockLevel: 20, xp: 50,  color: '#6c9a8b', accent: QUALITY_COLORS[3] },
  { id: 'fish_carp',       name: 'Carp',       tier: 4,  unlockLevel: 30, xp: 70,  color: '#d4a373', accent: QUALITY_COLORS[4] },
  { id: 'fish_pike',       name: 'Pike',       tier: 5,  unlockLevel: 40, xp: 95,  color: '#52796f', accent: QUALITY_COLORS[5] },
  { id: 'fish_salmon',     name: 'Salmon',     tier: 6,  unlockLevel: 50, xp: 125, color: '#748b97', accent: QUALITY_COLORS[6] },
  { id: 'fish_catfish',    name: 'Catfish',    tier: 7,  unlockLevel: 60, xp: 160, color: '#5c6b73', accent: QUALITY_COLORS[7] },
  { id: 'fish_sturgeon',   name: 'Sturgeon',   tier: 8,  unlockLevel: 70, xp: 200, color: '#457b9d', accent: QUALITY_COLORS[8] },
  { id: 'fish_golden_koi', name: 'Golden Koi', tier: 9,  unlockLevel: 80, xp: 250, color: '#f59f00', accent: QUALITY_COLORS[9] },
  { id: 'fish_moonfin',    name: 'Moonfin',    tier: 10, unlockLevel: 90, xp: 310, color: '#4c6ef5', accent: QUALITY_COLORS[10] }
];

export const COOKED_FISH_TIERS = FISH_TIERS.map((f) => ({
  id: f.id.replace('fish_', 'cooked_'),
  name: `Cooked ${f.name}`,
  tier: f.tier,
  unlockLevel: f.unlockLevel,
  sourceId: f.id,
  xp: f.xp * 2,
  color: f.color,
  accent: QUALITY_COLORS[f.tier]
}));

export const FISH_DISH_TIERS = FISH_TIERS.map((f) => ({
  id: f.id.replace('fish_', 'dish_'),
  name: `${f.name} Dish`,
  tier: f.tier,
  unlockLevel: f.unlockLevel,
  sourceId: f.id.replace('fish_', 'cooked_'),
  xp: f.xp * 4,
  color: f.color,
  accent: QUALITY_COLORS[f.tier]
}));

export const TIMBER_TIERS = WOOD_TIERS.map((w) => ({
  id: w.id.replace('wood_', 'timber_'),
  name: `${w.name.replace(/ Wood$/, '')} Timber`,
  tier: w.tier,
  unlockLevel: w.unlockLevel,
  sourceId: w.id,
  color: w.color,
  accent: QUALITY_COLORS[w.tier]
}));

export const BLOCK_TIERS = STONE_TIERS.map((s) => ({
  id: s.id.replace(/^(stone|ore)_/, 'block_'),
  name: `${s.name.replace(/ Ore$/, '')} Block`,
  tier: s.tier,
  unlockLevel: s.unlockLevel,
  sourceId: s.id,
  color: s.color,
  accent: QUALITY_COLORS[s.tier]
}));

export const BAR_TIERS = BLOCK_TIERS.map((b, idx) => {
  const prefix = b.name.replace(/ (Stone )?Block$/, '');
  return {
    id: b.id.replace('block_', 'bar_'),
    name: `${prefix} Bar`,
    tier: b.tier,
    unlockLevel: b.unlockLevel,
    sourceId: b.id,
    xp: (STONE_TIERS[idx]?.xp ?? 25) * 4,
    color: b.color,
    accent: QUALITY_COLORS[b.tier]
  };
});

export const HELMET_TIERS = BAR_TIERS.map((bar, idx) => {
  const prefix = bar.name.replace(/ Bar$/, '');
  return {
    id: bar.id.replace('bar_', 'helm_'),
    name: `${prefix} Helmet`,
    equipSlot: 'head',
    tier: bar.tier,
    unlockLevel: bar.unlockLevel,
    sourceId: bar.id,
    xp: (STONE_TIERS[idx]?.xp ?? 25) * 4,
    stackInv: false,
    stackBox: false,
    color: bar.color,
    accent: QUALITY_COLORS[bar.tier]
  };
});

export const LEGS_TIERS = BAR_TIERS.map((bar, idx) => {
  const prefix = bar.name.replace(/ Bar$/, '');
  return {
    id: bar.id.replace('bar_', 'legs_'),
    name: `${prefix} Legs`,
    equipSlot: 'legs',
    tier: bar.tier,
    unlockLevel: bar.unlockLevel,
    sourceId: bar.id,
    xp: (STONE_TIERS[idx]?.xp ?? 25) * 5,
    stackInv: false,
    stackBox: false,
    color: bar.color,
    accent: QUALITY_COLORS[bar.tier]
  };
});

export const BODY_TIERS = BAR_TIERS.map((bar, idx) => {
  const prefix = bar.name.replace(/ Bar$/, '');
  return {
    id: bar.id.replace('bar_', 'body_'),
    name: `${prefix} Armor`,
    equipSlot: 'body',
    tier: bar.tier,
    unlockLevel: bar.unlockLevel,
    sourceId: bar.id,
    xp: (STONE_TIERS[idx]?.xp ?? 25) * 8,
    stackInv: false,
    stackBox: false,
    color: bar.color,
    accent: QUALITY_COLORS[bar.tier]
  };
});

export const SWORD_TIERS = BAR_TIERS.map((bar, idx) => {
  const prefix = bar.name.replace(/ Bar$/, '');
  return {
    id: bar.id.replace('bar_', 'sword_'),
    name: `${prefix} Sword`,
    equipSlot: 'hand',
    tier: bar.tier,
    unlockLevel: bar.unlockLevel,
    sourceId: bar.id,
    xp: (STONE_TIERS[idx]?.xp ?? 25) * 5,
    stackInv: false,
    stackBox: false,
    color: bar.color,
    accent: QUALITY_COLORS[bar.tier]
  };
});

export const BACKPACK_TIERS = WOOD_TIERS.map((w) => ({
  id: `backpack_${w.tier}`,
  name: `${w.name.replace(/ Wood$/, '')} Backpack`,
  equipSlot: 'bag',
  bagRows: w.tier,
  tier: w.tier,
  unlockLevel: w.unlockLevel,
  stackInv: false,
  stackBox: false,
  color: w.color,
  accent: QUALITY_COLORS[w.tier]
}));

export const MATERIALS_BY_CATEGORY = {
  wood: WOOD_TIERS,
  stone: STONE_TIERS,
  fish: FISH_TIERS,
  cooked_fish: COOKED_FISH_TIERS,
  fish_dish: FISH_DISH_TIERS,
  timber: TIMBER_TIERS,
  block: BLOCK_TIERS,
  bar: BAR_TIERS
};

const MATERIAL_ITEMS = {};
for (const [category, list] of Object.entries(MATERIALS_BY_CATEGORY)) {
  for (const m of list) {
    MATERIAL_ITEMS[m.id] = {
      ...m,
      category,
      stackInv: false,
      stackBox: true
    };
  }
}

export const TOOLS_BY_SKILL = {
  mining: [
    { id: 'pickaxe', name: 'Primitive Pickaxe', equipSlot: 'hand', toolSkill: 'mining', toolTier: 1, unlockLevel: 1, stackInv: false, stackBox: false, color: '#6c757d', accent: QUALITY_COLORS[1] },
    ...STONE_TIERS.slice(1).map((curr, idx) => {
      const prev = STONE_TIERS[idx];
      const tier = curr.tier;
      return {
        id: tier === 2 ? 'stone_pickaxe' : `pickaxe_${tier}`,
        name: `${prev.name.replace(/ (Stone|Ore)$/, '')} Pickaxe`,
        equipSlot: 'hand',
        toolSkill: 'mining',
        toolTier: tier,
        unlockLevel: curr.unlockLevel,
        stackInv: false,
        stackBox: false,
        color: prev.color,
        accent: QUALITY_COLORS[tier]
      };
    })
  ],
  woodcutting: [
    { id: 'hatchet', name: 'Primitive Hatchet', equipSlot: 'hand', toolSkill: 'woodcutting', toolTier: 1, unlockLevel: 1, stackInv: false, stackBox: false, color: '#6c757d', accent: QUALITY_COLORS[1] },
    ...WOOD_TIERS.slice(1).map((curr, idx) => {
      const prev = WOOD_TIERS[idx];
      const tier = curr.tier;
      return {
        id: tier === 2 ? 'stone_hatchet' : `hatchet_${tier}`,
        name: `${prev.name.replace(/ Wood$/, '')} Hatchet`,
        equipSlot: 'hand',
        toolSkill: 'woodcutting',
        toolTier: tier,
        unlockLevel: curr.unlockLevel,
        stackInv: false,
        stackBox: false,
        color: prev.color,
        accent: QUALITY_COLORS[tier]
      };
    })
  ],
  fishing: [
    { id: 'fishing_rod', name: 'Primitive Rod', equipSlot: 'hand', toolSkill: 'fishing', toolTier: 1, unlockLevel: 1, stackInv: false, stackBox: false, color: '#d4a373', accent: QUALITY_COLORS[1] },
    ...FISH_TIERS.slice(1).map((curr, idx) => {
      const prevWood = WOOD_TIERS[idx];
      const tier = curr.tier;
      return {
        id: `rod_${tier}`,
        name: `${prevWood.name.replace(/ Wood$/, '')} Rod`,
        equipSlot: 'hand',
        toolSkill: 'fishing',
        toolTier: tier,
        unlockLevel: curr.unlockLevel,
        stackInv: false,
        stackBox: false,
        color: prevWood.color,
        accent: QUALITY_COLORS[tier]
      };
    })
  ]
};

const TOOL_ITEMS = {};
for (const list of Object.values(TOOLS_BY_SKILL)) {
  for (const t of list) {
    TOOL_ITEMS[t.id] = t;
  }
}

const GEAR_ITEMS = {};
for (const item of [...HELMET_TIERS, ...LEGS_TIERS, ...BODY_TIERS, ...SWORD_TIERS, ...BACKPACK_TIERS]) {
  GEAR_ITEMS[item.id] = item;
}

export const ITEMS = {
  ...MATERIAL_ITEMS,
  ...TOOL_ITEMS,
  ...GEAR_ITEMS,
  backpack_starter: {
    id: 'backpack_starter',
    name: 'Starter Backpack',
    equipSlot: 'bag',
    bagRows: 4,
    tier: 1,
    stackInv: false,
    stackBox: false,
    color: '#8d6e63',
    accent: QUALITY_COLORS[1]
  },
  chest: { id: 'chest', name: 'Chest', stackInv: false, stackBox: true, color: '#996842' },
  stove: { id: 'stove', name: 'Stove', stackInv: false, stackBox: true, color: '#5c677d', accent: '#ff922b' },
  anvil: { id: 'anvil', name: 'Anvil', stackInv: false, stackBox: true, color: '#495057', accent: '#adb5bd' }
};

export function isStackableInInventory() {
  return false; // Nothing stacks inside Backpack
}

export function isStackableInContainer(itemId) {
  return Boolean(ITEMS[itemId]?.stackBox);
}

export function renderItemSvg(itemId) {
  const def = ITEMS[itemId];
  const c = def?.color || '#ccc';
  const a = def?.accent || '#eee';

  if (def?.category === 'wood') {
    return `<svg width="22" height="22" viewBox="0 0 24 24"><rect x="4" y="9" width="16" height="6" rx="2.5" fill="${c}"/><rect x="8" y="9" width="3" height="6" fill="${a}"/><ellipse cx="18" cy="12" rx="2.4" ry="3" fill="${a}"/></svg>`;
  }
  if (def?.category === 'timber') {
    return `<svg width="22" height="22" viewBox="0 0 24 24"><rect x="4" y="6" width="16" height="5" rx="1.5" fill="${c}"/><rect x="4" y="13" width="16" height="5" rx="1.5" fill="${a}"/></svg>`;
  }
  if (def?.category === 'stone') {
    return `<svg width="22" height="22" viewBox="0 0 24 24"><polygon points="6,16 5,10 11,6 18,9 19,16 12,18" fill="${c}"/><polygon points="5,10 11,6 18,9 12,12" fill="${a}"/><circle cx="14" cy="14" r="2" fill="${a}"/></svg>`;
  }
  if (def?.category === 'block') {
    return `<svg width="22" height="22" viewBox="0 0 24 24"><rect x="5" y="6" width="14" height="12" rx="2" fill="${c}" stroke="${a}" stroke-width="1.5"/><line x1="5" y1="12" x2="19" y2="12" stroke="${a}" stroke-width="1.8"/><line x1="12" y1="6" x2="12" y2="12" stroke="${a}" stroke-width="1.8"/></svg>`;
  }
  if (def?.category === 'bar') {
    return `<svg width="22" height="22" viewBox="0 0 24 24"><polygon points="4,15 7,8 17,8 20,15 17,18 7,18" fill="${c}" stroke="${a}" stroke-width="1.4"/><polygon points="7,8 17,8 15,12 9,12" fill="${a}"/></svg>`;
  }
  if (def?.category === 'fish') {
    return `<svg width="22" height="22" viewBox="0 0 24 24"><ellipse cx="13" cy="12" rx="6.5" ry="4" fill="${c}"/><polygon points="7,12 2.5,8 2.5,16" fill="${a}"/><circle cx="16.5" cy="11" r="1" fill="#1b2234"/></svg>`;
  }
  if (def?.category === 'cooked_fish') {
    return `<svg width="22" height="22" viewBox="0 0 24 24"><ellipse cx="13" cy="13.5" rx="6.5" ry="4" fill="${c}" stroke="${a}" stroke-width="1.4"/><polygon points="7,13.5 2.5,9.5 2.5,17.5" fill="${a}"/><path d="M10.5 11.5 L12.5 15.5 M14 11.5 L16 15.5" stroke="#1b2234" stroke-width="1.5" stroke-linecap="round"/><path d="M10 6.5 Q11 4.5 10 3 M15 6.5 Q16 4.5 15 3" fill="none" stroke="${a}" stroke-width="1.4" stroke-linecap="round"/></svg>`;
  }
  if (def?.category === 'fish_dish') {
    return `<svg width="22" height="22" viewBox="0 0 24 24"><ellipse cx="12" cy="14.5" rx="9" ry="5.5" fill="#e9ecef" stroke="${a}" stroke-width="1.6"/><ellipse cx="12" cy="14" rx="5.8" ry="3.2" fill="${c}"/><circle cx="15" cy="13" r="1.4" fill="${a}"/><path d="M9.5 7 Q10.5 5 9.5 3.5 M14.5 7 Q15.5 5 14.5 3.5" fill="none" stroke="${a}" stroke-width="1.4" stroke-linecap="round"/></svg>`;
  }

  if (def?.equipSlot === 'head') {
    return `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M5 14 C5 8, 19 8, 19 14 L19 18 L15 18 L14 14 L10 14 L9 18 L5 18 Z" fill="${c}" stroke="${a}" stroke-width="1.4"/><line x1="12" y1="6" x2="12" y2="12" stroke="${a}" stroke-width="2" stroke-linecap="round"/></svg>`;
  }
  if (def?.equipSlot === 'body') {
    return `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M6 6 L10 5 L12 8 L14 5 L18 6 L20 11 L17 12 L17 19 L7 19 L7 12 L4 11 Z" fill="${c}" stroke="${a}" stroke-width="1.4"/><line x1="12" y1="9" x2="12" y2="18" stroke="${a}" stroke-width="1.5"/></svg>`;
  }
  if (def?.equipSlot === 'legs') {
    return `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M6 5 L18 5 L18 19 L13.5 19 L12 11 L10.5 19 L6 19 Z" fill="${c}" stroke="${a}" stroke-width="1.4"/><line x1="6" y1="8" x2="18" y2="8" stroke="${a}" stroke-width="1.5"/></svg>`;
  }
  if (def?.equipSlot === 'hand' && !def?.toolSkill) {
    return `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M18 4 L19.5 5.5 L9.5 15.5 L8 14 Z" fill="${c}" stroke="${a}" stroke-width="1.2"/><line x1="6.5" y1="12.5" x2="11.5" y2="17.5" stroke="${a}" stroke-width="2.2" stroke-linecap="round"/><line x1="5" y1="19" x2="8.5" y2="15.5" stroke="#8d6e63" stroke-width="2.4" stroke-linecap="round"/></svg>`;
  }

  if (def?.toolSkill === 'mining') {
    return `<svg width="22" height="22" viewBox="0 0 24 24"><line x1="6" y1="18" x2="17" y2="7" stroke="#8d6e63" stroke-width="2.5" stroke-linecap="round"/><path d="M9 5 C14 5, 19 10, 19 15" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round"/><path d="M10 5.5 C14.2 5.8, 18.2 9.8, 18.5 14" fill="none" stroke="${a}" stroke-width="1.6" stroke-linecap="round"/><circle cx="15.5" cy="8.5" r="1.8" fill="${a}"/></svg>`;
  }
  if (def?.toolSkill === 'woodcutting') {
    return `<svg width="22" height="22" viewBox="0 0 24 24"><line x1="6" y1="19" x2="16" y2="7" stroke="#8d6e63" stroke-width="2.5" stroke-linecap="round"/><path d="M13 5 L19 8 L16 13 L12 9 Z" fill="${c}"/><line x1="19" y1="8" x2="16" y2="13" stroke="${a}" stroke-width="2" stroke-linecap="round"/><circle cx="13.5" cy="9.5" r="1.5" fill="${a}"/></svg>`;
  }
  if (def?.toolSkill === 'fishing') {
    return `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M5 19 Q12 7 18 5" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/><line x1="5" y1="19" x2="7.5" y2="15" stroke="${a}" stroke-width="3" stroke-linecap="round"/><line x1="18" y1="5" x2="18" y2="15" stroke="#dee2e6" stroke-width="1.2"/><circle cx="18" cy="16.5" r="2.2" fill="${a}"/></svg>`;
  }

  if (def?.equipSlot === 'bag') {
    return `<svg width="22" height="22" viewBox="0 0 24 24"><rect x="5" y="7" width="14" height="13" rx="3" fill="${c}" stroke="${a}" stroke-width="1.5"/><path d="M9 7 V5 C9 4, 15 4, 15 5 V7" fill="none" stroke="${a}" stroke-width="1.8"/><rect x="7.5" y="12" width="9" height="5" rx="1.5" fill="${a}"/></svg>`;
  }

  if (itemId === 'chest') {
    return `<svg width="22" height="22" viewBox="0 0 24 24"><rect x="4" y="8" width="16" height="11" rx="2" fill="#7c5333"/><rect x="4" y="5" width="16" height="6" rx="2" fill="${c}"/><rect x="10.5" y="9.5" width="3" height="3.5" rx="0.6" fill="#fcc419"/></svg>`;
  }
  if (itemId === 'stove') {
    return `<svg width="22" height="22" viewBox="0 0 24 24"><rect x="5" y="7" width="14" height="13" rx="2" fill="#3d4450" stroke="#747d8c" stroke-width="1.4"/><rect x="7" y="4" width="3" height="4" rx="1" fill="#495057"/><circle cx="12" cy="14" r="3.5" fill="#1e2229"/><path d="M12 11.2 C13.3 12.6, 13.8 14.2, 12 16 C10.2 14.2, 10.7 12.6, 12 11.2 Z" fill="${a}"/></svg>`;
  }
  if (itemId === 'anvil') {
    return `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M3 8 L20 8 L20 11 C20 13, 17.5 14.5, 15 14.5 L15 17 L18 20 L6 20 L9 17 L9 14.5 C6.5 14.5, 5 12.5, 5 11 L2 9.5 Z" fill="${c}" stroke="${a}" stroke-width="1.3"/></svg>`;
  }
  return `<svg width="22" height="22" viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="3" fill="${c}"/></svg>`;
}