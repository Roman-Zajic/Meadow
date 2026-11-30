import { ITEMS, TOOLS_BY_SKILL, BACKPACK_TIERS, renderItemSvg } from '../data/items.js';
import { SKILLS, SKILL_ORDER } from '../data/skills.js';
import {
  getPermLevelCost,
  getEffectiveSkillLevel,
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
    this.filterTabs = Array.from(document.querySelectorAll('#masteryFilterTabs .rank-tab'));
    this.tabs = Array.from(document.querySelectorAll('#masteryTabs .rank-tab'));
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
    this.endRoundSummaryEl.innerHTML = SKILL_ORDER.map((k) => {
      const effective = getEffectiveSkillLevel(this.state, k);
      const perm = this.state.mastery?.permLevels?.[k] ?? 0;
      const permTag = perm > 0 ? ` (+${perm})` : '';
      return `
        <div class="skill-stat-row">
          <span>${SKILLS[k].name} (Lv. ${effective}${permTag})</span>
          <span class="req-ok">+${gains[k]} Mastery pt${gains[k] === 1 ? '' : 's'}</span>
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

  appendSectionTitle(text) {
    const el = document.createElement('div');
    el.className = 'craft-quality-title';
    el.textContent = text;
    this.listEl.appendChild(el);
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
    const currPerm = m.permLevels[skillId] ?? 0;
    const permCost = getPermLevelCost(currPerm);
    const currToolTier = m.startTools[skillId] || 1;
    const tools = (TOOLS_BY_SKILL[skillId] || []).slice(1);
    let renderedAny = false;

    if (this.filterMode === 'available') {
      renderedAny = true;
      this.appendSectionTitle('Permanent Level');
      this.listEl.appendChild(this.createRow({
        title: `+1 Permanent ${skillName} Level`,
        subtitle: `Current bonus: +${currPerm}`,
        costText: `<span class="${pts >= permCost ? 'req-ok' : 'req-miss'}">${permCost} pt${permCost === 1 ? '' : 's'}</span>`,
        btnLabel: 'Invest',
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

      const availPerks = BONUS_CHANCE_PERKS.filter((p) => !m.bonusChances[skillId]?.[p.id]);
      if (availPerks.length > 0) {
        this.appendSectionTitle(`Extra Resource Chance (Current: +${getBonusResourceChance(this.state, skillId)}%)`);
        for (const perk of availPerks) {
          this.listEl.appendChild(this.createRow({
            title: `+${perk.pct}% Extra Resource Chance`,
            subtitle: `${skillName} harvest bonus`,
            costText: `<span class="${pts >= perk.cost ? 'req-ok' : 'req-miss'}">${perk.cost} pts</span>`,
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
        this.appendSectionTitle('Starting Tool Quality');
        for (const tool of availTools) {
          const tier = tool.toolTier;
          const isNext = tier === currToolTier + 1;
          const cost = getStartToolCost(tier);

          this.listEl.appendChild(this.createRow({
            iconHtml: renderItemSvg(tool.id),
            title: `Start with ${tool.name}`,
            subtitle: `Quality ${tier}`,
            costText: `<span class="${pts >= cost ? 'req-ok' : 'req-miss'}">${cost} pts</span>`,
            btnLabel: isNext ? 'Unlock' : null,
            disabled: pts < cost,
            statusText: isNext ? '' : 'Locked',
            statusClass: 'muted',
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
          title: `Permanent ${skillName} Level`,
          subtitle: `Active every round`,
          statusText: `+${currPerm}`,
          statusClass: 'req-ok'
        }));
      }

      const ownedPerks = BONUS_CHANCE_PERKS.filter((p) => Boolean(m.bonusChances[skillId]?.[p.id]));
      if (ownedPerks.length > 0) {
        renderedAny = true;
        this.appendSectionTitle(`Extra Resource Chance (Total: +${getBonusResourceChance(this.state, skillId)}%)`);
        for (const perk of ownedPerks) {
          this.listEl.appendChild(this.createRow({
            title: `+${perk.pct}% Extra Resource Chance`,
            subtitle: `${skillName} harvest bonus`,
            statusText: 'Owned',
            statusClass: 'req-ok'
          }));
        }
      }

      const ownedTools = tools.filter((t) => t.toolTier <= currToolTier);
      if (ownedTools.length > 0) {
        renderedAny = true;
        this.appendSectionTitle('Starting Tool Quality');
        for (const tool of ownedTools) {
          this.listEl.appendChild(this.createRow({
            iconHtml: renderItemSvg(tool.id),
            title: `Start with ${tool.name}`,
            subtitle: `Quality ${tool.toolTier}`,
            statusText: 'Owned',
            statusClass: 'req-ok'
          }));
        }
      }
    }

    if (!renderedAny) {
      this.listEl.innerHTML = `<div class="muted">${
        this.filterMode === 'purchased' ? 'No purchased perks yet.' : 'All perks purchased!'
      }</div>`;
    }
  }

  renderBackpackTab(pts) {
    const currBagTier = this.state.mastery.startBagTier || 0;

    if (this.filterMode === 'available') {
      const availBags = BACKPACK_TIERS.filter((bp) => bp.tier > currBagTier);
      if (availBags.length === 0) {
        this.listEl.innerHTML = '<div class="muted">All backpacks purchased!</div>';
        return;
      }

      this.appendSectionTitle('Starting Backpack (Costs all 3 skills)');
      for (const bp of availBags) {
        const tier = bp.tier;
        const isNext = tier === currBagTier + 1;
        const cost = getStartBagCost(tier);
        const canAfford = SKILL_ORDER.every((k) => (pts[k] ?? 0) >= cost);

        this.listEl.appendChild(this.createRow({
          iconHtml: renderItemSvg(bp.id),
          title: `Start with ${bp.name}`,
          subtitle: `Quality ${tier} (4×${tier} slots)`,
          costText: `<span class="${canAfford ? 'req-ok' : 'req-miss'}">${cost} pts each</span>`,
          btnLabel: isNext ? 'Unlock' : null,
          disabled: !canAfford,
          statusText: isNext ? '' : 'Locked',
          statusClass: 'muted',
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
        this.listEl.innerHTML = '<div class="muted">No purchased backpacks yet.</div>';
        return;
      }

      this.appendSectionTitle('Starting Backpack');
      for (const bp of ownedBags) {
        this.listEl.appendChild(this.createRow({
          iconHtml: renderItemSvg(bp.id),
          title: `Start with ${bp.name}`,
          subtitle: `Quality ${bp.tier} (4×${bp.tier} slots)`,
          statusText: 'Owned',
          statusClass: 'req-ok'
        }));
      }
    }
  }
}