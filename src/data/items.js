export const WOOD_TIERS = [
  { id: 'wood_pine',     name: 'Pine Wood',     tier: 1,  unlockLevel: 1,  xp: 25,  color: '#b07d4f', accent: '#ddb892' },
  { id: 'wood_birch',    name: 'Birch Wood',    tier: 2,  unlockLevel: 10, xp: 35,  color: '#e6ccb2', accent: '#582f0e' },
  { id: 'wood_oak',      name: 'Oak Wood',      tier: 3,  unlockLevel: 20, xp: 50,  color: '#8d5b34', accent: '#c38e60' },
  { id: 'wood_maple',    name: 'Maple Wood',    tier: 4,  unlockLevel: 30, xp: 70,  color: '#b5653b', accent: '#e29578' },
  { id: 'wood_ash',      name: 'Ash Wood',      tier: 5,  unlockLevel: 40, xp: 95,  color: '#a59e8c', accent: '#d8d2c5' },
  { id: 'wood_cedar',    name: 'Cedar Wood',    tier: 6,  unlockLevel: 50, xp: 125, color: '#9c4a35', accent: '#d47963' },
  { id: 'wood_walnut',   name: 'Walnut Wood',   tier: 7,  unlockLevel: 60, xp: 160, color: '#5c3a21', accent: '#8f613d' },
  { id: 'wood_mahogany', name: 'Mahogany Wood', tier: 8,  unlockLevel: 70, xp: 200, color: '#7f2ccb', accent: '#c77dff' },
  { id: 'wood_ironwood', name: 'Ironwood',      tier: 9,  unlockLevel: 80, xp: 250, color: '#4a5568', accent: '#a0aec0' },
  { id: 'wood_elder',    name: 'Elderwood',     tier: 10, unlockLevel: 90, xp: 310, color: '#2b9348', accent: '#80ed99' }
];

export const STONE_TIERS = [
  { id: 'stone_rough',   name: 'Rough Stone',   tier: 1,  unlockLevel: 1,  xp: 25,  color: '#8d99ae', accent: '#bfc8d6' },
  { id: 'stone_slate',   name: 'Slate Stone',   tier: 2,  unlockLevel: 10, xp: 35,  color: '#5c677d', accent: '#979dac' },
  { id: 'ore_copper',    name: 'Copper Ore',    tier: 3,  unlockLevel: 20, xp: 50,  color: '#7d8597', accent: '#d97742' },
  { id: 'ore_tin',       name: 'Tin Ore',       tier: 4,  unlockLevel: 30, xp: 70,  color: '#6c757d', accent: '#e9ecef' },
  { id: 'ore_iron',      name: 'Iron Ore',      tier: 5,  unlockLevel: 40, xp: 95,  color: '#596068', accent: '#adb5bd' },
  { id: 'ore_silver',    name: 'Silver Ore',    tier: 6,  unlockLevel: 50, xp: 125, color: '#6c757d', accent: '#f8f9fa' },
  { id: 'ore_gold',      name: 'Gold Ore',      tier: 7,  unlockLevel: 60, xp: 160, color: '#6c757d', accent: '#ffd43b' },
  { id: 'ore_cobalt',    name: 'Cobalt Ore',    tier: 8,  unlockLevel: 70, xp: 200, color: '#495057', accent: '#4dabf7' },
  { id: 'ore_titanium',  name: 'Titanium Ore',  tier: 9,  unlockLevel: 80, xp: 250, color: '#495057', accent: '#a5f3fc' },
  { id: 'ore_starstone', name: 'Starstone Ore', tier: 10, unlockLevel: 90, xp: 310, color: '#3b3355', accent: '#c084fc' }
];

