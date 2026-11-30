import { ITEMS, TOOLS_BY_SKILL, BACKPACK_TIERS, renderItemSvg } from '../data/items.js';
import { SKILLS, SKILL_ORDER } from '../data/skills.js';
import {
  PERM_LEVEL_COST,
  BONUS_CHANCE_PERKS,
  getStartToolCost,
  getStartBagCost,
  getBonusResourceChance,
  getRoundMasteryGain,
  buyPermLevel,
  buyBonusChance,
  buyStartTool,
  buyStartBag
} from '../systems/MasterySystem.js';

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
    this.tabs = Array.from(document.querySelectorAll('#masteryTabs .rank-tab'));
    this.activeTab = 'mining';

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
    this.endRoundSummaryEl.innerHTML = SKILL_ORDER.map((k) => {
      const lvl = this.state.skills?.[k]?.level ?? 1;
      return `
        <div class="skill-stat-row">
          <span>${SKILLS[k].name} (Lv. ${lvl})</span>
          <span class="req-ok">+${gains[k]} Mastery pt${gains[k] === 1 ? '' : 's'}</span>
        </div>
      `;
    }).join('');
  }

  open() {
    this.endRoundModal.style.display = 'none';
    this.masteryModal.style.display = 'flex';
    this.modalOverlay.classList.add('visible');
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

  createRow({ iconHtml = '', title, subtitle, costText = '', btnLabel = null, disabled = false, statusText = '', statusClass = 'muted', onClick = null }) {
    const row = document.createElement('div');
    row.className = 'recipe-row';

    const info = document.createElement('div');
    info.className = 'recipe-info';
    info.innerHTML = `
      ${iconHtml}
      <div>
        <div class="recipe-name">${title}</div>
        <div class="recipe-req">${subtitle}${costText ? ` · ${costText}` : ''}</div>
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
    } else if (statusText) {
      const span = document.createElement('span');
      span.className = statusClass;
      span.style.fontSize = '12px';
      span.style.flexShrink = '0';
      span.textContent = statusText;
      row.appendChild(span);
    }

    return row;
  }

  render() {
    const m = this.state.mastery;
    const pts = m?.points || { woodcutting: 0, mining: 0, fishing: 0 };

    if (this.activeTab === 'backpack') {
      this.pointsBarEl.innerHTML = `
        <span>Wood: <strong class="req-ok">${pts.woodcutting}</strong></span>
        <span>Mine: <strong class="req-ok">${pts.mining}</strong></span>
        <span>Fish: <strong class="req-ok">${pts.fishing}</strong></span>
      `;
    } else {
      const skillPts = pts[this.activeTab] ?? 0;
      this.pointsBarEl.innerHTML = `
        <span>${SKILLS[this.activeTab].name} Mastery Points</span>
        <strong class="req-ok">${skillPts}</strong>
      `;
    }

    this.listEl.innerHTML = '';

    if (this.activeTab === 'backpack') {
      this.renderBackpackTab(pts);
      return;
    }

    this.renderSkillTab(this.activeTab, pts[this.activeTab] ?? 0);
  }

  renderSkillTab(skillId, pts) {
    const m = this.state.mastery;
    const skillName = SKILLS[skillId].name;

    // 1. Permanent Level
    const permSec = document.createElement('div');
    permSec.className = 'craft-quality-title';
    permSec.textContent = 'Permanent Level';
    this.listEl.appendChild(permSec);

    const currPerm = m.permLevels[skillId] ?? 0;
    this.listEl.appendChild(this.createRow({
      title: `+1 Permanent ${skillName} Level`,
      subtitle: `Current bonus: +${currPerm}`,
      costText: `<span class="${pts >= PERM_LEVEL_COST ? 'req-ok' : 'req-miss'}">${PERM_LEVEL_COST} pt</span>`,
      btnLabel: 'Invest',
      disabled: pts < PERM_LEVEL_COST,
      onClick: () => {
        const res = buyPermLevel(this.state, skillId);
        if (res.ok) {
          this.render();
          this.onUpgraded();
          this.onNotify(`${skillName} Permanent Level is now +${res.newPerm}!`);
        }
      }
    }));

    // 2. Additional Resource Chance
    const bonusSec = document.createElement('div');
    bonusSec.className = 'craft-quality-title';
    bonusSec.textContent = `Extra Resource Chance (Total: +${getBonusResourceChance(this.state, skillId)}%)`;
    this.listEl.appendChild(bonusSec);

    for (const perk of BONUS_CHANCE_PERKS) {
      const owned = Boolean(m.bonusChances[skillId]?.[perk.id]);
      this.listEl.appendChild(this.createRow({
        title: `+${perk.pct}% Extra Resource Chance`,
        subtitle: `${skillName} harvest bonus`,
        costText: owned ? '' : `<span class="${pts >= perk.cost ? 'req-ok' : 'req-miss'}">${perk.cost} pts</span>`,
        btnLabel: owned ? null : 'Unlock',
        disabled: pts < perk.cost,
        statusText: owned ? 'Owned' : '',
        statusClass: 'req-ok',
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

    // 3. Starting Tool Quality
    const toolSec = document.createElement('div');
    toolSec.className = 'craft-quality-title';
    toolSec.textContent = 'Starting Tool Quality';
    this.listEl.appendChild(toolSec);

    const currToolTier = m.startTools[skillId] || 1;
    const tools = TOOLS_BY_SKILL[skillId] || [];

    for (const tool of tools.slice(1)) {
      const tier = tool.toolTier;
      const owned = currToolTier >= tier;
      const isNext = tier === currToolTier + 1;
      const cost = getStartToolCost(tier);

      this.listEl.appendChild(this.createRow({
        iconHtml: renderItemSvg(tool.id),
        title: `Start with ${tool.name}`,
        subtitle: `Quality ${tier}`,
        costText: owned ? '' : `<span class="${pts >= cost ? 'req-ok' : 'req-miss'}">${cost} pts</span>`,
        btnLabel: isNext ? 'Unlock' : null,
        disabled: pts < cost,
        statusText: owned ? 'Owned' : 'Locked',
        statusClass: owned ? 'req-ok' : 'muted',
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

  renderBackpackTab(pts) {
    const sec = document.createElement('div');
    sec.className = 'craft-quality-title';
    sec.textContent = 'Starting Backpack (Costs all 3 skills)';
    this.listEl.appendChild(sec);

    const currBagTier = this.state.mastery.startBagTier || 0;

    for (const bp of BACKPACK_TIERS) {
      const tier = bp.tier;
      const owned = currBagTier >= tier;
      const isNext = tier === currBagTier + 1;
      const cost = getStartBagCost(tier);
      const canAfford = SKILL_ORDER.every((k) => (pts[k] ?? 0) >= cost);

      this.listEl.appendChild(this.createRow({
        iconHtml: renderItemSvg(bp.id),
        title: `Start with ${bp.name}`,
        subtitle: `Quality ${tier} (4×${tier} slots)`,
        costText: owned ? '' : `<span class="${canAfford ? 'req-ok' : 'req-miss'}">${cost} pts each</span>`,
        btnLabel: isNext ? 'Unlock' : null,
        disabled: !canAfford,
        statusText: owned ? 'Owned' : 'Locked',
        statusClass: owned ? 'req-ok' : 'muted',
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
  }
}