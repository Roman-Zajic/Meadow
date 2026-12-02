import { ITEMS_DATA } from './dataLoader.js';

export const QUALITY_COLORS = ITEMS_DATA.qualityColors;

export const WOOD_TIERS = ITEMS_DATA.tiers.map((t) => ({ ...t.wood, tier: t.tier, unlockLevel: t.unlockLevel, xp: t.xp, accent: QUALITY_COLORS[t.tier] }));
export const STONE_TIERS = ITEMS_DATA.tiers.map((t) => ({ ...t.stone, tier: t.tier, unlockLevel: t.unlockLevel, xp: t.xp, accent: QUALITY_COLORS[t.tier] }));
export const FISH_TIERS = ITEMS_DATA.tiers.map((t) => ({ ...t.fish, tier: t.tier, unlockLevel: t.unlockLevel, xp: t.xp, accent: QUALITY_COLORS[t.tier] }));
export const HERB_TIERS = ITEMS_DATA.tiers.map((t) => ({ ...t.herb, tier: t.tier, unlockLevel: t.unlockLevel, xp: t.xp, accent: QUALITY_COLORS[t.tier] }));
export const ANIMAL_TIERS = ITEMS_DATA.tiers.map((t) => ({ ...t.animal, tier: t.tier, unlockLevel: t.unlockLevel, xp: t.xp, accent: QUALITY_COLORS[t.tier] }));

export const TIMBER_TIERS = WOOD_TIERS.map((w) => ({
  id: w.id.replace('wood_', 'timber_'),
  name: `${w.name.replace(/ Wood$/, '')} Timber`,
  tier: w.tier, unlockLevel: w.unlockLevel, sourceId: w.id, color: w.color, accent: w.accent
}));

export const BLOCK_TIERS = STONE_TIERS.map((s) => ({
  id: s.id.replace(/^(stone|ore)_/, 'block_'),
  name: `${s.name.replace(/ Ore$/, '')} Block`,
  tier: s.tier, unlockLevel: s.unlockLevel, sourceId: s.id, color: s.color, accent: s.accent
}));

export const COOKED_FISH_TIERS = FISH_TIERS.map((f) => ({
  id: f.id.replace('fish_', 'cooked_'),
  name: `Cooked ${f.name}`,
  tier: f.tier, unlockLevel: f.unlockLevel, sourceId: f.id, xp: f.xp * 2, color: f.color, accent: f.accent
}));

export const FISH_DISH_TIERS = FISH_TIERS.map((f) => ({
  id: f.id.replace('fish_', 'dish_'),
  name: `${f.name} Dish`,
  tier: f.tier, unlockLevel: f.unlockLevel, sourceId: f.id.replace('fish_', 'cooked_'), xp: f.xp * 4, color: f.color, accent: f.accent
}));

export const MEAT_TIERS = ANIMAL_TIERS.map((a) => ({
  id: `meat_${a.id}`,
  name: `Raw ${a.name}`,
  tier: a.tier, unlockLevel: a.unlockLevel, xp: a.xp, color: a.color, accent: a.accent
}));

export const COOKED_MEAT_TIERS = ANIMAL_TIERS.map((a) => ({
  id: `cooked_meat_${a.id}`,
  name: `Cooked ${a.name}`,
  tier: a.tier, unlockLevel: a.unlockLevel, sourceId: `meat_${a.id}`, xp: a.xp * 2, color: a.color, accent: a.accent
}));

export const MEAT_DISH_TIERS = ANIMAL_TIERS.map((a) => ({
  id: `dish_meat_${a.id}`,
  name: `${a.name} Roast`,
  tier: a.tier, unlockLevel: a.unlockLevel, sourceId: `cooked_meat_${a.id}`, xp: a.xp * 4, color: a.color, accent: a.accent
}));

export const RAWHIDE_TIERS = ANIMAL_TIERS.map((a) => ({
  id: `hide_${a.id}`,
  name: `${a.name} Rawhide`,
  tier: a.tier, unlockLevel: a.unlockLevel, xp: a.xp, color: a.color, accent: a.accent
}));

export const LEATHER_TIERS = ANIMAL_TIERS.map((a) => ({
  id: `leather_${a.id}`,
  name: `${a.name} Leather`,
  tier: a.tier, unlockLevel: a.unlockLevel, sourceId: `hide_${a.id}`, xp: a.xp * 4, color: a.color, accent: a.accent
}));

