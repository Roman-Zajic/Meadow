import { ITEMS, TIMBER_TIERS, BLOCK_TIERS, FISH_TIERS, HERB_TIERS, renderItemSvg } from '../data/items.js';
import { RECIPES } from '../data/recipes.js';
import { SKILLS } from '../data/skills.js';
import { isSkillUnlocked, getEffectiveSkillLevel } from '../systems/MasterySystem.js';
import {
  getAllResourceSources,
  countIngredientAcrossSources,
  canCraftFromSources,
  canStartCraftRecipe
} from '../systems/InventorySystem.js';
import {
  getNextTentUpgrade,
  upgradeTent,
  getNextStationUpgrade,
  upgradeStation
} from '../systems/TentLayoutSystem.js';

const TENT_ICON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="#efe2c8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20L12 4l9 16H3z"/><path d="M12 4v16"/></svg>`;
const TABLE_ICON_SVG = `<svg viewBox="0 0 24 24"><rect x="4" y="11" width="3" height="9" rx="0.8" fill="#73492b"/><rect x="17" y="11" width="3" height="9" rx="0.8" fill="#73492b"/><line x1="7" y1="16" x2="17" y2="16" stroke="#a47148" stroke-width="1.5"/><rect x="2.5" y="7" width="19" height="4.5" rx="1.2" fill="#b88354" stroke="#73492b" stroke-width="1.2"/><rect x="5" y="4.5" width="5.5" height="2.5" rx="0.6" fill="#f3ebd8" stroke="#339af0" stroke-width="0.8"/><rect x="14" y="4.2" width="4.5" height="2.8" rx="0.7" fill="#adb5bd"/></svg>`;
const CHECK_ICON_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

export class CraftingUI {
  constructor(state, onStartCraft, onCancelCraft, onUpgraded, onNotify) {
    this.state = state;
    this.onStartCraft = onStartCraft;
    this.onCancelCraft = onCancelCraft;
    this.onUpgraded = onUpgraded;
    this.onNotify = onNotify;
    this.modalOverlay = document.getElementById('modalOverlay');
    this.craftModal = document.getElementById('craftModal');
    this.recipeListEl = document.getElementById('recipeList');
    this.upgradeBoxEl = document.getElementById('upgradeBox');
    this.progressBoxEl = document.getElementById('craftProgressBox');
    this.progressLabelEl = document.getElementById('craftProgressLabel');
    this.progressTimerEl = document.getElementById('craftProgressTimer');
    this.progressFillEl = document.getElementById('craftProgressFill');
    this.cancelBtn = document.getElementById('craftCancelBtn');
    this.filterTabs = Array.from(document.querySelectorAll('#craftFilterTabs .modal-tab-btn'));
    this.skillTabs = Array.from(document.querySelectorAll('#craftSkillTabs .modal-tab-btn'));
    this.filterMode = 'available';
    this.activeSkillTab = 'mining';

    this.cancelBtn.addEventListener('click', () => {
      if (this.onCancelCraft) this.onCancelCraft();
    });
    for (const btn of this.filterTabs) {
      btn.addEventListener('click', () => {
        this.filterMode = btn.dataset.filter;
        this.updateFilterTabs();
        this.render();
      });
    }
    for (const btn of this.skillTabs) {
      btn.addEventListener('click', () => {
        this.activeSkillTab = btn.dataset.skill;
        this.updateSkillTabs();
        this.render();
      });
    }
  }

  updateFilterTabs() {
    for (const btn of this.filterTabs) btn.classList.toggle('active', btn.dataset.filter === this.filterMode);
  }

  updateSkillTabs() {
    if (this.activeSkillTab === 'foraging' && !isSkillUnlocked(this.state, 'foraging')) {
      this.activeSkillTab = 'mining';
    }
    for (const btn of this.skillTabs) {
      const skill = btn.dataset.skill;
      const visible = skill !== 'foraging' || isSkillUnlocked(this.state, 'foraging');
      btn.style.display = visible ? '' : 'none';
      btn.classList.toggle('active', skill === this.activeSkillTab);
    }
  }

  open() {
    this.craftModal.style.display = 'flex';
    this.modalOverlay.classList.add('visible');
    this.updateFilterTabs();
    this.updateSkillTabs();
    this.render();
  }

  close() {
    this.craftModal.style.display = 'none';
  }

  isOpen() {
    return this.craftModal.style.display === 'flex' && this.modalOverlay.classList.contains('visible');
  }

  updateProgress(task) {
    if (task?.active && task.mode === 'craft') {
      const pct = Math.min(100, Math.max(0, task.progress * 100));
      const rem = Math.max(0, (1 - Math.min(1, task.progress)) * task.duration);
      this.progressBoxEl.classList.add('active');
      this.progressLabelEl.textContent = `Crafting ${task.label}...`;
      this.progressLabelEl.className = 'req-ok';
      this.progressTimerEl.textContent = `${rem.toFixed(1)}s`;
      this.progressTimerEl.className = 'req-ok';
      this.progressFillEl.style.width = `${pct}%`;
      this.cancelBtn.style.display = 'inline-block';
    } else {
      this.progressBoxEl.classList.remove('active');
      this.progressLabelEl.textContent = 'Select an item to craft';
      this.progressLabelEl.className = 'muted';
      this.progressTimerEl.textContent = '';
      this.progressTimerEl.className = 'muted';
      this.progressFillEl.style.width = '0%';
      this.cancelBtn.style.display = 'none';
    }
  }

  getIngredientIconId(ing) {
    if (ing.id) return ing.id;
    const idx = Math.max(0, (ing.minTier || 1) - 1);
    if (ing.category === 'timber') return TIMBER_TIERS[idx]?.id || 'timber_pine';
    if (ing.category === 'block') return BLOCK_TIERS[idx]?.id || 'block_rough';
    if (ing.category === 'fish') return FISH_TIERS[idx]?.id || 'fish_minnow';
    if (ing.category === 'herb') return HERB_TIERS[idx]?.id || 'herb_chamomile';
    return null;
  }

  renderIngredientsHtml(ingredients, sources) {
    return ingredients.map((ing) => {
      const name = ing.name || ITEMS[ing.id]?.name || ing.id || '';
      const have = countIngredientAcrossSources(sources, ing);
      const cls = have >= ing.count ? 'req-ok' : 'req-miss';
      const iconId = this.getIngredientIconId(ing);
      const iconHtml = iconId ? renderItemSvg(iconId) : '';
      const ingDef = ing.id ? ITEMS[ing.id] : null;
      const allowsHigher = !ing.exact && (Boolean(ing.category) || Boolean(ingDef?.category && ingDef?.tier));
      const plus = allowsHigher ? '+' : '';
      const title = allowsHigher && ing.id ? `${name} (or higher)` : name;
      return `<span class="ing-chip ${cls}" title="${title}">${iconHtml}${plus}${have}/${ing.count}</span>`;
    }).join('');
  }

  renderUpgradeRow(iconSvg, label, nextUpgrade, maxText, sources, onUpgrade) {
    const row = document.createElement('div');
    row.className = 'recipe-row';

    if (!nextUpgrade) {
      row.innerHTML = `
        <div class="recipe-info">
          ${iconSvg}
          <div class="recipe-text"><div class="recipe-name">${maxText}</div></div>
        </div>
        <span class="status-icon req-ok" title="Max">${CHECK_ICON_SVG}</span>
      `;
      return row;
    }

    const info = document.createElement('div');
    info.className = 'recipe-info';
    info.innerHTML = `
      ${iconSvg}
      <div class="recipe-text">
        <div class="recipe-name">${label}</div>
        <div class="recipe-req">${this.renderIngredientsHtml(nextUpgrade.cost, sources)}</div>
      </div>
    `;

    const btn = document.createElement('button');
    btn.className = 'craft-btn';
    btn.textContent = 'Upgrade';
    btn.disabled = !canCraftFromSources(sources, nextUpgrade.cost);
    btn.addEventListener('click', onUpgrade);

    row.appendChild(info);
    row.appendChild(btn);
    return row;
  }

  createRecipeRow(r, itemDef, tableLvl, sources) {
    const reqTable = r.minTableLevel || 1;
    const hasTable = tableLvl >= reqTable;
    const hasSkill = !r.reqSkill || getEffectiveSkillLevel(this.state, r.reqSkill.id) >= r.reqSkill.level;
    const reqUnlock = r.requiresSkillUnlocked;
    const hasUnlock = !reqUnlock || isSkillUnlocked(this.state, reqUnlock);
    const owned = countIngredientAcrossSources(sources, { id: r.output });

    const unlockReqHtml = this.filterMode === 'all' && reqUnlock && !hasUnlock
      ? `<span class="ing-chip req-miss" title="Unlock ${SKILLS[reqUnlock].name} in Mastery">${SKILLS[reqUnlock].shortName}</span>`
      : '';
    const tableReqHtml = this.filterMode === 'all' && reqTable > 1
      ? `<span class="ing-chip ${hasTable ? 'req-ok' : 'req-miss'}" title="Table Level ${reqTable}">T.${reqTable}</span>`
      : '';
    const skillReqHtml = this.filterMode === 'all' && r.reqSkill
      ? `<span class="ing-chip ${hasSkill ? 'req-ok' : 'req-miss'}" title="${SKILLS[r.reqSkill.id].name} Level ${r.reqSkill.level}">Lv.${r.reqSkill.level}</span>`
      : '';

    const row = document.createElement('div');
    row.className = 'recipe-row';

    const info = document.createElement('div');
    info.className = 'recipe-info';
    info.innerHTML = `
      ${renderItemSvg(r.output)}
      <div class="recipe-text">
        <div class="recipe-name">${itemDef.name}${owned > 0 ? ` <span class="owned-badge">×${owned}</span>` : ''}</div>
        <div class="recipe-req">${unlockReqHtml}${tableReqHtml}${skillReqHtml}${this.renderIngredientsHtml(r.ingredients, sources)}</div>
      </div>
    `;

    const btn = document.createElement('button');
    btn.className = 'craft-btn';
    btn.textContent = 'Craft';
    btn.disabled = Boolean(this.state.craftTask?.active) || !canStartCraftRecipe(this.state, r).ok;
    btn.addEventListener('click', () => {
      const check = canStartCraftRecipe(this.state, r);
      if (check.ok) this.onStartCraft(r);
      else if (check.reason === 'full') this.onNotify('Backpack is full!');
    });

    row.appendChild(info);
    row.appendChild(btn);
    return row;
  }

  render() {
    const sources = getAllResourceSources(this.state);
    this.upgradeBoxEl.innerHTML = '';

    const nextTent = getNextTentUpgrade(this.state);
    this.upgradeBoxEl.appendChild(
      this.renderUpgradeRow(
        TENT_ICON_SVG,
        nextTent ? nextTent.label : '',
        nextTent,
        `Tent ${this.state.tentSize.w}×${this.state.tentSize.h}`,
        sources,
        () => {
          if (upgradeTent(this.state)) {
            this.render();
            this.onUpgraded();
            this.onNotify(`Upgraded to ${nextTent.label}!`);
          }
        }
      )
    );

    const nextTable = getNextStationUpgrade(this.state, 'craft');
    this.upgradeBoxEl.appendChild(
      this.renderUpgradeRow(
        TABLE_ICON_SVG,
        nextTable ? `Table Lv.${nextTable.level}` : '',
        nextTable,
        `Table Lv.${this.state.craftingTableLevel}`,
        sources,
        () => {
          if (upgradeStation(this.state, 'craft')) {
            this.render();
            this.onUpgraded();
            this.onNotify(`Upgraded to ${nextTable.label}!`);
          }
        }
      )
    );

    this.recipeListEl.innerHTML = '';
    const tableLvl = this.state.craftingTableLevel || 1;
    const byQuality = {};

    for (const r of RECIPES) {
      const itemDef = ITEMS[r.output];
      if (!itemDef) continue;

      const skillKey = r.reqSkill?.id || itemDef.toolSkill || 'other';
      if (skillKey !== this.activeSkillTab) continue;

      const reqTable = r.minTableLevel || 1;
      const hasTable = tableLvl >= reqTable;
      const hasSkill = !r.reqSkill || getEffectiveSkillLevel(this.state, r.reqSkill.id) >= r.reqSkill.level;
      const hasUnlock = !r.requiresSkillUnlocked || isSkillUnlocked(this.state, r.requiresSkillUnlocked);

      if (this.filterMode === 'available' && (!hasTable || !hasSkill || !hasUnlock)) continue;

      const quality = itemDef.tier || itemDef.toolTier || reqTable;
      if (!byQuality[quality]) byQuality[quality] = [];
      byQuality[quality].push({ recipe: r, itemDef });
    }

    const qualities = Object.keys(byQuality).map(Number).sort((a, b) => a - b);
    if (qualities.length === 0) {
      this.recipeListEl.innerHTML = '<div class="muted" style="grid-column: 1 / -1;">No available recipes.</div>';
      this.updateProgress(this.state.craftTask);
      return;
    }

    for (const q of qualities) {
      if (this.activeSkillTab !== 'other' || q > 1 || byQuality[q].some((e) => e.itemDef.equipSlot === 'bag')) {
        const qTitle = document.createElement('div');
        qTitle.className = 'craft-quality-title';
        qTitle.textContent = `Quality ${q}`;
        this.recipeListEl.appendChild(qTitle);
      }

      for (const entry of byQuality[q]) {
        this.recipeListEl.appendChild(this.createRecipeRow(entry.recipe, entry.itemDef, tableLvl, sources));
      }
    }

    this.updateProgress(this.state.craftTask);
  }
}