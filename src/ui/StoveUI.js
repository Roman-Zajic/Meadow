import { ITEMS, renderItemSvg } from '../data/items.js';
import { COOKING_RECIPES } from '../data/recipes.js';
import { getEffectiveSkillLevel } from '../systems/MasterySystem.js';
import {
  getAllResourceSources,
  countIngredientAcrossSources,
  canCraftFromSources,
  canStartCookRecipe
} from '../systems/InventorySystem.js';
import {
  getNextStoveUpgrade,
  upgradeStove
} from '../systems/TentLayoutSystem.js';

const CHECK_ICON_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

export class StoveUI {
  constructor(state, onStartCook, onCancelCook, onUpgraded, onPickUpStove, onNotify) {
    this.state = state;
    this.onStartCook = onStartCook;
    this.onCancelCook = onCancelCook;
    this.onUpgraded = onUpgraded;
    this.onPickUpStove = onPickUpStove;
    this.onNotify = onNotify;

    this.modalOverlay = document.getElementById('modalOverlay');
    this.stoveModal = document.getElementById('stoveModal');
    this.upgradeBoxEl = document.getElementById('stoveUpgradeBox');
    this.recipeListEl = document.getElementById('stoveRecipeList');
    this.progressBoxEl = document.getElementById('stoveProgressBox');
    this.progressLabelEl = document.getElementById('stoveProgressLabel');
    this.progressTimerEl = document.getElementById('stoveProgressTimer');
    this.progressFillEl = document.getElementById('stoveProgressFill');
    this.cancelBtn = document.getElementById('stoveCancelBtn');
    this.filterTabs = Array.from(document.querySelectorAll('#stoveFilterTabs .modal-tab-btn'));
    this.pickUpBtn = document.getElementById('pickUpStoveBtn');

    this.activeStoveObj = null;
    this.filterMode = 'available';

    this.cancelBtn.addEventListener('click', () => {
      if (this.onCancelCook) this.onCancelCook();
    });

    for (const btn of this.filterTabs) {
      btn.addEventListener('click', () => {
        this.filterMode = btn.dataset.filter;
        this.updateFilterTabs();
        this.render();
      });
    }

    this.pickUpBtn.addEventListener('click', () => {
      if (this.activeStoveObj) {
        this.onPickUpStove(this.activeStoveObj);
      }
    });
  }

  updateFilterTabs() {
    for (const btn of this.filterTabs) {
      btn.classList.toggle('active', btn.dataset.filter === this.filterMode);
    }
  }

  open(stoveObj) {
    this.activeStoveObj = stoveObj;
    this.stoveModal.style.display = 'flex';
    this.modalOverlay.classList.add('visible');
    this.updateFilterTabs();
    this.render();
  }

  close() {
    this.stoveModal.style.display = 'none';
    this.activeStoveObj = null;
  }

  isOpen() {
    return this.stoveModal.style.display === 'flex' && this.modalOverlay.classList.contains('visible');
  }

