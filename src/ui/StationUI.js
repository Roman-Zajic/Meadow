import { ITEMS, renderItemSvg } from '../data/items.js';
import { RECIPES_BY_STATION } from '../data/recipes.js';
import { SKILLS } from '../data/skills.js';
import { isSkillUnlocked, getEffectiveSkillLevel } from '../systems/MasterySystem.js';
import {
  getAllResourceSources,
  countIngredientAcrossSources,
  canCraftFromSources,
  canStartStationRecipe
} from '../systems/InventorySystem.js';
import { getNextStationUpgrade, upgradeStation } from '../systems/TentLayoutSystem.js';

const CHECK_ICON_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;
const ALL_TAB_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>`;

const STATION_CONFIGS = {
  stove: {
    title: 'Stove',
    mode: 'cook',
    skillId: 'cooking',
    levelKey: 'stoveLevel',
    minLevelKey: 'minStoveLevel',
    shortCode: 'S',
    idleText: 'Select food to cook',
    activeVerb: 'Cooking',
    actionLabel: 'Cook',
    unlockHint: 'Unlock Cooking in Mastery (1 Fish pt).',
    filterProp: 'cookType',
    tabs: [
      { id: 'all', title: 'All', svg: ALL_TAB_SVG },
      { id: 'fish', title: 'Fish', svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.46-3.44 6-7 6-3.56 0-7.56-2.54-8.5-6Z"/><path d="M18 12v.5"/><path d="M2 9l4 3-4 3"/></svg>` },
      { id: 'meat', title: 'Meat', svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="13.5" cy="12" rx="7" ry="5"/><path d="M6.5 12H3"/><circle cx="15" cy="12" r="1.5"/></svg>` }
    ]
  },
  anvil: {
    title: 'Anvil',
    mode: 'smith',
    skillId: 'smithing',
    levelKey: 'anvilLevel',
    minLevelKey: 'minAnvilLevel',
    shortCode: 'A',
    idleText: 'Select an item to smith',
    activeVerb: 'Smithing',
    actionLabel: 'Smith',
    unlockHint: 'Unlock Smithing in Mastery (2 Mine pts).',
    filterProp: 'smithType',
    tabs: [
      { id: 'all', title: 'All', svg: ALL_TAB_SVG },
      { id: 'bar', title: 'Bars', svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 8 18 8 21 16 3 16"/></svg>` },
      { id: 'armor', title: 'Armor', svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>` },
      { id: 'sword', title: 'Swords', svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/></svg>` }
    ]
  },
  alchemy_table: {
    title: 'Alchemy Table',
    mode: 'alchemy',
    skillId: 'alchemy',
    levelKey: 'alchemyTableLevel',
    minLevelKey: 'minAlchemyLevel',
    shortCode: 'Al',
    idleText: 'Select an item to brew',
    activeVerb: 'Brewing',
    actionLabel: 'Brew',
    unlockHint: 'Unlock Alchemy in Mastery (1 Forage pt).',
    filterProp: 'alchemyType',
    tabs: [
      { id: 'all', title: 'All', svg: ALL_TAB_SVG },
      { id: 'bundle', title: 'Herb Bundles', svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 19L11 5M12 19V4M17 19L13 5"/><rect x="8" y="12" width="8" height="3" rx="1"/></svg>` },
      { id: 'potion', title: 'Potions', svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6"/><path d="M10 3v6l-5 8a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-8V3"/></svg>` }
    ]
  },
  tanning_rack: {
    title: 'Tanning Rack',
    mode: 'tanning',
    skillId: 'leatherwork',
    levelKey: 'tanningRackLevel',
    minLevelKey: 'minTanningLevel',
    shortCode: 'Tr',
    idleText: 'Select an item to craft',
    activeVerb: 'Crafting',
    actionLabel: 'Craft',
    unlockHint: 'Unlock Leatherwork in Mastery (1 Hunt pt).',
    filterProp: 'leatherType',
    tabs: [
      { id: 'all', title: 'All', svg: ALL_TAB_SVG },
      { id: 'leather', title: 'Leather', svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="6" width="14" height="12" rx="2"/><path d="M5 10h14"/></svg>` },
      { id: 'armor', title: 'Leather Armor', svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>` },
      { id: 'sling', title: 'Slings', svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18L12 10l6 8"/><path d="M12 10V4"/><circle cx="12" cy="16" r="2"/></svg>` }
    ]
  }
};

export class StationUI {
  constructor(state, onStartTask, onCancelTask, onUpgraded, onPickUpStation, onNotify) {
    this.state = state;
    this.onStartTask = onStartTask;
    this.onCancelTask = onCancelTask;
    this.onUpgraded = onUpgraded;
    this.onPickUpStation = onPickUpStation;
    this.onNotify = onNotify;

    this.modalOverlay = document.getElementById('modalOverlay');
    this.modal = document.getElementById('stationModal');
    this.titleEl = document.getElementById('stationTitle');
    this.upgradeBoxEl = document.getElementById('stationUpgradeBox');
    this.typeTabsEl = document.getElementById('stationTypeTabs');
    this.filterTabs = Array.from(document.querySelectorAll('#stationFilterTabs .modal-tab-btn'));
    this.progressBoxEl = document.getElementById('stationProgressBox');
    this.progressLabelEl = document.getElementById('stationProgressLabel');
    this.progressTimerEl = document.getElementById('stationProgressTimer');
    this.progressFillEl = document.getElementById('stationProgressFill');
    this.cancelBtn = document.getElementById('stationCancelBtn');
    this.recipeListEl = document.getElementById('stationRecipeList');
    this.pickUpBtn = document.getElementById('pickUpStationBtn');

    this.activeType = null;
    this.activeObj = null;
    this.activeTab = 'all';
    this.filterMode = 'available';

    this.cancelBtn.addEventListener('click', () => {
      if (this.onCancelTask) this.onCancelTask();
    });
    for (const btn of this.filterTabs) {
      btn.addEventListener('click', () => {
        this.filterMode = btn.dataset.filter;
        this.updateFilterTabs();
        this.render();
      });
    }
    this.pickUpBtn.addEventListener('click', () => {
      if (this.activeObj) this.onPickUpStation(this.activeObj);
    });
  }

  updateFilterTabs() {
    for (const btn of this.filterTabs) btn.classList.toggle('active', btn.dataset.filter === this.filterMode);
  }

  open(stationType, obj) {
    this.activeType = stationType;
    this.activeObj = obj;
    this.activeTab = 'all';
    const cfg = STATION_CONFIGS[stationType];
    this.titleEl.textContent = cfg.title;
    this.modal.style.display = 'flex';
    this.modalOverlay.classList.add('visible');
    this.renderTypeTabs();
    this.updateFilterTabs();
    this.render();
  }

  close() {
    this.modal.style.display = 'none';
    this.activeType = null;
    this.activeObj = null;
  }

  isOpen() {
    return this.modal.style.display === 'flex' && this.modalOverlay.classList.contains('visible');
  }

  renderTypeTabs() {
    const cfg = STATION_CONFIGS[this.activeType];
    this.typeTabsEl.innerHTML = '';
    if (!cfg?.tabs) return;
    for (const tab of cfg.tabs) {
      const btn = document.createElement('button');
      btn.className = `modal-tab-btn${tab.id === this.activeTab ? ' active' : ''}`;
      btn.title = tab.title;
      btn.innerHTML = tab.svg;
      btn.addEventListener('click', () => {
        this.activeTab = tab.id;
        this.renderTypeTabs();
        this.render();
      });
      this.typeTabsEl.appendChild(btn);
    }
  }

  updateProgress(task) {
    const cfg = STATION_CONFIGS[this.activeType];
    if (!cfg) return;
    if (task?.active && task.mode === cfg.mode) {
      const pct = Math.min(100, Math.max(0, task.progress * 100));
      const rem = Math.max(0, (1 - Math.min(1, task.progress)) * task.duration);
      this.progressBoxEl.classList.add('active');
      this.progressLabelEl.textContent = `${cfg.activeVerb} ${task.label}...`;
      this.progressLabelEl.className = 'req-ok';
      this.progressTimerEl.textContent = `${rem.toFixed(1)}s`;
      this.progressTimerEl.className = 'req-ok';
      this.progressFillEl.style.width = `${pct}%`;
      this.cancelBtn.style.display = 'inline-block';
    } else {
      this.progressBoxEl.classList.remove('active');
      this.progressLabelEl.textContent = cfg.idleText;
      this.progressLabelEl.className = 'muted';
      this.progressTimerEl.textContent = '';
      this.progressTimerEl.className = 'muted';
      this.progressFillEl.style.width = '0%';
      this.cancelBtn.style.display = 'none';
    }
  }

  renderIngredientsHtml(ingredients, sources) {
    return ingredients.map((ing) => {
      const name = ITEMS[ing.id]?.name || ing.id || '';
      const have = countIngredientAcrossSources(sources, ing);
      const cls = have >= ing.count ? 'req-ok' : 'req-miss';
      const ingDef = ing.id ? ITEMS[ing.id] : null;
      const allowsHigher = !ing.exact && (Boolean(ing.category) || Boolean(ingDef?.category && ingDef?.tier));
      const plus = allowsHigher ? '+' : '';
      const title = allowsHigher && ing.id ? `${name} (or higher)` : name;
      return `<span class="ing-chip ${cls}" title="${title}">${renderItemSvg(ing.id)}${plus}${have}/${ing.count}</span>`;
    }).join('');
  }

  renderUpgradeRow(cfg, sources) {
    const next = getNextStationUpgrade(this.state, this.activeType);
    const row = document.createElement('div');
    row.className = 'recipe-row';

    if (!next) {
      row.innerHTML = `
        <div class="recipe-info">
          ${renderItemSvg(this.activeType)}
          <div class="recipe-text"><div class="recipe-name">${cfg.title} Lv.${this.state[cfg.levelKey] || 1}</div></div>
        </div>
        <span class="status-icon req-ok" title="Max">${CHECK_ICON_SVG}</span>
      `;
      return row;
    }

    const info = document.createElement('div');
    info.className = 'recipe-info';
    info.innerHTML = `
      ${renderItemSvg(this.activeType)}
      <div class="recipe-text">
        <div class="recipe-name">${cfg.title} Lv.${next.level}</div>
        <div class="recipe-req">${this.renderIngredientsHtml(next.cost, sources)}</div>
      </div>
    `;

    const btn = document.createElement('button');
    btn.className = 'craft-btn';
    btn.textContent = 'Upgrade';
    btn.disabled = !canCraftFromSources(sources, next.cost);
    btn.addEventListener('click', () => {
      if (upgradeStation(this.state, this.activeType)) {
        this.render();
        this.onUpgraded();
        this.onNotify(`Upgraded to ${next.label}!`);
      }
    });

    row.appendChild(info);
    row.appendChild(btn);
    return row;
  }

  createRecipeRow(cfg, r, itemDef, stationLvl, skillLvl, sources) {
    const reqStation = r[cfg.minLevelKey] || 1;
    const hasStation = stationLvl >= reqStation;
    const reqSkill = r.reqSkill?.level || 1;
    const hasSkill = skillLvl >= reqSkill;
    const owned = countIngredientAcrossSources(sources, { id: r.output });

    const stationReqHtml = this.filterMode === 'all' && reqStation > 1
      ? `<span class="ing-chip ${hasStation ? 'req-ok' : 'req-miss'}" title="${cfg.title} Level ${reqStation}">${cfg.shortCode}.${reqStation}</span>`
      : '';
    const skillReqHtml = this.filterMode === 'all' && reqSkill > 1
      ? `<span class="ing-chip ${hasSkill ? 'req-ok' : 'req-miss'}" title="${SKILLS[cfg.skillId].name} Level ${reqSkill}">Lv.${reqSkill}</span>`
      : '';

    const row = document.createElement('div');
    row.className = 'recipe-row';

    const info = document.createElement('div');
    info.className = 'recipe-info';
    info.innerHTML = `
      ${renderItemSvg(r.output)}
      <div class="recipe-text">
        <div class="recipe-name">${itemDef.name}${owned > 0 ? ` <span class="owned-badge">×${owned}</span>` : ''}</div>
        <div class="recipe-req">${stationReqHtml}${skillReqHtml}${this.renderIngredientsHtml(r.ingredients, sources)}</div>
      </div>
    `;

    const btn = document.createElement('button');
    btn.className = 'craft-btn';
    btn.textContent = cfg.actionLabel;
    btn.disabled = Boolean(this.state.craftTask?.active) || !canStartStationRecipe(this.state, r, cfg.mode).ok;
    btn.addEventListener('click', () => {
      const check = canStartStationRecipe(this.state, r, cfg.mode);
      if (check.ok) this.onStartTask(cfg.mode, r);
      else if (check.reason === 'full') this.onNotify('Backpack is full!');
    });

    row.appendChild(info);
    row.appendChild(btn);
    return row;
  }

  render() {
    const cfg = STATION_CONFIGS[this.activeType];
    if (!cfg) return;

    const sources = getAllResourceSources(this.state);
    this.upgradeBoxEl.innerHTML = '';
    this.upgradeBoxEl.appendChild(this.renderUpgradeRow(cfg, sources));

    this.recipeListEl.innerHTML = '';
    if (!isSkillUnlocked(this.state, cfg.skillId)) {
      this.recipeListEl.innerHTML = `<div class="muted" style="grid-column: 1 / -1;">${cfg.unlockHint}</div>`;
      this.updateProgress(this.state.craftTask);
      return;
    }

    const stationLvl = this.state[cfg.levelKey] || 1;
    const skillLvl = getEffectiveSkillLevel(this.state, cfg.skillId);
    const recipes = RECIPES_BY_STATION[this.activeType] || [];
    const byQuality = {};

    for (const r of recipes) {
      const itemDef = ITEMS[r.output];
      if (!itemDef) continue;
      if (cfg.filterProp && this.activeTab !== 'all' && r[cfg.filterProp] !== this.activeTab) continue;

      const hasStation = stationLvl >= (r[cfg.minLevelKey] || 1);
      const hasSkill = skillLvl >= (r.reqSkill?.level || 1);
      if (this.filterMode === 'available' && (!hasStation || !hasSkill)) continue;

      const q = itemDef.tier || 1;
      if (!byQuality[q]) byQuality[q] = [];
      byQuality[q].push({ recipe: r, itemDef });
    }

    const qualities = Object.keys(byQuality).map(Number).sort((a, b) => a - b);
    if (qualities.length === 0) {
      this.recipeListEl.innerHTML = '<div class="muted" style="grid-column: 1 / -1;">No available recipes.</div>';
      this.updateProgress(this.state.craftTask);
      return;
    }

    for (const q of qualities) {
      const qTitle = document.createElement('div');
      qTitle.className = 'craft-quality-title';
      qTitle.textContent = `Quality ${q}`;
      this.recipeListEl.appendChild(qTitle);

      for (const entry of byQuality[q]) {
        this.recipeListEl.appendChild(this.createRecipeRow(cfg, entry.recipe, entry.itemDef, stationLvl, skillLvl, sources));
      }
    }

    this.updateProgress(this.state.craftTask);
  }
}