export const BAR_TIERS = BLOCK_TIERS.map((b, idx) => ({
  id: b.id.replace('block_', 'bar_'),
  name: `${b.name.replace(/ (Stone )?Block$/, '')} Bar`,
  tier: b.tier, unlockLevel: b.unlockLevel, sourceId: b.id, xp: STONE_TIERS[idx].xp * 4, color: b.color, accent: b.accent
}));

export const HERB_BUNDLE_TIERS = HERB_TIERS.map((h) => ({
  id: h.id.replace('herb_', 'bundle_'),
  name: `${h.name} Bundle`,
  tier: h.tier, unlockLevel: h.unlockLevel, sourceId: h.id, xp: h.xp * 4, color: h.color, accent: h.accent
}));

export const POTION_TIERS = HERB_TIERS.map((h) => ({
  id: h.id.replace('herb_', 'potion_'),
  name: `${h.name} Potion`,
  tier: h.tier, unlockLevel: h.unlockLevel, sourceId: h.id.replace('herb_', 'bundle_'), xp: h.xp * 6, color: h.color, accent: h.accent
}));

function mapGear(tiers, prefix, suffix, equipSlot, xpMult, stripRegex = / (Bar|Wood)$/, extra = {}) {
  return tiers.map((t, idx) => ({
    id: t.id.replace(/^(bar|wood|leather)_/, `${prefix}_`),
    name: `${t.name.replace(stripRegex, '')} ${suffix}`,
    equipSlot,
    tier: t.tier,
    unlockLevel: t.unlockLevel,
    sourceId: t.id,
    xp: tiers[idx].xp ? Math.round((STONE_TIERS[idx].xp) * xpMult) : 0,
    stackInv: false,
    stackBox: false,
    color: t.color,
    accent: t.accent,
    ...extra
  }));
}

export const HELMET_TIERS = mapGear(BAR_TIERS, 'helm', 'Helmet', 'head', 4);
export const LEGS_TIERS = mapGear(BAR_TIERS, 'legs', 'Legs', 'legs', 5);
export const BODY_TIERS = mapGear(BAR_TIERS, 'body', 'Armor', 'body', 8);
export const SWORD_TIERS = mapGear(BAR_TIERS, 'sword', 'Sword', 'hand', 5).map((s) => ({
  ...s,
  toolSkill: 'hunting',
  toolTier: s.tier
}));

export const LEATHER_HELMET_TIERS = mapGear(LEATHER_TIERS, 'lhelm', 'Leather Hood', 'head', 4, / Leather$/);
export const LEATHER_LEGS_TIERS = mapGear(LEATHER_TIERS, 'llegs', 'Leather Legs', 'legs', 5, / Leather$/);
export const LEATHER_BODY_TIERS = mapGear(LEATHER_TIERS, 'lbody', 'Leather Armor', 'body', 8, / Leather$/);
export const SLING_TIERS = mapGear(LEATHER_TIERS, 'sling', 'Sling', 'hand', 5, / Leather$/).map((s) => ({
  ...s,
  toolSkill: 'hunting',
  toolTier: s.tier
}));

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
  accent: w.accent
}));

export const MATERIALS_BY_CATEGORY = {
  wood: WOOD_TIERS,
  stone: STONE_TIERS,
  fish: FISH_TIERS,
  herb: HERB_TIERS,
  meat: MEAT_TIERS,
  rawhide: RAWHIDE_TIERS,
  cooked_fish: COOKED_FISH_TIERS,
  fish_dish: FISH_DISH_TIERS,
  cooked_meat: COOKED_MEAT_TIERS,
  meat_dish: MEAT_DISH_TIERS,
  timber: TIMBER_TIERS,
  block: BLOCK_TIERS,
  bar: BAR_TIERS,
  leather: LEATHER_TIERS,
  herb_bundle: HERB_BUNDLE_TIERS,
  potion: POTION_TIERS
};

const MATERIAL_ITEMS = {};
for (const [category, list] of Object.entries(MATERIALS_BY_CATEGORY)) {
  for (const m of list) {
    MATERIAL_ITEMS[m.id] = { ...m, category, stackInv: false, stackBox: true };
  }
}

