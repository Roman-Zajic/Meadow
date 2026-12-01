import { ITEMS, renderItemSvg } from '../data/items.js';
import { SMITHING_RECIPES } from '../data/recipes.js';
import { getEffectiveSkillLevel } from '../systems/MasterySystem.js';
import {
  getAllResourceSources,
  countIngredientAcrossSources,
  canCraftFromSources,
  canStartSmithRecipe
} from '../systems/InventorySystem.js';
import {
  getNextAnvilUpgrade,
  upgradeAnvil
} from '../systems/TentLayoutSystem.js';

const CHECK_ICON_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

export class AnvilUI {
  constructor(state, onStartSmith, onCancelSmith, onUpgraded, onPickUpAnvil, onNotify) {
    this.state = state;
    this.onStartSmith = onStartSmith;
    this.onCancelSmith = onCancelSmith;
    this.onUpgraded = onUpgraded;
    this.onPickUpAnvil = onPickUpAnvil;
    this.onNotify = onNotify;

    this.modalOverlay = document.getElementById('modalOverlay');
    this.anvilModal = document.getElementById('anvilModal');
    this.upgradeBoxEl = document.getElementById('anvilUpgradeBox');
    this.recipeListEl = document.getElementById('anvilRecipeList');
    this.progressBoxEl = document.getElementById('anvilProgressBox');
    this.progressLabelEl = document.getElementById('anvilProgressLabel');
    this.progressTimerEl = document.getElementById('anvilProgressTimer');
    this.progressFillEl = document.getElementById('anvilProgressFill');
    this.cancelBtn = document.getElementById('anvilCancelBtn');
    this.typeTabs = Array.from(document.querySelectorAll('#anvilTypeTabs .modal-tab-btn'));
    this.filterTabs = Array.from(document.querySelectorAll('#anvilFilterTabs .modal-tab-btn'));
    this.pickUpBtn = document.getElementById('pickUpAnvilBtn');

    this.activeAnvilObj = null;
    this.activeType = 'all';
    this.filterMode = 'available';

    this.cancelBtn.addEventListener('click', () => {
      if (this.onCancelSmith) this.onCancelSmith();
    });

    for (const btn of this.typeTabs) {
      btn.addEventListener('click', () => {
        this.activeType = btn.dataset.type;
        this.updateTypeTabs();
        this.render();
      });
    }

    for (const btn of this.filterTabs) {
      btn.addEventListener('click', () => {
        this.filterMode = btn.dataset.filter;
        this.updateFilterTabs();
        this.render();
      });
    }

    this.pickUpBtn.addEventListener('click', () => {
      if (this.activeAnvilObj) {
        this.onPickUpAnvil(this.activeAnvilObj);
      }
    });
  }

  updateTypeTabs() {
    for (const btn of this.typeTabs) {
      btn.classList.toggle('active', btn.dataset.type === this.activeType);
    }
  }

  updateFilterTabs() {
    for (const btn of this.filterTabs) {
      btn.classList.toggle('active', btn.dataset.filter === this.filterMode);
    }
  }

  open(anvilObj) {
    this.activeAnvilObj = anvilObj;
    this.anvilModal.style.display = 'flex';
    this.modalOverlay.classList.add('visible');
    this.updateTypeTabs();
    this.updateFilterTabs();
    this.render();
  }

  close() {
    this.anvilModal.style.display = 'none';
    this.activeAnvilObj = null;
  }

  isOpen() {
    return this.anvilModal.style.display === 'flex' && this.modalOverlay.classList.contains('visible');
  }