export const FISH_TIERS = [
  { id: 'fish_minnow',     name: 'Minnow',     tier: 1,  unlockLevel: 1,  xp: 25,  color: '#adb5bd', accent: '#dee2e6' },
  { id: 'fish_perch',      name: 'Perch',      tier: 2,  unlockLevel: 10, xp: 35,  color: '#74c69d', accent: '#d8f3dc' },
  { id: 'fish_trout',      name: 'Trout',      tier: 3,  unlockLevel: 20, xp: 50,  color: '#6c9a8b', accent: '#f4a261' },
  { id: 'fish_carp',       name: 'Carp',       tier: 4,  unlockLevel: 30, xp: 70,  color: '#d4a373', accent: '#faedcd' },
  { id: 'fish_pike',       name: 'Pike',       tier: 5,  unlockLevel: 40, xp: 95,  color: '#52796f', accent: '#cad2c5' },
  { id: 'fish_salmon',     name: 'Salmon',     tier: 6,  unlockLevel: 50, xp: 125, color: '#e07a5f', accent: '#f4a261' },
  { id: 'fish_catfish',    name: 'Catfish',    tier: 7,  unlockLevel: 60, xp: 160, color: '#5c6b73', accent: '#9db4c0' },
  { id: 'fish_sturgeon',   name: 'Sturgeon',   tier: 8,  unlockLevel: 70, xp: 200, color: '#457b9d', accent: '#a8dadc' },
  { id: 'fish_golden_koi', name: 'Golden Koi', tier: 9,  unlockLevel: 80, xp: 250, color: '#f59f00', accent: '#ffe066' },
  { id: 'fish_moonfin',    name: 'Moonfin',    tier: 10, unlockLevel: 90, xp: 310, color: '#748ffc', accent: '#dbe4ff' }
];

export const TIMBER_TIERS = WOOD_TIERS.map((w) => ({
  id: w.id.replace('wood_', 'timber_'),
  name: `${w.name.replace(/ Wood$/, '')} Timber`,
  tier: w.tier,
  unlockLevel: w.unlockLevel,
  sourceId: w.id,
  color: w.color,
  accent: w.accent
}));

export const BLOCK_TIERS = STONE_TIERS.map((s) => ({
  id: s.id.replace(/^(stone|ore)_/, 'block_'),
  name: `${s.name.replace(/ Ore$/, '')} Block`,
  tier: s.tier,
  unlockLevel: s.unlockLevel,
  sourceId: s.id,
  color: s.color,
  accent: s.accent
}));

