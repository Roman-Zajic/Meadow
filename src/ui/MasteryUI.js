import { ITEMS, TOOLS_BY_SKILL, BACKPACK_TIERS, renderItemSvg } from '../data/items.js';
import { SKILLS, SKILL_ORDER } from '../data/skills.js';
import {
  getPermLevelCost,
  getEffectiveSkillLevel,
  BONUS_CHANCE_PERKS,
  getStartToolCost,
  getStartBagCost,
  getStartStoveCost,
  getStartAnvilCost,
  getBonusResourceChance,
  getRoundMasteryGain,
  buyPermLevel,
  buyBonusChance,
  buyStartTool,
  buyStartBag,
  buyUnlockCooking,
  buyStartStove,
  buyUnlockSmithing,
  buyStartAnvil
} from '../systems/MasterySystem.js';

const LEVEL_ICON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="#8ce99a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 11 12 6 7 11"/><polyline points="17 18 12 13 7 18"/></svg>`;
const YIELD_ICON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="#ffd43b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 16.8l-6.2 4.5 2.4-7.4L2 9.4h7.6z"/></svg>`;
const CHECK_ICON_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;
const LOCK_ICON_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`;

export class MasteryUI {
  constructor(state, onConfirmEndRound, onUpgraded, onNotify) {
    this.state = state;
    this.onConfirmEndRound = onConfirmEndRound;
    this.onUpgraded = onUpgraded;
    this.onNotify = onNotify;

    this.modalOverlay = document.getElementById('modalOverlay');
    this.endRoundModal = document.getElementById('endRoundModal');
    this.endRoundSummaryEl = document.getElementById('endRoundSummary');
    this.confirmEndRoundBtn = document.getElementById('confirmEndRoundBtn');
    this.cancelEndRoundBtn = document.getElementById('cancelEndRoundBtn');

    this.masteryModal = document.getElementById('masteryModal');
    this.pointsBarEl = document.getElementById('masteryPointsBar');
    this.listEl = document.getElementById('masteryList');
    this.filterTabs = Array.from(document.querySelectorAll('#masteryFilterTabs .modal-tab-btn'));
    this.tabs = Array.from(document.querySelectorAll('#masteryTabs .modal-tab-btn'));
    this.filterMode = 'available';
    this.activeTab = 'mining';

    for (const btn of this.filterTabs) {
      btn.addEventListener('click', () => {
        this.filterMode = btn.dataset.filter;
        this.updateFilterTabs();
        this.render();
      });
    }

    for (const btn of this.tabs) {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.skill;
        this.updateTabs();
        this.render();
      });
    }

    this.confirmEndRoundBtn.addEventListener('click', () => {
      this.close();
      this.onConfirmEndRound();
    });

    this.cancelEndRoundBtn.addEventListener('click', () => {
      this.close();
      this.modalOverlay.classList.remove('visible');
    });
  }

  updateFilterTabs() {
    for (const btn of this.filterTabs) {
      btn.classList.toggle('active', btn.dataset.filter === this.filterMode);
    }
  }

  updateTabs() {
    for (const btn of this.tabs) {
      btn.classList.toggle('active', btn.dataset.skill === this.activeTab);
    }
  }

  openEndRoundConfirm() {
    this.masteryModal.style.display = 'none';
    this.endRoundModal.style.display = 'block';
    this.modalOverlay.classList.add('visible');

    const gains = getRoundMasteryGain(this.state);
    const unlockedCooking = Boolean(this.state.mastery?.cookingUnlocked);
    const unlockedSmithing = Boolean(this.state.mastery?.smithingUnlocked);
    this.endRoundSummaryEl.innerHTML = SKILL_ORDER
      .filter((k) => (k !== 'cooking' || unlockedCooking) && (k !== 'smithing' || unlockedSmithing))
      .map((k) => {
        const effective = getEffectiveSkillLevel(this.state, k);
        const perm = this.state.mastery?.permLevels?.[k] ?? 0;
        const permTag = perm > 0 ? ` (+${perm})` : '';
        return `
          <div class="skill-stat-row">
            <span>${SKILLS[k].name} (Lv. ${effective}${permTag})</span>
            <span class="req-ok">+${gains[k]} pt${gains[k] === 1 ? '' : 's'}</span>
          </div>
        `;
      }).join('');
  }

  open() {
    this.endRoundModal.style.display = 'none';
    this.masteryModal.style.display = 'flex';
    this.modalOverlay.classList.add('visible');
    this.updateFilterTabs();
    this.updateTabs();
    this.render();
  }

  close() {
    this.endRoundModal.style.display = 'none';
    this.masteryModal.style.display = 'none';
  }

  isOpen() {
    return (
      this.modalOverlay.classList.contains('visible') &&
      (this.masteryModal.style.display === 'flex' || this.endRoundModal.style.display === 'block')
    );
  }

  createRow({ iconHtml = '', title, badge = '', subtitle = '', btnLabel = null, disabled = false, statusIcon = '', statusClass = 'muted', statusTitle = '', onClick = null }) {
    const row = document.createElement('div');
    row.className = 'recipe-row';

    const info = document.createElement('div');
    info.className = 'recipe-info';
    info.innerHTML = `
      ${iconHtml}
      <div class="recipe-text">
        <div class="recipe-name">${title}${badge ? ` <span class="owned-badge">${badge}</span>` : ''}</div>
        ${subtitle ? `<div class="recipe-req">${subtitle}</div>` : ''}
      </div>
    `;
    row.appendChild(info);

    if (btnLabel) {
      const btn = document.createElement('button');
      btn.className = 'craft-btn';
      btn.textContent = btnLabel;
      btn.disabled = disabled;
      if (onClick) btn.addEventListener('click', onClick);
      row.appendChild(btn);
    } else if (statusIcon) {
      const span = document.createElement('span');
      span.className = `status-icon ${statusClass}`;
      if (statusTitle) span.title = statusTitle;
      span.innerHTML = statusIcon;
      row.appendChild(span);
    }

    return row;
  }

  appendSectionTitle(text) {
    const el = document.createElement('div');
    el.className = 'craft-quality-title';
    el.textContent = text;
    this.listEl.appendChild(el);
  }

  render() {
    const m = this.state.mastery;
    const pts = m?.points || { woodcutting: 0, mining: 0, fishing: 0, cooking: 0, smithing: 0 };

    const skillBadges = [
      { id: 'mining', label: 'Mine', icon: renderItemSvg('pickaxe_3') },
      { id: 'fishing', label: 'Fish', icon: renderItemSvg('rod_3') },
      { id: 'woodcutting', label: 'Wood', icon: renderItemSvg('hatchet_3') },
      { id: 'cooking', label: 'Cook', icon: renderItemSvg('stove') },
      { id: 'smithing', label: 'Smith', icon: renderItemSvg('anvil') }
    ];

    this.pointsBarEl.innerHTML = skillBadges.map((s) => {
      const val = pts[s.id] ?? 0;
      const isActive = this.activeTab === s.id ? ' active' : '';
      return `
        <div class="mastery-pt-pill${isActive}" title="${SKILLS[s.id].name} Mastery Points">
          <div class="mastery-pt-left">
            ${s.icon}
            <span class="mastery-pt-label">${s.label}</span>
          </div>
          <strong class="${val > 0 ? 'req-ok' : 'muted'}">${val}</strong>
        </div>
      `;
    }).join('');

    this.listEl.innerHTML = '';

    if (this.activeTab === 'backpack') {
      this.renderBackpackTab(pts);
      return;
    }
    if (this.activeTab === 'cooking') {
      this.renderCookingTab(pts);
      return;
    }
    if (this.activeTab === 'smithing') {
      this.renderSmithingTab(pts);
      return;
    }

    this.renderSkillTab(this.activeTab, pts[this.activeTab] ?? 0);
  }

  renderSkillTab(skillId, pts) {
    const m = this.state.mastery;
    const skillName = SKILLS[skillId].name;
    const currPerm = m.permLevels[skillId] ?? 0;
    const permCost = getPermLevelCost(currPerm);
    const currToolTier = m.startTools[skillId] || 1;
    const tools = (TOOLS_BY_SKILL[skillId] || []).slice(1);
    let renderedAny = false;

    if (this.filterMode === 'available') {
      renderedAny = true;
      this.appendSectionTitle('Permanent Level');
      this.listEl.appendChild(this.createRow({
        iconHtml: LEVEL_ICON_SVG,
        title: `+1 ${skillName}`,
        badge: currPerm > 0 ? `+${currPerm}` : '',
        subtitle: `<span class="${pts >= permCost ? 'req-ok' : 'req-miss'}">${permCost} pt${permCost === 1 ? '' : 's'}</span>`,
        btnLabel: 'Upgrade',
        disabled: pts < permCost,
        onClick: () => {
          const res = buyPermLevel(this.state, skillId);
          if (res.ok) {
            this.render();
            this.onUpgraded();
            this.onNotify(`${skillName} Permanent Level is now +${res.newPerm}!`);
          }
        }
      }));

      if (skillId === 'fishing' && !m.cookingUnlocked) {
        this.appendSectionTitle('Skill Unlock');
        this.listEl.appendChild(this.createRow({
          iconHtml: renderItemSvg('stove'),
          title: 'Unlock Cooking',
          subtitle: `<span class="${pts >= 1 ? 'req-ok' : 'req-miss'}">1 pt</span>`,
          btnLabel: 'Unlock',
          disabled: pts < 1,
          onClick: () => {
            const res = buyUnlockCooking(this.state);
            if (res.ok) {
              this.render();
              this.onUpgraded();
              this.onNotify('Unlocked Cooking skill!');
            }
          }
        }));
      }

      if (skillId === 'mining' && !m.smithingUnlocked) {
        this.appendSectionTitle('Skill Unlock');
        this.listEl.appendChild(this.createRow({
          iconHtml: renderItemSvg('anvil'),
          title: 'Unlock Smithing',
          subtitle: `<span class="${pts >= 2 ? 'req-ok' : 'req-miss'}">2 pts</span>`,
          btnLabel: 'Unlock',
          disabled: pts < 2,
          onClick: () => {
            const res = buyUnlockSmithing(this.state);
            if (res.ok) {
              this.render();
              this.onUpgraded();
              this.onNotify('Unlocked Smithing skill!');
            }
          }
        }));
      }

      const availPerks = BONUS_CHANCE_PERKS.filter((p) => !m.bonusChances[skillId]?.[p.id]);
      if (availPerks.length > 0) {
        const currBonus = getBonusResourceChance(this.state, skillId);
        this.appendSectionTitle(`Extra Yield (+${currBonus}%)`);
        for (const perk of availPerks) {
          this.listEl.appendChild(this.createRow({
            iconHtml: YIELD_ICON_SVG,
            title: `+${perk.pct}% Yield`,
            subtitle: `<span class="${pts >= perk.cost ? 'req-ok' : 'req-miss'}">${perk.cost} pts</span>`,
            btnLabel: 'Unlock',
            disabled: pts < perk.cost,
            onClick: () => {
              const res = buyBonusChance(this.state, skillId, perk.id);
              if (res.ok) {
                this.render();
                this.onUpgraded();
                this.onNotify(`Unlocked +${perk.pct}% ${skillName} resource chance!`);
              }
            }
          }));
        }
      }

      const availTools = tools.filter((t) => t.toolTier > currToolTier);
      if (availTools.length > 0) {
        this.appendSectionTitle('Starting Tool');
        for (const tool of availTools) {
          const tier = tool.toolTier;
          const isNext = tier === currToolTier + 1;
          const cost = getStartToolCost(tier);

          this.listEl.appendChild(this.createRow({
            iconHtml: renderItemSvg(tool.id),
            title: tool.name,
            badge: `Q${tier}`,
            subtitle: `<span class="${pts >= cost ? 'req-ok' : 'req-miss'}">${cost} pts</span>`,
            btnLabel: isNext ? 'Unlock' : null,
            disabled: pts < cost,
            statusIcon: isNext ? '' : LOCK_ICON_SVG,
            statusClass: 'muted',
            statusTitle: 'Locked',
            onClick: () => {
              const res = buyStartTool(this.state, skillId);
              if (res.ok) {
                this.render();
                this.onUpgraded();
                this.onNotify(`Unlocked starting ${tool.name}!`);
              }
            }
          }));
        }
      }
    } else {
      if (currPerm > 0) {
        renderedAny = true;
        this.appendSectionTitle('Permanent Level');
        this.listEl.appendChild(this.createRow({
          iconHtml: LEVEL_ICON_SVG,
          title: `${skillName} Level`,
          badge: `+${currPerm}`,
          statusIcon: CHECK_ICON_SVG,
          statusClass: 'req-ok',
          statusTitle: 'Owned'
        }));
      }

      if (skillId === 'fishing' && m.cookingUnlocked) {
        renderedAny = true;
        this.appendSectionTitle('Skill Unlock');
        this.listEl.appendChild(this.createRow({
          iconHtml: renderItemSvg('stove'),
          title: 'Cooking',
          statusIcon: CHECK_ICON_SVG,
          statusClass: 'req-ok',
          statusTitle: 'Owned'
        }));
      }

      if (skillId === 'mining' && m.smithingUnlocked) {
        renderedAny = true;
        this.appendSectionTitle('Skill Unlock');
        this.listEl.appendChild(this.createRow({
          iconHtml: renderItemSvg('anvil'),
          title: 'Smithing',
          statusIcon: CHECK_ICON_SVG,
          statusClass: 'req-ok',
          statusTitle: 'Owned'
        }));
      }

      const ownedPerks = BONUS_CHANCE_PERKS.filter((p) => Boolean(m.bonusChances[skillId]?.[p.id]));
      if (ownedPerks.length > 0) {
        renderedAny = true;
        this.appendSectionTitle(`Extra Yield (+${getBonusResourceChance(this.state, skillId)}%)`);
        for (const perk of ownedPerks) {
          this.listEl.appendChild(this.createRow({
            iconHtml: YIELD_ICON_SVG,
            title: `+${perk.pct}% Yield`,
            statusIcon: CHECK_ICON_SVG,
            statusClass: 'req-ok',
            statusTitle: 'Owned'
          }));
        }
      }

      const ownedTools = tools.filter((t) => t.toolTier <= currToolTier);
      if (ownedTools.length > 0) {
        renderedAny = true;
        this.appendSectionTitle('Starting Tool');
        for (const tool of ownedTools) {
          this.listEl.appendChild(this.createRow({
            iconHtml: renderItemSvg(tool.id),
            title: tool.name,
            badge: `Q${tool.toolTier}`,
            statusIcon: CHECK_ICON_SVG,
            statusClass: 'req-ok',
            statusTitle: 'Owned'
          }));
        }
      }
    }

    if (!renderedAny) {
      this.listEl.innerHTML = `<div class="muted" style="grid-column: 1 / -1;">${
        this.filterMode === 'purchased' ? 'No owned perks yet.' : 'All perks unlocked!'
      }</div>`;
    }
  }

  renderCookingTab(pts) {
    const m = this.state.mastery;
    const cookPts = pts.cooking ?? 0;
    const fishPts = pts.fishing ?? 0;

    if (!m.cookingUnlocked) {
      if (this.filterMode === 'available') {
        this.appendSectionTitle('Unlock Cooking (Costs Fishing Mastery)');
        this.listEl.appendChild(this.createRow({
          iconHtml: renderItemSvg('stove'),
          title: 'Unlock Cooking',
          subtitle: `<span class="ing-chip ${fishPts >= 1 ? 'req-ok' : 'req-miss'}" title="Fishing Mastery Points">${renderItemSvg('rod_1')}1 pt</span>`,
          btnLabel: 'Unlock',
          disabled: fishPts < 1,
          onClick: () => {
            const res = buyUnlockCooking(this.state);
            if (res.ok) {
              this.render();
              this.onUpgraded();
              this.onNotify('Unlocked Cooking skill!');
            }
          }
        }));
      } else {
        this.listEl.innerHTML = '<div class="muted" style="grid-column: 1 / -1;">Cooking not unlocked yet.</div>';
      }
      return;
    }

    const currPerm = m.permLevels.cooking ?? 0;
    const permCost = getPermLevelCost(currPerm);
    const currStoveTier = m.startStoveTier || 0;
    let renderedAny = false;

    if (this.filterMode === 'available') {
      renderedAny = true;
      this.appendSectionTitle('Permanent Level');
      this.listEl.appendChild(this.createRow({
        iconHtml: LEVEL_ICON_SVG,
        title: '+1 Cooking',
        badge: currPerm > 0 ? `+${currPerm}` : '',
        subtitle: `<span class="${cookPts >= permCost ? 'req-ok' : 'req-miss'}">${permCost} pt${permCost === 1 ? '' : 's'}</span>`,
        btnLabel: 'Upgrade',
        disabled: cookPts < permCost,
        onClick: () => {
          const res = buyPermLevel(this.state, 'cooking');
          if (res.ok) {
            this.render();
            this.onUpgraded();
            this.onNotify(`Cooking Permanent Level is now +${res.newPerm}!`);
          }
        }
      }));

      const availPerks = BONUS_CHANCE_PERKS.filter((p) => !m.bonusChances.cooking?.[p.id]);
      if (availPerks.length > 0) {
        const currBonus = getBonusResourceChance(this.state, 'cooking');
        this.appendSectionTitle(`Extra Yield (+${currBonus}%)`);
        for (const perk of availPerks) {
          this.listEl.appendChild(this.createRow({
            iconHtml: YIELD_ICON_SVG,
            title: `+${perk.pct}% Yield`,
            subtitle: `<span class="${cookPts >= perk.cost ? 'req-ok' : 'req-miss'}">${perk.cost} pts</span>`,
            btnLabel: 'Unlock',
            disabled: cookPts < perk.cost,
            onClick: () => {
              const res = buyBonusChance(this.state, 'cooking', perk.id);
              if (res.ok) {
                this.render();
                this.onUpgraded();
                this.onNotify(`Unlocked +${perk.pct}% Cooking resource chance!`);
              }
            }
          }));
        }
      }

      if (currStoveTier < 10) {
        this.appendSectionTitle('Starting Stove');
        for (let tier = currStoveTier + 1; tier <= 10; tier++) {
          const isNext = tier === currStoveTier + 1;
          const cost = getStartStoveCost(tier);

          this.listEl.appendChild(this.createRow({
            iconHtml: renderItemSvg('stove'),
            title: tier === 1 ? 'Basic Stove' : `Stove Lv.${tier}`,
            badge: `Lv.${tier}`,
            subtitle: `<span class="${cookPts >= cost ? 'req-ok' : 'req-miss'}">${cost} pt${cost === 1 ? '' : 's'}</span>`,
            btnLabel: isNext ? 'Unlock' : null,
            disabled: cookPts < cost,
            statusIcon: isNext ? '' : LOCK_ICON_SVG,
            statusClass: 'muted',
            statusTitle: 'Locked',
            onClick: () => {
              const res = buyStartStove(this.state);
              if (res.ok) {
                this.render();
                this.onUpgraded();
                this.onNotify(`Unlocked starting Stove Lv.${res.tier}!`);
              }
            }
          }));
        }
      }
    } else {
      if (currPerm > 0) {
        renderedAny = true;
        this.appendSectionTitle('Permanent Level');
        this.listEl.appendChild(this.createRow({
          iconHtml: LEVEL_ICON_SVG,
          title: 'Cooking Level',
          badge: `+${currPerm}`,
          statusIcon: CHECK_ICON_SVG,
          statusClass: 'req-ok',
          statusTitle: 'Owned'
        }));
      }

      const ownedPerks = BONUS_CHANCE_PERKS.filter((p) => Boolean(m.bonusChances.cooking?.[p.id]));
      if (ownedPerks.length > 0) {
        renderedAny = true;
        this.appendSectionTitle(`Extra Yield (+${getBonusResourceChance(this.state, 'cooking')}%)`);
        for (const perk of ownedPerks) {
          this.listEl.appendChild(this.createRow({
            iconHtml: YIELD_ICON_SVG,
            title: `+${perk.pct}% Yield`,
            statusIcon: CHECK_ICON_SVG,
            statusClass: 'req-ok',
            statusTitle: 'Owned'
          }));
        }
      }

      if (currStoveTier > 0) {
        renderedAny = true;
        this.appendSectionTitle('Starting Stove');
        for (let tier = 1; tier <= currStoveTier; tier++) {
          this.listEl.appendChild(this.createRow({
            iconHtml: renderItemSvg('stove'),
            title: tier === 1 ? 'Basic Stove' : `Stove Lv.${tier}`,
            badge: `Lv.${tier}`,
            statusIcon: CHECK_ICON_SVG,
            statusClass: 'req-ok',
            statusTitle: 'Owned'
          }));
        }
      }
    }

    if (!renderedAny) {
      this.listEl.innerHTML = `<div class="muted" style="grid-column: 1 / -1;">${
        this.filterMode === 'purchased' ? 'No owned perks yet.' : 'All perks unlocked!'
      }</div>`;
    }
  }

  renderSmithingTab(pts) {
    const m = this.state.mastery;
    const smithPts = pts.smithing ?? 0;
    const minePts = pts.mining ?? 0;

    if (!m.smithingUnlocked) {
      if (this.filterMode === 'available') {
        this.appendSectionTitle('Unlock Smithing (Costs Mining Mastery)');
        this.listEl.appendChild(this.createRow({
          iconHtml: renderItemSvg('anvil'),
          title: 'Unlock Smithing',
          subtitle: `<span class="ing-chip ${minePts >= 2 ? 'req-ok' : 'req-miss'}" title="Mining Mastery Points">${renderItemSvg('pickaxe')}2 pts</span>`,
          btnLabel: 'Unlock',
          disabled: minePts < 2,
          onClick: () => {
            const res = buyUnlockSmithing(this.state);
            if (res.ok) {
              this.render();
              this.onUpgraded();
              this.onNotify('Unlocked Smithing skill!');
            }
          }
        }));
      } else {
        this.listEl.innerHTML = '<div class="muted" style="grid-column: 1 / -1;">Smithing not unlocked yet.</div>';
      }
      return;
    }

    const currPerm = m.permLevels.smithing ?? 0;
    const permCost = getPermLevelCost(currPerm);
    const currAnvilTier = m.startAnvilTier || 0;
    let renderedAny = false;

    if (this.filterMode === 'available') {
      renderedAny = true;
      this.appendSectionTitle('Permanent Level');
      this.listEl.appendChild(this.createRow({
        iconHtml: LEVEL_ICON_SVG,
        title: '+1 Smithing',
        badge: currPerm > 0 ? `+${currPerm}` : '',
        subtitle: `<span class="${smithPts >= permCost ? 'req-ok' : 'req-miss'}">${permCost} pt${permCost === 1 ? '' : 's'}</span>`,
        btnLabel: 'Upgrade',
        disabled: smithPts < permCost,
        onClick: () => {
          const res = buyPermLevel(this.state, 'smithing');
          if (res.ok) {
            this.render();
            this.onUpgraded();
            this.onNotify(`Smithing Permanent Level is now +${res.newPerm}!`);
          }
        }
      }));

      const availPerks = BONUS_CHANCE_PERKS.filter((p) => !m.bonusChances.smithing?.[p.id]);
      if (availPerks.length > 0) {
        const currBonus = getBonusResourceChance(this.state, 'smithing');
        this.appendSectionTitle(`Extra Yield (+${currBonus}%)`);
        for (const perk of availPerks) {
          this.listEl.appendChild(this.createRow({
            iconHtml: YIELD_ICON_SVG,
            title: `+${perk.pct}% Yield`,
            subtitle: `<span class="${smithPts >= perk.cost ? 'req-ok' : 'req-miss'}">${perk.cost} pts</span>`,
            btnLabel: 'Unlock',
            disabled: smithPts < perk.cost,
            onClick: () => {
              const res = buyBonusChance(this.state, 'smithing', perk.id);
              if (res.ok) {
                this.render();
                this.onUpgraded();
                this.onNotify(`Unlocked +${perk.pct}% Smithing resource chance!`);
              }
            }
          }));
        }
      }

      if (currAnvilTier < 10) {
        this.appendSectionTitle('Starting Anvil');
        for (let tier = currAnvilTier + 1; tier <= 10; tier++) {
          const isNext = tier === currAnvilTier + 1;
          const cost = getStartAnvilCost(tier);

          this.listEl.appendChild(this.createRow({
            iconHtml: renderItemSvg('anvil'),
            title: tier === 1 ? 'Basic Anvil' : `Anvil Lv.${tier}`,
            badge: `Lv.${tier}`,
            subtitle: `<span class="${smithPts >= cost ? 'req-ok' : 'req-miss'}">${cost} pt${cost === 1 ? '' : 's'}</span>`,
            btnLabel: isNext ? 'Unlock' : null,
            disabled: smithPts < cost,
            statusIcon: isNext ? '' : LOCK_ICON_SVG,
            statusClass: 'muted',
            statusTitle: 'Locked',
            onClick: () => {
              const res = buyStartAnvil(this.state);
              if (res.ok) {
                this.render();
                this.onUpgraded();
                this.onNotify(`Unlocked starting Anvil Lv.${res.tier}!`);
              }
            }
          }));
        }
      }
    } else {
      if (currPerm > 0) {
        renderedAny = true;
        this.appendSectionTitle('Permanent Level');
        this.listEl.appendChild(this.createRow({
          iconHtml: LEVEL_ICON_SVG,
          title: 'Smithing Level',
          badge: `+${currPerm}`,
          statusIcon: CHECK_ICON_SVG,
          statusClass: 'req-ok',
          statusTitle: 'Owned'
        }));
      }

      const ownedPerks = BONUS_CHANCE_PERKS.filter((p) => Boolean(m.bonusChances.smithing?.[p.id]));
      if (ownedPerks.length > 0) {
        renderedAny = true;
        this.appendSectionTitle(`Extra Yield (+${getBonusResourceChance(this.state, 'smithing')}%)`);
        for (const perk of ownedPerks) {
          this.listEl.appendChild(this.createRow({
            iconHtml: YIELD_ICON_SVG,
            title: `+${perk.pct}% Yield`,
            statusIcon: CHECK_ICON_SVG,
            statusClass: 'req-ok',
            statusTitle: 'Owned'
          }));
        }
      }

      if (currAnvilTier > 0) {
        renderedAny = true;
        this.appendSectionTitle('Starting Anvil');
        for (let tier = 1; tier <= currAnvilTier; tier++) {
          this.listEl.appendChild(this.createRow({
            iconHtml: renderItemSvg('anvil'),
            title: tier === 1 ? 'Basic Anvil' : `Anvil Lv.${tier}`,
            badge: `Lv.${tier}`,
            statusIcon: CHECK_ICON_SVG,
            statusClass: 'req-ok',
            statusTitle: 'Owned'
          }));
        }
      }
    }

    if (!renderedAny) {
      this.listEl.innerHTML = `<div class="muted" style="grid-column: 1 / -1;">${
        this.filterMode === 'purchased' ? 'No owned perks yet.' : 'All perks unlocked!'
      }</div>`;
    }
  }

  renderBackpackTab(pts) {
    const currBagTier = this.state.mastery.startBagTier || 0;
    const bagSkills = ['woodcutting', 'mining', 'fishing'];

    if (this.filterMode === 'available') {
      const availBags = BACKPACK_TIERS.filter((bp) => bp.tier > currBagTier);
      if (availBags.length === 0) {
        this.listEl.innerHTML = '<div class="muted" style="grid-column: 1 / -1;">All backpacks unlocked!</div>';
        return;
      }

      this.appendSectionTitle('Starting Backpacks (Top 3 Equipped · Costs Wood/Mine/Fish)');
      for (const bp of availBags) {
        const tier = bp.tier;
        const isNext = tier === currBagTier + 1;
        const cost = getStartBagCost(tier);
        const canAfford = bagSkills.every((k) => (pts[k] ?? 0) >= cost);

        this.listEl.appendChild(this.createRow({
          iconHtml: renderItemSvg(bp.id),
          title: bp.name,
          badge: `4×${tier}`,
          subtitle: `<span class="${canAfford ? 'req-ok' : 'req-miss'}">${cost} each</span>`,
          btnLabel: isNext ? 'Unlock' : null,
          disabled: !canAfford,
          statusIcon: isNext ? '' : LOCK_ICON_SVG,
          statusClass: 'muted',
          statusTitle: 'Locked',
          onClick: () => {
            const res = buyStartBag(this.state);
            if (res.ok) {
              this.render();
              this.onUpgraded();
              this.onNotify(`Unlocked starting ${ITEMS[bp.id].name}!`);
            }
          }
        }));
      }
    } else {
      const ownedBags = BACKPACK_TIERS.filter((bp) => bp.tier <= currBagTier);
      if (ownedBags.length === 0) {
        this.listEl.innerHTML = '<div class="muted" style="grid-column: 1 / -1;">No owned backpacks yet.</div>';
        return;
      }

      this.appendSectionTitle('Starting Backpacks (Top 3 Equipped)');
      for (const bp of ownedBags) {
        this.listEl.appendChild(this.createRow({
          iconHtml: renderItemSvg(bp.id),
          title: bp.name,
          badge: `4×${bp.tier}`,
          statusIcon: CHECK_ICON_SVG,
          statusClass: 'req-ok',
          statusTitle: 'Owned'
        }));
      }
    }
  }
}