function buildToolLine(skill, baseId, baseName, baseColor, sourceTiers, idPrefix, stripRegex) {
  return [
    { id: baseId, name: baseName, equipSlot: 'hand', toolSkill: skill, toolTier: 1, unlockLevel: 1, stackInv: false, stackBox: false, color: baseColor, accent: QUALITY_COLORS[1] },
    ...sourceTiers.slice(1).map((curr, idx) => {
      const prev = sourceTiers[idx];
      const tier = curr.tier;
      const id = tier === 2 && (idPrefix === 'pickaxe' || idPrefix === 'hatchet') ? `stone_${idPrefix}` : `${idPrefix}_${tier}`;
      return {
        id,
        name: `${prev.name.replace(stripRegex, '')} ${baseName.split(' ').pop()}`,
        equipSlot: 'hand',
        toolSkill: skill,
        toolTier: tier,
        unlockLevel: curr.unlockLevel,
        stackInv: false,
        stackBox: false,
        color: prev.color,
        accent: QUALITY_COLORS[tier]
      };
    })
  ];
}

export const TOOLS_BY_SKILL = {
  mining:      buildToolLine('mining',      'pickaxe',     'Primitive Pickaxe', '#6c757d', STONE_TIERS, 'pickaxe', / (Stone|Ore)$/),
  woodcutting: buildToolLine('woodcutting', 'hatchet',     'Primitive Hatchet', '#6c757d', WOOD_TIERS,  'hatchet', / Wood$/),
  fishing:     buildToolLine('fishing',     'fishing_rod', 'Primitive Rod',     '#d4a373', WOOD_TIERS,  'rod',     / Wood$/),
  foraging:    buildToolLine('foraging',    'sickle',      'Primitive Sickle',  '#6c757d', STONE_TIERS, 'sickle',  / (Stone|Ore)$/)
};

const TOOL_AND_GEAR = {};
for (const item of [
  ...Object.values(TOOLS_BY_SKILL).flat(),
  ...HELMET_TIERS, ...LEGS_TIERS, ...BODY_TIERS, ...SWORD_TIERS,
  ...LEATHER_HELMET_TIERS, ...LEATHER_LEGS_TIERS, ...LEATHER_BODY_TIERS, ...SLING_TIERS,
  ...BACKPACK_TIERS
]) {
  TOOL_AND_GEAR[item.id] = item;
}

const STANDALONE = {};
for (const [id, item] of Object.entries(ITEMS_DATA.standaloneItems)) {
  STANDALONE[id] = { ...item, accent: item.accent || QUALITY_COLORS[1] };
}

export const ITEMS = { ...MATERIAL_ITEMS, ...TOOL_AND_GEAR, ...STANDALONE };

export function isStackableInInventory() {
  return false;
}

export function isStackableInContainer(itemId) {
  return Boolean(ITEMS[itemId]?.stackBox);
}

