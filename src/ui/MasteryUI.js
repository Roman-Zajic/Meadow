import { MASTERY_DATA } from '../data/dataLoader.js';
import { ITEMS, TOOLS_BY_SKILL, BACKPACK_TIERS, TIMBER_TIERS, renderItemSvg } from '../data/items.js';
import { SKILLS, SKILL_ORDER } from '../data/skills.js';
import {
  getPermLevelCost,
  getEffectiveSkillLevel,
  BONUS_CHANCE_PERKS,
  getStartToolCost,
  getStartBagCost,
  getStartCraftingTableCost,
  getStartStationCost,
  getBonusResourceChance,
  getRoundMasteryGain,
  isSkillUnlocked,
  canUnlockSkill,
  buyPermLevel,
  buyBonusChance,
  buyStartTool,
  buyStartBag,
  buyStartCraftingTable,
  buyUnlockSkill,
  buyStartStation
} from '../systems/MasterySystem.js';

const LEVEL_ICON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="#8ce99a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 11 12 6 7 11"/><polyline points="17 18 12 13 7 18"/></svg>`;
const YIELD_ICON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="#ffd43b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 16.8l-6.2 4.5 2.4-7.4L2 9.4h7.6z"/></svg>`;
const CHECK_ICON_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

function renderCraftingTableSvg(tier = 1) {
  const t = TIMBER_TIERS[tier - 1] || TIMBER_TIERS[0];
  const c = t.color;
  const a = t.accent;
  return `<svg viewBox="0 0 24 24"><rect x="4" y="11" width="3" height="9" rx="0.8" fill="${c}" stroke="${a}" stroke-width="1"/><rect x="17" y="11" width="3" height="9" rx="0.8" fill="${c}" stroke="${a}" stroke-width="1"/><line x1="7" y1="16" x2="17" y2="16" stroke="${a}" stroke-width="1.5"/><rect x="2.5" y="7" width="19" height="4.5" rx="1.2" fill="${c}" stroke="${a}" stroke-width="1.3"/><rect x="5" y="4.5" width="5.5" height="2.5" rx="0.6" fill="#f3ebd8" stroke="${a}" stroke-width="0.9"/><rect x="14" y="4.2" width="4.5" height="2.8" rx="0.7" fill="${a}"/></svg>`;
}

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

    this.tabIcons = {};
    for (const btn of this.tabs) {
      const svg = btn.querySelector('svg');
      if (svg) this.tabIcons[btn.dataset.skill] = svg.outerHTML;
    }

    for (const btn of this.filterTabs) {
      btn.addEventListener('click', () => {
        this.filterMode = btn.dataset.filter;
        this.updateFilterTabs();
        this.render();
      });
    }
    for (const btn of this.tabs) {
      btn.addEventListener('click', () => {
        this.selectTab(btn.dataset.skill);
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

  selectTab(tabId) {
    this.activeTab = tabId;
    this.updateTabs();
    this.render();
  }

  updateFilterTabs() {
    for (const btn of this.filterTabs) btn.classList.toggle('active', btn.dataset.filter === this.filterMode);
  }

  updateTabs() {
    if (this.activeTab !== 'backpack' && !isSkillUnlocked(this.state, this.activeTab)) {
      this.activeTab = 'mining';
    }
    for (const btn of this.tabs) {
      const skill = btn.dataset.skill;
      const visible = skill === 'backpack' || isSkillUnlocked(this.state, skill);
      btn.style.display = visible ? '' : 'none';
      btn.classList.toggle('active', skill === this.activeTab);
    }
  }

  openEndRoundConfirm() {
    this.masteryModal.style.display = 'none';
    this.endRoundModal.style.display = 'block';
    this.modalOverlay.classList.add('visible');

    const gains = getRoundMasteryGain(this.state);
    this.endRoundSummaryEl.innerHTML = SKILL_ORDER
      .filter((k) => isSkillUnlocked(this.state, k))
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
    this.render();
  }

  close() {
    this.endRoundModal.style.display = 'none';
    this.masteryModal.style.display = 'none';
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

  renderUnlockCostHtml(costs, pts) {
    return Object.entries(costs).map(([k, amt]) => {
      const have = pts[k] ?? 0;
      const cls = have >= amt ? 'req-ok' : 'req-miss';
      return `<span class="ing-chip ${cls}" title="${SKILLS[k].name} Mastery Points">${this.tabIcons[k] || ''}${amt}</span>`;
    }).join('');
  }

  renderUnlockSkillCard(skillId, pts) {
    const cfg = MASTERY_DATA.skillUnlocks[skillId];
    if (!cfg) return;

    this.listEl.appendChild(this.createRow({
      iconHtml: renderItemSvg(cfg.stationIcon),
      title: `Unlock ${SKILLS[skillId].name}`,
      subtitle: this.renderUnlockCostHtml(cfg.costs, pts),
      btnLabel: 'Unlock',
      disabled: !canUnlockSkill(this.state, skillId),
      onClick: () => {
        const res = buyUnlockSkill(this.state, skillId);
        if (res.ok) {
          this.render();
          this.onUpgraded();
          this.onNotify(`Unlocked ${SKILLS[skillId].name}!`);
        }
      }
    }));
  }

  render() {
    this.updateTabs();
    const m = this.state.mastery;
    const pts = m?.points || {};

    this.pointsBarEl.innerHTML = '';
    for (const id of SKILL_ORDER) {
      if (!isSkillUnlocked(this.state, id)) continue;
      const val = pts[id] ?? 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mastery-pt-pill${this.activeTab === id ? ' active' : ''}`;
      btn.title = `${SKILLS[id].name} Mastery Points`;
      btn.innerHTML = `
        <div class="mastery-pt-left">
          ${this.tabIcons[id] || ''}
          <span class="mastery-pt-label">${SKILLS[id].shortName}</span>
        </div>
        <strong class="${val > 0 ? 'req-ok' : 'muted'}">${val}</strong>
      `;
      btn.addEventListener('click', () => this.selectTab(id));
      this.pointsBarEl.appendChild(btn);
    }

    this.listEl.innerHTML = '';

    if (this.activeTab === 'backpack') {
      this.renderGeneralTab(pts);
      return;
    }

    this.renderSkillTab(this.activeTab, pts);
  }

  renderSkillTab(skillId, allPts) {
    const m = this.state.mastery;
    const pts = allPts[skillId] ?? 0;
    const skillName = SKILLS[skillId].name;

    const currPerm = m.permLevels[skillId] ?? 0;
    const permCost = getPermLevelCost(currPerm);
    const tools = (TOOLS_BY_SKILL[skillId] || []).slice(1);
    const currToolTier = m.startTools[skillId] || 1;
    const stationCfg = MASTERY_DATA.stations[skillId];
    const currStationTier = stationCfg ? (m[stationCfg.tierKey] || 0) : 0;

    const childUnlocks = Object.entries(MASTERY_DATA.skillUnlocks)
      .filter(([, cfg]) => Object.keys(cfg.costs).length === 1 && cfg.costs[skillId]);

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

      const availChildUnlocks = childUnlocks.filter(
        ([childId, cfg]) => !isSkillUnlocked(this.state, childId) && (!cfg.requires || isSkillUnlocked(this.state, cfg.requires))
      );
      if (availChildUnlocks.length > 0) {
        this.appendSectionTitle('Skill Unlock');
        for (const [childId] of availChildUnlocks) this.renderUnlockSkillCard(childId, allPts);
      }

      const nextPerk = BONUS_CHANCE_PERKS.find((p) => !m.bonusChances[skillId]?.[p.id]);
      if (nextPerk) {
        this.appendSectionTitle(`Extra Yield (+${getBonusResourceChance(this.state, skillId)}%)`);
        this.listEl.appendChild(this.createRow({
          iconHtml: YIELD_ICON_SVG,
          title: `+${nextPerk.pct}% Yield`,
          subtitle: `<span class="${pts >= nextPerk.cost ? 'req-ok' : 'req-miss'}">${nextPerk.cost} pts</span>`,
          btnLabel: 'Unlock',
          disabled: pts < nextPerk.cost,
          onClick: () => {
            const res = buyBonusChance(this.state, skillId, nextPerk.id);
            if (res.ok) {
              this.render();
              this.onUpgraded();
              this.onNotify(`Unlocked +${nextPerk.pct}% ${skillName} yield!`);
            }
          }
        }));
      }

      const nextTool = tools.find((t) => t.toolTier === currToolTier + 1);
      if (nextTool) {
        const tier = nextTool.toolTier;
        const cost = getStartToolCost(tier);
        this.appendSectionTitle('Starting Tool');
        this.listEl.appendChild(this.createRow({
          iconHtml: renderItemSvg(nextTool.id),
          title: nextTool.name,
          badge: `Q${tier}`,
          subtitle: `<span class="${pts >= cost ? 'req-ok' : 'req-miss'}">${cost} pts</span>`,
          btnLabel: 'Unlock',
          disabled: pts < cost,
          onClick: () => {
            const res = buyStartTool(this.state, skillId);
            if (res.ok) {
              this.render();
              this.onUpgraded();
              this.onNotify(`Unlocked starting ${nextTool.name}!`);
            }
          }
        }));
      }

      if (stationCfg && currStationTier < 10) {
        const tier = currStationTier + 1;
        const cost = getStartStationCost(tier);
        this.appendSectionTitle(`Starting ${stationCfg.label}`);
        this.listEl.appendChild(this.createRow({
          iconHtml: renderItemSvg(stationCfg.itemId, tier),
          title: tier === 1 ? `Basic ${stationCfg.label}` : `${stationCfg.label} Lv.${tier}`,
          badge: `Lv.${tier}`,
          subtitle: `<span class="${pts >= cost ? 'req-ok' : 'req-miss'}">${cost} pt${cost === 1 ? '' : 's'}</span>`,
          btnLabel: 'Unlock',
          disabled: pts < cost,
          onClick: () => {
            const res = buyStartStation(this.state, skillId);
            if (res.ok) {
              this.render();
              this.onUpgraded();
              this.onNotify(`Unlocked starting ${res.label} Lv.${res.tier}!`);
            }
          }
        }));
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

      const ownedUnlocks = childUnlocks.filter(([childId]) => isSkillUnlocked(this.state, childId));
      if (ownedUnlocks.length > 0) {
        renderedAny = true;
        this.appendSectionTitle('Skill Unlock');
        for (const [childId, cfg] of ownedUnlocks) {
          this.listEl.appendChild(this.createRow({
            iconHtml: renderItemSvg(cfg.stationIcon),
            title: SKILLS[childId].name,
            statusIcon: CHECK_ICON_SVG,
            statusClass: 'req-ok',
            statusTitle: 'Owned'
          }));
        }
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

      if (stationCfg && currStationTier > 0) {
        renderedAny = true;
        this.appendSectionTitle(`Starting ${stationCfg.label}`);
        for (let tier = 1; tier <= currStationTier; tier++) {
          this.listEl.appendChild(this.createRow({
            iconHtml: renderItemSvg(stationCfg.itemId, tier),
            title: tier === 1 ? `Basic ${stationCfg.label}` : `${stationCfg.label} Lv.${tier}`,
            badge: `Lv.${tier}`,
            statusIcon: CHECK_ICON_SVG,
            statusClass: 'req-ok',
            statusTitle: 'Owned'
          }));
        }
      }
    }

    if (!renderedAny) {
      this.listEl.innerHTML = `<div class="muted" style="grid-column: 1 / -1;">No owned perks yet.</div>`;
    }
  }

  renderGeneralTab(pts) {
    const currBagTier = this.state.mastery.startBagTier || 0;
    const currTableTier = this.state.mastery.startCraftingTableTier || 1;
    const bagSkills = MASTERY_DATA.bagCostSkills;
    const multiUnlocks = Object.entries(MASTERY_DATA.skillUnlocks)
      .filter(([, cfg]) => Object.keys(cfg.costs).length > 1);

    if (this.filterMode === 'available') {
      let renderedAny = false;

      const availSkillUnlocks = multiUnlocks.filter(
        ([id, cfg]) => !isSkillUnlocked(this.state, id) && (!cfg.requires || isSkillUnlocked(this.state, cfg.requires))
      );
      if (availSkillUnlocks.length > 0) {
        renderedAny = true;
        this.appendSectionTitle('Skill Unlocks');
        for (const [id] of availSkillUnlocks) this.renderUnlockSkillCard(id, pts);
      }

      const nextBag = BACKPACK_TIERS.find((bp) => bp.tier === currBagTier + 1);
      if (nextBag) {
        renderedAny = true;
        const tier = nextBag.tier;
        const cost = getStartBagCost(tier);
        const bagCosts = Object.fromEntries(bagSkills.map((k) => [k, cost]));
        const canAfford = bagSkills.every((k) => (pts[k] ?? 0) >= cost);

        this.appendSectionTitle('Starting Backpacks (Top 3 Equipped)');
        this.listEl.appendChild(this.createRow({
          iconHtml: renderItemSvg(nextBag.id),
          title: nextBag.name,
          badge: `4×${tier}`,
          subtitle: this.renderUnlockCostHtml(bagCosts, pts),
          btnLabel: 'Unlock',
          disabled: !canAfford,
          onClick: () => {
            const res = buyStartBag(this.state);
            if (res.ok) {
              this.render();
              this.onUpgraded();
              this.onNotify(`Unlocked starting ${ITEMS[nextBag.id].name}!`);
            }
          }
        }));
      }

      if (currTableTier < 10) {
        renderedAny = true;
        const tier = currTableTier + 1;
        const cost = getStartCraftingTableCost(tier);
        const tableCosts = { woodcutting: cost, mining: cost };
        const canAfford = (pts.woodcutting ?? 0) >= cost && (pts.mining ?? 0) >= cost;

        this.appendSectionTitle('Starting Crafting Table');
        this.listEl.appendChild(this.createRow({
          iconHtml: renderCraftingTableSvg(tier),
          title: `Crafting Table Lv.${tier}`,
          badge: `Q${tier}`,
          subtitle: this.renderUnlockCostHtml(tableCosts, pts),
          btnLabel: 'Unlock',
          disabled: !canAfford,
          onClick: () => {
            const res = buyStartCraftingTable(this.state);
            if (res.ok) {
              this.render();
              this.onUpgraded();
              this.onNotify(`Unlocked starting Crafting Table Lv.${res.tier}!`);
            }
          }
        }));
      }

      if (!renderedAny) {
        this.listEl.innerHTML = '<div class="muted" style="grid-column: 1 / -1;">All general upgrades unlocked!</div>';
      }
    } else {
      let renderedAny = false;

      const ownedSkillUnlocks = multiUnlocks.filter(([id]) => isSkillUnlocked(this.state, id));
      if (ownedSkillUnlocks.length > 0) {
        renderedAny = true;
        this.appendSectionTitle('Skill Unlocks');
        for (const [id, cfg] of ownedSkillUnlocks) {
          this.listEl.appendChild(this.createRow({
            iconHtml: renderItemSvg(cfg.stationIcon),
            title: SKILLS[id].name,
            statusIcon: CHECK_ICON_SVG,
            statusClass: 'req-ok',
            statusTitle: 'Owned'
          }));
        }
      }

      const ownedBags = BACKPACK_TIERS.filter((bp) => bp.tier <= currBagTier);
      if (ownedBags.length > 0) {
        renderedAny = true;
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

      if (currTableTier > 1) {
        renderedAny = true;
        this.appendSectionTitle('Starting Crafting Table');
        for (let tier = 2; tier <= currTableTier; tier++) {
          this.listEl.appendChild(this.createRow({
            iconHtml: renderCraftingTableSvg(tier),
            title: `Crafting Table Lv.${tier}`,
            badge: `Q${tier}`,
            statusIcon: CHECK_ICON_SVG,
            statusClass: 'req-ok',
            statusTitle: 'Owned'
          }));
        }
      }

      if (!renderedAny) {
        this.listEl.innerHTML = '<div class="muted" style="grid-column: 1 / -1;">No owned upgrades yet.</div>';
      }
    }
  }
}