export const MATERIALS_BY_CATEGORY = {
  wood: WOOD_TIERS,
  stone: STONE_TIERS,
  fish: FISH_TIERS,
  timber: TIMBER_TIERS,
  block: BLOCK_TIERS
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
    { id: 'pickaxe', name: 'Primitive Pickaxe', toolSkill: 'mining', toolTier: 1, unlockLevel: 1, stackInv: false, stackBox: false, color: '#adb5bd' },
    ...STONE_TIERS.slice(1).map((curr, idx) => {
      const prev = STONE_TIERS[idx];
      const tier = curr.tier;
      return {
        id: tier === 2 ? 'stone_pickaxe' : `pickaxe_${tier}`,
        name: `${prev.name.replace(/ (Stone|Ore)$/, '')} Pickaxe`,
        toolSkill: 'mining',
        toolTier: tier,
        unlockLevel: curr.unlockLevel,
        stackInv: false,
        stackBox: false,
        color: prev.accent
      };
    })
  ],
  woodcutting: [
    { id: 'hatchet', name: 'Primitive Hatchet', toolSkill: 'woodcutting', toolTier: 1, unlockLevel: 1, stackInv: false, stackBox: false, color: '#d08c60' },
    ...WOOD_TIERS.slice(1).map((curr, idx) => {
      const prev = WOOD_TIERS[idx];
      const tier = curr.tier;
      return {
        id: tier === 2 ? 'stone_hatchet' : `hatchet_${tier}`,
        name: `${prev.name.replace(/ Wood$/, '')} Hatchet`,
        toolSkill: 'woodcutting',
        toolTier: tier,
        unlockLevel: curr.unlockLevel,
        stackInv: false,
        stackBox: false,
        color: prev.color
      };
    })
  ],
  fishing: [
    { id: 'fishing_rod', name: 'Primitive Rod', toolSkill: 'fishing', toolTier: 1, unlockLevel: 1, stackInv: false, stackBox: false, color: '#d4a373', accent: '#74c0fc' },
    ...FISH_TIERS.slice(1).map((curr, idx) => {
      const prevWood = WOOD_TIERS[idx];
      const prevFish = FISH_TIERS[idx];
      const tier = curr.tier;
      return {
        id: `rod_${tier}`,
        name: `${prevWood.name.replace(/ Wood$/, '')} Rod`,
        toolSkill: 'fishing',
        toolTier: tier,
        unlockLevel: curr.unlockLevel,
        stackInv: false,
        stackBox: false,
        color: prevWood.color,
        accent: prevFish.accent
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

export const ITEMS = {
  ...MATERIAL_ITEMS,
  ...TOOL_ITEMS,
  chest: { id: 'chest', name: 'Chest', stackInv: false, stackBox: true, color: '#996842' }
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
    return `<svg width="22" height="22" viewBox="0 0 24 24"><rect x="4" y="9" width="16" height="6" rx="2.5" fill="${c}"/><ellipse cx="18" cy="12" rx="2" ry="3" fill="${a}"/></svg>`;
  }
  if (def?.category === 'timber') {
    return `<svg width="22" height="22" viewBox="0 0 24 24"><rect x="4" y="6" width="16" height="5" rx="1.5" fill="${c}"/><rect x="4" y="13" width="16" height="5" rx="1.5" fill="${a}"/></svg>`;
  }
  if (def?.category === 'stone') {
    return `<svg width="22" height="22" viewBox="0 0 24 24"><polygon points="6,16 5,10 11,6 18,9 19,16 12,18" fill="${c}"/><polygon points="5,10 11,6 18,9 12,12" fill="${a}"/><circle cx="14" cy="14" r="1.6" fill="${a}"/></svg>`;
  }
  if (def?.category === 'block') {
    return `<svg width="22" height="22" viewBox="0 0 24 24"><rect x="5" y="6" width="14" height="12" rx="2" fill="${c}"/><line x1="5" y1="12" x2="19" y2="12" stroke="${a}" stroke-width="1.6"/><line x1="12" y1="6" x2="12" y2="12" stroke="${a}" stroke-width="1.6"/></svg>`;
  }
  if (def?.category === 'fish') {
    return `<svg width="22" height="22" viewBox="0 0 24 24"><ellipse cx="13" cy="12" rx="6.5" ry="4" fill="${c}"/><polygon points="7,12 3,8.5 3,15.5" fill="${a}"/><circle cx="16.5" cy="11" r="1" fill="#1b2234"/></svg>`;
  }

  if (def?.toolSkill === 'mining') {
    return `<svg width="22" height="22" viewBox="0 0 24 24"><line x1="6" y1="18" x2="17" y2="7" stroke="#8d6e63" stroke-width="2.5" stroke-linecap="round"/><path d="M9 5 C14 5, 19 10, 19 15" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/></svg>`;
  }
  if (def?.toolSkill === 'woodcutting') {
    const blade = def.toolTier === 1 ? '#adb5bd' : c;
    return `<svg width="22" height="22" viewBox="0 0 24 24"><line x1="6" y1="19" x2="16" y2="7" stroke="#8d6e63" stroke-width="2.5" stroke-linecap="round"/><path d="M13 5 L19 8 L16 13 L12 9 Z" fill="${blade}"/></svg>`;
  }
  if (def?.toolSkill === 'fishing') {
    return `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M5 19 Q12 7 18 5" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/><line x1="18" y1="5" x2="18" y2="15" stroke="#dee2e6" stroke-width="1.2"/><circle cx="18" cy="16.5" r="1.5" fill="${a}"/></svg>`;
  }

  if (itemId === 'chest') {
    return `<svg width="22" height="22" viewBox="0 0 24 24"><rect x="4" y="8" width="16" height="11" rx="2" fill="#7c5333"/><rect x="4" y="5" width="16" height="6" rx="2" fill="${c}"/><rect x="10.5" y="9.5" width="3" height="3.5" rx="0.6" fill="#fcc419"/></svg>`;
  }
  return `<svg width="22" height="22" viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="3" fill="${c}"/></svg>`;
}