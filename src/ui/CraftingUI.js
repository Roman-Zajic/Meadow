import { ITEMS, renderItemSvg } from '../data/items.js';
import { RECIPES } from '../data/recipes.js';
import { SKILLS } from '../data/skills.js';
import {
  getAllResourceSources,
  countIngredientAcrossSources,
  canCraftFromSources,
  craftRecipe
} from '../systems/InventorySystem.js';
import {
  getNextTentUpgrade,
  upgradeTent,
  getNextCraftingTableUpgrade,
  upgradeCraftingTable
} from '../systems/TentLayoutSystem.js';

export class CraftingUI {
  constructor(state, onCrafted, onNotify) {
    this.state = state;
    this.onCrafted = onCrafted;
    this.onNotify = onNotify;
    this.modalOverlay = document.getElementById('modalOverlay');
    this.craftModal = document.getElementById('craftModal');
    this.recipeListEl = document.getElementById('recipeList');
    this.upgradeBoxEl = document.getElementById('upgradeBox');
  }

  open() {
    this.craftModal.style.display = 'block';
    this.modalOverlay.classList.add('visible');
    this.render();
  }

  close() {
    this.craftModal.style.display = 'none';
  }

  isOpen() {
    return this.craftModal.style.display === 'block' && this.modalOverlay.classList.contains('visible');
  }

  renderIngredientsHtml(ingredients, sources) {
    return ingredients.map((ing) => {
      const name = ing.name || ITEMS[ing.id]?.name || ing.id || '';
      const have = countIngredientAcrossSources(sources, ing);
      const cls = have >= ing.count ? 'req-ok' : 'req-miss';
      return `<span class="${cls}">${name} ${have}/${ing.count}</span>`;
    }).join(' · ');
  }

  renderUpgradeRow(title, nextUpgrade, maxText, sources, onUpgrade) {
    const row = document.createElement('div');
    row.className = 'recipe-row';

    if (!nextUpgrade) {
      row.innerHTML = `<span class="recipe-name">${maxText}</span>`;
      return row;
    }

    const info = document.createElement('div');
    info.innerHTML = `
      <div class="recipe-name">${title}: ${nextUpgrade.label}</div>
      <div class="recipe-req">${this.renderIngredientsHtml(nextUpgrade.cost, sources)}</div>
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

  render() {
    const sources = getAllResourceSources(this.state);

    this.upgradeBoxEl.innerHTML = '';

    const nextTent = getNextTentUpgrade(this.state);
    this.upgradeBoxEl.appendChild(
      this.renderUpgradeRow(
        'Tent',
        nextTent,
        `Tent Max (${this.state.tentSize.w}×${this.state.tentSize.h})`,
        sources,
        () => {
          if (upgradeTent(this.state)) {
            this.render();
            this.onCrafted();
            this.onNotify(`Upgraded to ${nextTent.label}!`);
          }
        }
      )
    );

    const nextTable = getNextCraftingTableUpgrade(this.state);
    this.upgradeBoxEl.appendChild(
      this.renderUpgradeRow(
        'Table',
        nextTable,
        `Crafting Table Max (Lv.${this.state.craftingTableLevel})`,
        sources,
        () => {
          if (upgradeCraftingTable(this.state)) {
            this.render();
            this.onCrafted();
            this.onNotify(`Upgraded to ${nextTable.label}!`);
          }
        }
      )
    );

    this.recipeListEl.innerHTML = '';
    const tableLvl = this.state.craftingTableLevel || 1;
    const sortedRecipes = [...RECIPES].sort(
      (a, b) => (a.minTableLevel || 1) - (b.minTableLevel || 1)
    );

    for (const r of sortedRecipes) {
      const itemDef = ITEMS[r.output];
      if (!itemDef) continue;

      const reqTable = r.minTableLevel || 1;
      const hasTable = tableLvl >= reqTable;
      const hasSkill = !r.reqSkill ||
        (this.state.skills?.[r.reqSkill.id]?.level ?? 1) >= r.reqSkill.level;

      const tableReqHtml = reqTable > 1
        ? `<span class="${hasTable ? 'req-ok' : 'req-miss'}">Table Lv.${reqTable}</span> · `
        : '';

      const skillReqHtml = r.reqSkill
        ? `<span class="${hasSkill ? 'req-ok' : 'req-miss'}">${SKILLS[r.reqSkill.id].name} Lv.${r.reqSkill.level}</span> · `
        : '';

      const row = document.createElement('div');
      row.className = 'recipe-row';

      const info = document.createElement('div');
      info.className = 'recipe-info';
      info.innerHTML = `
        ${renderItemSvg(r.output)}
        <div>
          <div class="recipe-name">${itemDef.name}</div>
          <div class="recipe-req">${tableReqHtml}${skillReqHtml}${this.renderIngredientsHtml(r.ingredients, sources)}</div>
        </div>
      `;

      const btn = document.createElement('button');
      btn.className = 'craft-btn';
      btn.textContent = 'Craft';
      btn.disabled = !hasTable || !hasSkill || !canCraftFromSources(sources, r.ingredients);
      btn.addEventListener('click', () => {
        const res = craftRecipe(this.state, r);
        if (res.ok) {
          this.render();
          this.onCrafted();
          this.onNotify(`Crafted ${itemDef.name}!`);
        } else if (res.reason === 'full') {
          this.onNotify('Backpack is full!');
        }
      });

      row.appendChild(info);
      row.appendChild(btn);
      this.recipeListEl.appendChild(row);
    }
  }
}