  updateProgress(task) {
    if (task?.active && task.mode === 'cook') {
      const pct = Math.min(100, Math.max(0, task.progress * 100));
      const rem = Math.max(0, (1 - Math.min(1, task.progress)) * task.duration);
      this.progressBoxEl.classList.add('active');
      this.progressLabelEl.textContent = `Cooking ${task.label}...`;
      this.progressLabelEl.className = 'req-ok';
      this.progressTimerEl.textContent = `${rem.toFixed(1)}s`;
      this.progressTimerEl.className = 'req-ok';
      this.progressFillEl.style.width = `${pct}%`;
      this.cancelBtn.style.display = 'inline-block';
    } else {
      this.progressBoxEl.classList.remove('active');
      this.progressLabelEl.textContent = 'Select a fish to cook';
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
      return `<span class="ing-chip ${cls}" title="${name}">${renderItemSvg(ing.id)}${have}/${ing.count}</span>`;
    }).join('');
  }

  renderUpgradeRow(sources) {
    const nextStove = getNextStoveUpgrade(this.state);
    const row = document.createElement('div');
    row.className = 'recipe-row';

    if (!nextStove) {
      row.innerHTML = `
        <div class="recipe-info">
          ${renderItemSvg('stove')}
          <div class="recipe-text">
            <div class="recipe-name">Stove Lv.${this.state.stoveLevel || 1}</div>
          </div>
        </div>
        <span class="status-icon req-ok" title="Max">${CHECK_ICON_SVG}</span>
      `;
      return row;
    }

    const info = document.createElement('div');
    info.className = 'recipe-info';
    info.innerHTML = `
      ${renderItemSvg('stove')}
      <div class="recipe-text">
        <div class="recipe-name">Stove Lv.${nextStove.level}</div>
        <div class="recipe-req">${this.renderIngredientsHtml(nextStove.cost, sources)}</div>
      </div>
    `;

    const btn = document.createElement('button');
    btn.className = 'craft-btn';
    btn.textContent = 'Upgrade';
    btn.disabled = !canCraftFromSources(sources, nextStove.cost);
    btn.addEventListener('click', () => {
      if (upgradeStove(this.state)) {
        this.render();
        this.onUpgraded();
        this.onNotify(`Upgraded to ${nextStove.label}!`);
      }
    });

    row.appendChild(info);
    row.appendChild(btn);
    return row;
  }

  createRecipeRow(r, itemDef, stoveLvl, cookLvl, sources) {
    const reqStove = r.minStoveLevel || 1;
    const hasStove = stoveLvl >= reqStove;
    const reqCook = r.reqSkill?.level || 1;
    const hasSkill = cookLvl >= reqCook;
    const owned = countIngredientAcrossSources(sources, { id: r.output });

    const stoveReqHtml = this.filterMode === 'all' && reqStove > 1
      ? `<span class="ing-chip ${hasStove ? 'req-ok' : 'req-miss'}" title="Stove Level ${reqStove}">S.${reqStove}</span>`
      : '';

    const skillReqHtml = this.filterMode === 'all' && reqCook > 1
      ? `<span class="ing-chip ${hasSkill ? 'req-ok' : 'req-miss'}" title="Cooking Level ${reqCook}">Lv.${reqCook}</span>`
      : '';

    const row = document.createElement('div');
    row.className = 'recipe-row';

    const info = document.createElement('div');
    info.className = 'recipe-info';
    info.innerHTML = `
      ${renderItemSvg(r.output)}
      <div class="recipe-text">
        <div class="recipe-name">${itemDef.name}${owned > 0 ? ` <span class="owned-badge">×${owned}</span>` : ''}</div>
        <div class="recipe-req">${stoveReqHtml}${skillReqHtml}${this.renderIngredientsHtml(r.ingredients, sources)}</div>
      </div>
    `;

    const btn = document.createElement('button');
    btn.className = 'craft-btn';
    btn.textContent = 'Cook';
    btn.disabled = Boolean(this.state.craftTask?.active) || !canStartCookRecipe(this.state, r).ok;
    btn.addEventListener('click', () => {
      const check = canStartCookRecipe(this.state, r);
      if (check.ok) {
        this.onStartCook(r);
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

    if (!this.state.mastery?.cookingUnlocked) {
      this.recipeListEl.innerHTML = '<div class="muted" style="grid-column: 1 / -1;">Unlock Cooking in Fishing Mastery (1 pt).</div>';
      this.updateProgress(this.state.craftTask);
      return;
    }

    const stoveLvl = this.state.stoveLevel || 1;
    const cookLvl = getEffectiveSkillLevel(this.state, 'cooking');
    const byQuality = {};

    for (const r of COOKING_RECIPES) {
      const itemDef = ITEMS[r.output];
      if (!itemDef) continue;

      const hasStove = stoveLvl >= (r.minStoveLevel || 1);
      const hasSkill = cookLvl >= (r.reqSkill?.level || 1);
      if (this.filterMode === 'available' && (!hasStove || !hasSkill)) {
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
          this.createRecipeRow(entry.recipe, entry.itemDef, stoveLvl, cookLvl, sources)
        );
      }
    }

    this.updateProgress(this.state.craftTask);
  }
}