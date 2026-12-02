import { MASTERY_DATA } from '../data/dataLoader.js';
import { ITEMS, TOOLS_BY_SKILL, BACKPACK_TIERS, renderItemSvg } from '../data/items.js';
import { SKILLS, SKILL_ORDER } from '../data/skills.js';
import {
  getPermLevelCost,
  getEffectiveSkillLevel,
  BONUS_CHANCE_PERKS,
  getStartToolCost,
  getStartBagCost,
  getStartStationCost,
  getBonusResourceChance,
  getRoundMasteryGain,
  isSkillUnlocked,
  canUnlockSkill,
  buyPermLevel,
  buyBonusChance,
  buyStartTool,
  buyStartBag,
  buyUnlockSkill,
  buyStartStation
} from '../systems/MasterySystem.js';

const LEVEL_ICON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="#8ce99a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 11 12 6 7 11"/><polyline points="17 18 12 13 7 18"/></svg>`;
const YIELD_ICON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="#ffd43b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 16.8l-6.2 4.5 2.4-7.4L2 9.4h7.6z"/></svg>`;
const CHECK_ICON_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;
const LOCK_ICON_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`;

const SKILL_ICON_ID = {
  mining: 'pickaxe_3',
  fishing: 'rod_3',
  woodcutting: 'hatchet_3',
  foraging: 'sickle_3',
  hunting: 'sling_deer',
  cooking: 'stove',
  smithing: 'anvil',
  alchemy: 'alchemy_table',
  leatherwork: 'tanning_rack'
};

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
    for (const btn of this.filterTabs) btn.classList.toggle('active', btn.dataset.filter === this.filterMode);
  }

  updateTabs() {
    for (const btn of this.tabs) btn.classList.toggle('active', btn.dataset.skill === this.activeTab);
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
    this.updateTabs();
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
      return `<span class="ing-chip ${cls}" title="${SKILLS[k].name} Mastery Points">${renderItemSvg(SKILL_ICON_ID[k])}${amt}</span>`;
    }).join('');
  }

  renderUnlockSkillCard(skillId, pts) {
    const cfg = MASTERY_DATA.skillUnlocks[skillId];
    if (!cfg) return;
    const reqMet = !cfg.requires || isSkillUnlocked(this.state, cfg.requires);
    const reqHtml = !reqMet ? `<span class="ing-chip req-miss">Requires ${SKILLS[cfg.requires].name}</span>` : '';

    this.listEl.appendChild(this.createRow({
      iconHtml: renderItemSvg(cfg.stationIcon),
      title: `Unlock ${SKILLS[skillId].name}`,
      subtitle: `${reqHtml}${this.renderUnlockCostHtml(cfg.costs, pts)}`,
      btnLabel: reqMet ? 'Unlock' : null,
      disabled: !canUnlockSkill(this.state, skillId),
      statusIcon: reqMet ? '' : LOCK_ICON_SVG,
      statusClass: 'muted',
      statusTitle: reqMet ? '' : `Unlock ${SKILLS[cfg.requires].name} first`,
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
    const m = this.state.mastery;
    const pts = m?.points || {};

    this.pointsBarEl.innerHTML = SKILL_ORDER.map((id) => {
      const val = pts[id] ?? 0;
      const isActive = this.activeTab === id ? ' active' : '';
      return `
        <div class="mastery-pt-pill${isActive}" title="${SKILLS[id].name} Mastery Points">
          <div class="mastery-pt-left">
            ${renderItemSvg(SKILL_ICON_ID[id])}
            <span class="mastery-pt-label">${SKILLS[id].shortName}</span>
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

    this.renderSkillTab(this.activeTab, pts);
  }

  renderSkillTab(skillId, allPts) {
    const m = this.state.mastery;
    const pts = allPts[skillId] ?? 0;
    const skillName = SKILLS[skillId].name;

    if (!isSkillUnlocked(this.state, skillId)) {
      if (this.filterMode === 'available') {
        this.appendSectionTitle('Skill Unlock');
        this.renderUnlockSkillCard(skillId, allPts);
      } else {
        this.listEl.innerHTML = `<div class="muted" style="grid-column: 1 / -1;">${skillName} not unlocked yet.</div>`;
      }
      return;
    }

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

      const availChildUnlocks = childUnlocks.filter(([childId]) => !isSkillUnlocked(this.state, childId));
      if (availChildUnlocks.length > 0) {
        this.appendSectionTitle('Skill Unlock');
        for (const [childId] of availChildUnlocks) this.renderUnlockSkillCard(childId, allPts);
      }

      const availPerks = BONUS_CHANCE_PERKS.filter((p) => !m.bonusChances[skillId]?.[p.id]);
      if (availPerks.length > 0) {
        this.appendSectionTitle(`Extra Yield (+${getBonusResourceChance(this.state, skillId)}%)`);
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
                this.onNotify(`Unlocked +${perk.pct}% ${skillName} yield!`);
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

      if (stationCfg && currStationTier < 10) {
        this.appendSectionTitle(`Starting ${stationCfg.label}`);
        for (let tier = currStationTier + 1; tier <= 10; tier++) {
          const isNext = tier === currStationTier + 1;
          const cost = getStartStationCost(tier);

          this.listEl.appendChild(this.createRow({
            iconHtml: renderItemSvg(stationCfg.itemId),
            title: tier === 1 ? `Basic ${stationCfg.label}` : `${stationCfg.label} Lv.${tier}`,
            badge: `Lv.${tier}`,
            subtitle: `<span class="${pts >= cost ? 'req-ok' : 'req-miss'}">${cost} pt${cost === 1 ? '' : 's'}</span>`,
            btnLabel: isNext ? 'Unlock' : null,
            disabled: pts < cost,
            statusIcon: isNext ? '' : LOCK_ICON_SVG,
            statusClass: 'muted',
            statusTitle: 'Locked',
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
            iconHtml: renderItemSvg(stationCfg.itemId),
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
      this.listEl.innerHTML = `<div class="muted" style="grid-column: 1 / -1;">${
        this.filterMode === 'purchased' ? 'No owned perks yet.' : 'All perks unlocked!'
      }</div>`;
    }
  }

  renderBackpackTab(pts) {
    const currBagTier = this.state.mastery.startBagTier || 0;
    const bagSkills = MASTERY_DATA.bagCostSkills;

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