  updateProgress(task) {
    if (task?.active && task.mode === 'smith') {
      const pct = Math.min(100, Math.max(0, task.progress * 100));
      const rem = Math.max(0, (1 - Math.min(1, task.progress)) * task.duration);
      this.progressBoxEl.classList.add('active');
      this.progressLabelEl.textContent = `Smithing ${task.label}...`;
      this.progressLabelEl.className = 'req-ok';
      this.progressTimerEl.textContent = `${rem.toFixed(1)}s`;
      this.progressTimerEl.className = 'req-ok';
      this.progressFillEl.style.width = `${pct}%`;
      this.cancelBtn.style.display = 'inline-block';
    } else {
      this.progressBoxEl.classList.remove('active');
      this.progressLabelEl.textContent = 'Select an item to smith';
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

  renderUpgradeRow(sources) {
    const nextAnvil = getNextAnvilUpgrade(this.state);
    const row = document.createElement('div');
    row.className = 'recipe-row';

    if (!nextAnvil) {
      row.innerHTML = `
        <div class="recipe-info">
          ${renderItemSvg('anvil')}
          <div class="recipe-text">
            <div class="recipe-name">Anvil Lv.${this.state.anvilLevel || 1}</div>
          </div>
        </div>
        <span class="status-icon req-ok" title="Max">${CHECK_ICON_SVG}</span>
      `;
      return row;
    }

    const info = document.createElement('div');
    info.className = 'recipe-info';
    info.innerHTML = `
      ${renderItemSvg('anvil')}
      <div class="recipe-text">
        <div class="recipe-name">Anvil Lv.${nextAnvil.level}</div>
        <div class="recipe-req">${this.renderIngredientsHtml(nextAnvil.cost, sources)}</div>
      </div>
    `;

    const btn = document.createElement('button');
    btn.className = 'craft-btn';
    btn.textContent = 'Upgrade';
    btn.disabled = !canCraftFromSources(sources, nextAnvil.cost);
    btn.addEventListener('click', () => {
      if (upgradeAnvil(this.state)) {
        this.render();
        this.onUpgraded();
        this.onNotify(`Upgraded to ${nextAnvil.label}!`);
      }
    });

    row.appendChild(info);
    row.appendChild(btn);
    return row;
  }

  createRecipeRow(r, itemDef, anvilLvl, smithLvl, sources) {
    const reqAnvil = r.minAnvilLevel || 1;
    const hasAnvil = anvilLvl >= reqAnvil;
    const reqSmith = r.reqSkill?.level || 1;
    const hasSkill = smithLvl >= reqSmith;
    const owned = countIngredientAcrossSources(sources, { id: r.output });

    const anvilReqHtml = this.filterMode === 'all' && reqAnvil > 1
      ? `<span class="ing-chip ${hasAnvil ? 'req-ok' : 'req-miss'}" title="Anvil Level ${reqAnvil}">A.${reqAnvil}</span>`
      : '';

    const skillReqHtml = this.filterMode === 'all' && reqSmith > 1
      ? `<span class="ing-chip ${hasSkill ? 'req-ok' : 'req-miss'}" title="Smithing Level ${reqSmith}">Lv.${reqSmith}</span>`
      : '';

    const row = document.createElement('div');
    row.className = 'recipe-row';

    const info = document.createElement('div');
    info.className = 'recipe-info';
    info.innerHTML = `
      ${renderItemSvg(r.output)}
      <div class="recipe-text">
        <div class="recipe-name">${itemDef.name}${owned > 0 ? ` <span class="owned-badge">×${owned}</span>` : ''}</div>
        <div class="recipe-req">${anvilReqHtml}${skillReqHtml}${this.renderIngredientsHtml(r.ingredients, sources)}</div>
      </div>
    `;

    const btn = document.createElement('button');
    btn.className = 'craft-btn';
    btn.textContent = 'Smith';
    btn.disabled = Boolean(this.state.craftTask?.active) || !canStartSmithRecipe(this.state, r).ok;
    btn.addEventListener('click', () => {
      const check = canStartSmithRecipe(this.state, r);
      if (check.ok) {
        this.onStartSmith(r);
      } else if (check.reason === 'full') {
        this.onNotify('Backpack is full!');
      }
    });

    row.appendChild(info);
    row.appendChild(btn);
    return row;
  }

  render() {
    const sources = getAllResourceSources(this.state);
    this.upgradeBoxEl.innerHTML = '';
    this.upgradeBoxEl.appendChild(this.renderUpgradeRow(sources));

    this.recipeListEl.innerHTML = '';

    if (!this.state.mastery?.smithingUnlocked) {
      this.recipeListEl.innerHTML = '<div class="muted" style="grid-column: 1 / -1;">Unlock Smithing in Mining Mastery (2 pts).</div>';
      this.updateProgress(this.state.craftTask);
      return;
    }

    const anvilLvl = this.state.anvilLevel || 1;
    const smithLvl = getEffectiveSkillLevel(this.state, 'smithing');
    const byQuality = {};

    for (const r of SMITHING_RECIPES) {
      const itemDef = ITEMS[r.output];
      if (!itemDef) continue;

      if (this.activeType !== 'all' && r.smithType !== this.activeType) continue;

      const hasAnvil = anvilLvl >= (r.minAnvilLevel || 1);
      const hasSkill = smithLvl >= (r.reqSkill?.level || 1);
      if (this.filterMode === 'available' && (!hasAnvil || !hasSkill)) {
        continue;
      }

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
        this.recipeListEl.appendChild(
          this.createRecipeRow(entry.recipe, entry.itemDef, anvilLvl, smithLvl, sources)
        );
      }
    }

    this.updateProgress(this.state.craftTask);
  }
}