export function renderItemSvg(itemId, tier = null) {
  const def = ITEMS[itemId];
  const tierMat = tier
    ? (itemId === 'anvil' ? BAR_TIERS[tier - 1] : TIMBER_TIERS[tier - 1])
    : null;
  const c = tierMat?.color || def?.color || '#ccc';
  const a = (tier ? QUALITY_COLORS[tier] : null) || def?.accent || '#eee';

  switch (def?.category) {
    case 'wood':        return `<svg width="22" height="22" viewBox="0 0 24 24"><rect x="4" y="9" width="16" height="6" rx="2.5" fill="${c}"/><rect x="8" y="9" width="3" height="6" fill="${a}"/><ellipse cx="18" cy="12" rx="2.4" ry="3" fill="${a}"/></svg>`;
    case 'timber':      return `<svg width="22" height="22" viewBox="0 0 24 24"><rect x="4" y="6" width="16" height="5" rx="1.5" fill="${c}"/><rect x="4" y="13" width="16" height="5" rx="1.5" fill="${a}"/></svg>`;
    case 'stone':       return `<svg width="22" height="22" viewBox="0 0 24 24"><polygon points="6,16 5,10 11,6 18,9 19,16 12,18" fill="${c}"/><polygon points="5,10 11,6 18,9 12,12" fill="${a}"/><circle cx="14" cy="14" r="2" fill="${a}"/></svg>`;
    case 'block':       return `<svg width="22" height="22" viewBox="0 0 24 24"><rect x="5" y="6" width="14" height="12" rx="2" fill="${c}" stroke="${a}" stroke-width="1.5"/><line x1="5" y1="12" x2="19" y2="12" stroke="${a}" stroke-width="1.8"/><line x1="12" y1="6" x2="12" y2="12" stroke="${a}" stroke-width="1.8"/></svg>`;
    case 'bar':         return `<svg width="22" height="22" viewBox="0 0 24 24"><polygon points="4,15 7,8 17,8 20,15 17,18 7,18" fill="${c}" stroke="${a}" stroke-width="1.4"/><polygon points="7,8 17,8 15,12 9,12" fill="${a}"/></svg>`;
    case 'fish':        return `<svg width="22" height="22" viewBox="0 0 24 24"><ellipse cx="13" cy="12" rx="6.5" ry="4" fill="${c}"/><polygon points="7,12 2.5,8 2.5,16" fill="${a}"/><circle cx="16.5" cy="11" r="1" fill="#1b2234"/></svg>`;
    case 'cooked_fish': return `<svg width="22" height="22" viewBox="0 0 24 24"><ellipse cx="13" cy="13.5" rx="6.5" ry="4" fill="${c}" stroke="${a}" stroke-width="1.4"/><polygon points="7,13.5 2.5,9.5 2.5,17.5" fill="${a}"/><path d="M10.5 11.5 L12.5 15.5 M14 11.5 L16 15.5" stroke="#1b2234" stroke-width="1.5" stroke-linecap="round"/><path d="M10 6.5 Q11 4.5 10 3 M15 6.5 Q16 4.5 15 3" fill="none" stroke="${a}" stroke-width="1.4" stroke-linecap="round"/></svg>`;
    case 'fish_dish':   return `<svg width="22" height="22" viewBox="0 0 24 24"><ellipse cx="12" cy="14.5" rx="9" ry="5.5" fill="#e9ecef" stroke="${a}" stroke-width="1.6"/><ellipse cx="12" cy="14" rx="5.8" ry="3.2" fill="${c}"/><circle cx="15" cy="13" r="1.4" fill="${a}"/><path d="M9.5 7 Q10.5 5 9.5 3.5 M14.5 7 Q15.5 5 14.5 3.5" fill="none" stroke="${a}" stroke-width="1.4" stroke-linecap="round"/></svg>`;
    case 'meat':        return `<svg width="22" height="22" viewBox="0 0 24 24"><ellipse cx="13.5" cy="12" rx="6.5" ry="4.5" fill="#c94a4a" stroke="${a}" stroke-width="1.4"/><rect x="4" y="10.5" width="4.5" height="3" rx="1.2" fill="#f1f3f5"/><circle cx="15" cy="11.5" r="1.6" fill="#f8d7da"/></svg>`;
    case 'cooked_meat': return `<svg width="22" height="22" viewBox="0 0 24 24"><ellipse cx="13.5" cy="13" rx="6.5" ry="4.5" fill="#9c4f2b" stroke="${a}" stroke-width="1.4"/><rect x="4" y="11.5" width="4.5" height="3" rx="1.2" fill="#e9ecef"/><path d="M11 11 L13 15 M15 11 L17 15" stroke="#4a2210" stroke-width="1.5" stroke-linecap="round"/><path d="M11 6.5 Q12 4.5 11 3 M15.5 6.5 Q16.5 4.5 15.5 3" fill="none" stroke="${a}" stroke-width="1.4" stroke-linecap="round"/></svg>`;
    case 'meat_dish':   return `<svg width="22" height="22" viewBox="0 0 24 24"><ellipse cx="12" cy="14.5" rx="9" ry="5.5" fill="#e9ecef" stroke="${a}" stroke-width="1.6"/><ellipse cx="12" cy="13.5" rx="5.5" ry="3.2" fill="#8c4a27"/><circle cx="15.5" cy="13" r="1.4" fill="#51cf66"/><path d="M9.5 7 Q10.5 5 9.5 3.5 M14.5 7 Q15.5 5 14.5 3.5" fill="none" stroke="${a}" stroke-width="1.4" stroke-linecap="round"/></svg>`;
    case 'rawhide':     return `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M6 6 L10 8 L14 8 L18 6 L17 11 L19 17 L15 16 L9 16 L5 17 L7 11 Z" fill="${c}" stroke="${a}" stroke-width="1.3"/></svg>`;
    case 'leather':     return `<svg width="22" height="22" viewBox="0 0 24 24"><rect x="5" y="6" width="14" height="12" rx="2.5" fill="${c}" stroke="${a}" stroke-width="1.5"/><path d="M5 10 H19" stroke="${a}" stroke-width="1.4"/><circle cx="15" cy="14" r="1.4" fill="${a}"/></svg>`;
    case 'herb':        return `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M12 20 V9" stroke="#52b788" stroke-width="2" stroke-linecap="round"/><path d="M12 15 Q7 13 6 9 Q10 9 12 13" fill="#40916c"/><path d="M12 13 Q17 11 18 7 Q14 7 12 11" fill="#52b788"/><circle cx="12" cy="7" r="3" fill="${c}" stroke="${a}" stroke-width="1.3"/></svg>`;
    case 'herb_bundle': return `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M7 18 L11 6 M12 18 L12 5 M17 18 L13 6" stroke="#40916c" stroke-width="2.4" stroke-linecap="round"/><circle cx="10" cy="6" r="2.2" fill="${c}"/><circle cx="14" cy="6.5" r="2.2" fill="${c}"/><rect x="8.5" y="12.5" width="7" height="3" rx="1" fill="${a}"/></svg>`;
    case 'potion':      return `<svg width="22" height="22" viewBox="0 0 24 24"><rect x="10" y="3" width="4" height="3" rx="0.8" fill="#d4a373"/><path d="M10 6 H14 L14 9 L18 14.5 A5.5 5.5 0 1 1 6 14.5 L10 9 Z" fill="#1e293b" stroke="${a}" stroke-width="1.4"/><path d="M7.5 14.5 A4.5 4.5 0 0 0 16.5 14.5 Z" fill="${c}"/><circle cx="10.5" cy="14" r="1.1" fill="${a}"/></svg>`;
  }

  if (itemId?.startsWith('sling_'))    return `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M5 17 Q9 8 15 6" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/><path d="M7 19 Q15 16 19 8" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/><ellipse cx="16.5" cy="7.5" rx="3.2" ry="2.2" transform="rotate(-35 16.5 7.5)" fill="${c}" stroke="${a}" stroke-width="1.3"/><circle cx="16.5" cy="7.5" r="1.3" fill="${a}"/></svg>`;
  if (def?.toolSkill === 'mining')      return `<svg width="22" height="22" viewBox="0 0 24 24"><line x1="6" y1="18" x2="17" y2="7" stroke="#8d6e63" stroke-width="2.5" stroke-linecap="round"/><path d="M9 5 C14 5, 19 10, 19 15" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round"/><path d="M10 5.5 C14.2 5.8, 18.2 9.8, 18.5 14" fill="none" stroke="${a}" stroke-width="1.6" stroke-linecap="round"/><circle cx="15.5" cy="8.5" r="1.8" fill="${a}"/></svg>`;
  if (def?.toolSkill === 'woodcutting') return `<svg width="22" height="22" viewBox="0 0 24 24"><line x1="6" y1="19" x2="16" y2="7" stroke="#8d6e63" stroke-width="2.5" stroke-linecap="round"/><path d="M13 5 L19 8 L16 13 L12 9 Z" fill="${c}"/><line x1="19" y1="8" x2="16" y2="13" stroke="${a}" stroke-width="2" stroke-linecap="round"/><circle cx="13.5" cy="9.5" r="1.5" fill="${a}"/></svg>`;
  if (def?.toolSkill === 'fishing')     return `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M5 19 Q12 7 18 5" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/><line x1="5" y1="19" x2="7.5" y2="15" stroke="${a}" stroke-width="3" stroke-linecap="round"/><line x1="18" y1="5" x2="18" y2="15" stroke="#dee2e6" stroke-width="1.2"/><circle cx="18" cy="16.5" r="2.2" fill="${a}"/></svg>`;
  if (def?.toolSkill === 'foraging')    return `<svg width="22" height="22" viewBox="0 0 24 24"><line x1="6" y1="19" x2="10" y2="13" stroke="#8d6e63" stroke-width="2.8" stroke-linecap="round"/><path d="M10 13 C9 7, 15 4, 19 6 C15 8, 14 11, 13 13 Z" fill="${c}" stroke="${a}" stroke-width="1.4"/></svg>`;

  if (def?.equipSlot === 'head') return `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M5 14 C5 8, 19 8, 19 14 L19 18 L15 18 L14 14 L10 14 L9 18 L5 18 Z" fill="${c}" stroke="${a}" stroke-width="1.4"/><line x1="12" y1="6" x2="12" y2="12" stroke="${a}" stroke-width="2" stroke-linecap="round"/></svg>`;
  if (def?.equipSlot === 'body') return `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M6 6 L10 5 L12 8 L14 5 L18 6 L20 11 L17 12 L17 19 L7 19 L7 12 L4 11 Z" fill="${c}" stroke="${a}" stroke-width="1.4"/><line x1="12" y1="9" x2="12" y2="18" stroke="${a}" stroke-width="1.5"/></svg>`;
  if (def?.equipSlot === 'legs') return `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M6 5 L18 5 L18 19 L13.5 19 L12 11 L10.5 19 L6 19 Z" fill="${c}" stroke="${a}" stroke-width="1.4"/><line x1="6" y1="8" x2="18" y2="8" stroke="${a}" stroke-width="1.5"/></svg>`;
  if (def?.equipSlot === 'hand') return `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M18 4 L19.5 5.5 L9.5 15.5 L8 14 Z" fill="${c}" stroke="${a}" stroke-width="1.2"/><line x1="6.5" y1="12.5" x2="11.5" y2="17.5" stroke="${a}" stroke-width="2.2" stroke-linecap="round"/><line x1="5" y1="19" x2="8.5" y2="15.5" stroke="#8d6e63" stroke-width="2.4" stroke-linecap="round"/></svg>`;
  if (def?.equipSlot === 'bag')  return `<svg width="22" height="22" viewBox="0 0 24 24"><rect x="5" y="7" width="14" height="13" rx="3" fill="${c}" stroke="${a}" stroke-width="1.5"/><path d="M9 7 V5 C9 4, 15 4, 15 5 V7" fill="none" stroke="${a}" stroke-width="1.8"/><rect x="7.5" y="12" width="9" height="5" rx="1.5" fill="${a}"/></svg>`;

  if (itemId === 'chest')         return `<svg width="22" height="22" viewBox="0 0 24 24"><rect x="4" y="8" width="16" height="11" rx="2" fill="#7c5333"/><rect x="4" y="5" width="16" height="6" rx="2" fill="${c}"/><rect x="10.5" y="9.5" width="3" height="3.5" rx="0.6" fill="#fcc419"/></svg>`;
  if (itemId === 'stove')         return `<svg width="22" height="22" viewBox="0 0 24 24"><rect x="5" y="7" width="14" height="13" rx="2" fill="#3d4450" stroke="${a}" stroke-width="1.5"/><rect x="7" y="4" width="3" height="4" rx="1" fill="#495057" stroke="${a}" stroke-width="0.9"/><circle cx="12" cy="14" r="3.5" fill="#1e2229"/><path d="M12 11.2 C13.3 12.6, 13.8 14.2, 12 16 C10.2 14.2, 10.7 12.6, 12 11.2 Z" fill="${a}"/></svg>`;
  if (itemId === 'anvil')         return `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M2 8.5 H20 V11.5 H15.5 L15 15 L18.5 19 H5.5 L9 15 L8.5 11.5 Q4.5 11.5 2 8.5 Z" fill="${c}" stroke="${a}" stroke-width="1.4" stroke-linejoin="round"/><line x1="7" y1="8.5" x2="19.5" y2="8.5" stroke="${a}" stroke-width="2" stroke-linecap="round"/></svg>`;
  if (itemId === 'alchemy_table') return `<svg width="22" height="22" viewBox="0 0 24 24"><rect x="3" y="13" width="18" height="3" rx="1" fill="${c}" stroke="${a}" stroke-width="0.9"/><line x1="6" y1="16" x2="6" y2="21" stroke="${c}" stroke-width="2"/><line x1="18" y1="16" x2="18" y2="21" stroke="${c}" stroke-width="2"/><path d="M9 5 H12 L13 9 L15 13 H7 L9 9 Z" fill="${tier ? a : '#be4bdb'}" stroke="${a}" stroke-width="1.2"/></svg>`;
  if (itemId === 'tanning_rack')  return `<svg width="22" height="22" viewBox="0 0 24 24"><line x1="5" y1="20" x2="8" y2="5" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/><line x1="19" y1="20" x2="16" y2="5" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/><line x1="6" y1="7" x2="18" y2="7" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/><path d="M8 9 H16 L17 16 L12 15 L7 16 Z" fill="${a}" stroke="${c}" stroke-width="1"/></svg>`;

  return `<svg width="22" height="22" viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="3" fill="${c}"/></svg>`;
}