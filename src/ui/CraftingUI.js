import { ITEMS, renderItemSvg } from '../data/items.js';
import { RECIPES } from '../data/recipes.js';
import { SKILLS } from '../data/skills.js';
import { getEffectiveSkillLevel } from '../systems/MasterySystem.js';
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
    this.filterTabs = Array.from(document.querySelectorAll('#craftFilterTabs .rank-tab'));
    this.skillTabs = Array.from(document.querySelectorAll('#craftSkillTabs .rank-tab'));
    this.filterMode = 'available';
    this.activeSkillTab = 'mining';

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
    for (const btn of this.filterTabs) {
      btn.classList.toggle('active', btn.dataset.filter === this.filterMode);
    }
  }

  updateSkillTabs() {
    for (const btn of this.skillTabs) {
      btn.classList.toggle('active', btn.dataset.skill === this.activeSkillTab);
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

  createRecipeRow(r, itemDef, tableLvl, sources) {
    const reqTable = r.minTableLevel || 1;
    const hasTable = tableLvl >= reqTable;
    const hasSkill = !r.reqSkill ||
      getEffectiveSkillLevel(this.state, r.reqSkill.id) >= r.reqSkill.level;

    const owned = countIngredientAcrossSources(sources, { id: r.output });
    const xpTag = r.xp ? ` <span class="req-ok">+${r.xp} XP</span>` : '';

    const tableReqHtml = this.filterMode === 'all' && reqTable > 1
      ? `<span class="${hasTable ? 'req-ok' : 'req-miss'}">Table Lv.${reqTable}</span> · `
      : '';

    const skillReqHtml = this.filterMode === 'all' && r.reqSkill
      ? `<span class="${hasSkill ? 'req-ok' : 'req-miss'}">${SKILLS[r.reqSkill.id].name} Lv.${r.reqSkill.level}</span> · `
      : '';

    const row = document.createElement('div');
    row.className = 'recipe-row';

    const info = document.createElement('div');
    info.className = 'recipe-info';
    info.innerHTML = `
      ${renderItemSvg(r.output)}
      <div>
        <div class="recipe-name">${itemDef.name} <span class="muted">· Owned: ${owned}</span>${xpTag}</div>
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
        this.onCrafted(res.xpGrants);
        const levelUps = (res.xpGrants || []).filter((g) => g.levelResult?.leveledUp);
        if (levelUps.length > 0) {
          const lvlMsg = levelUps
            .map((g) => `${SKILLS[g.skillId].name} Lv.${g.levelResult.newLevel}`)
            .join(', ');
          this.onNotify(`Crafted ${itemDef.name}! Reached ${lvlMsg}!`);
        } else if (res.xpGrants?.length === 1) {
          const g = res.xpGrants[0];
          this.onNotify(`Crafted ${itemDef.name}! (+${g.xp} ${SKILLS[g.skillId].name} XP)`);
        } else if (res.xpGrants?.length > 1) {
          this.onNotify(`Crafted ${itemDef.name}! (+${res.xpGrants[0].xp} All Skills XP)`);
        } else {
          this.onNotify(`Crafted ${itemDef.name}!`);
        }
      } else if (res.reason === 'full') {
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
            this.onCrafted([]);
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
            this.onCrafted([]);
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
      const hasSkill = !r.reqSkill ||
        getEffectiveSkillLevel(this.state, r.reqSkill.id) >= r.reqSkill.level;

      if (this.filterMode === 'available' && (!hasTable || !hasSkill)) {
        continue;
      }

      const quality = itemDef.tier || itemDef.toolTier || reqTable;
      if (!byQuality[quality]) byQuality[quality] = [];
      byQuality[quality].push({ recipe: r, itemDef });
    }

    const qualities = Object.keys(byQuality).map(Number).sort((a, b) => a - b);
    if (qualities.length === 0) {
      this.recipeListEl.innerHTML = '<div class="muted">No available recipes in this tab.</div>';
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
        this.recipeListEl.appendChild(
          this.createRecipeRow(entry.recipe, entry.itemDef, tableLvl, sources)
        );
      }
    }
  }
}