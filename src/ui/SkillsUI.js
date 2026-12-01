import { SKILLS, SKILL_ORDER, getSkillUnlocks } from '../data/skills.js';
import { renderItemSvg } from '../data/items.js';
import { getSkillProgress } from '../systems/SkillsSystem.js';
import { getEffectiveSkillLevel, getTotalPermLevels } from '../systems/MasterySystem.js';

const CHECK_ICON_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;
const LOCK_ICON_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`;

export class SkillsUI {
  constructor(state) {
    this.state = state;
    this.cornerEl = document.getElementById('skillsCorner');
    this.listEl = document.getElementById('skillList');
    this.modalOverlay = document.getElementById('modalOverlay');
    this.skillModal = document.getElementById('skillModal');
    this.titleEl = document.getElementById('skillModalTitle');
    this.bodyEl = document.getElementById('skillDetailBody');
    this.activeSkillId = null;
  }

  isVisible() {
    return this.cornerEl.classList.contains('visible');
  }

  setVisible(visible) {
    this.cornerEl.classList.toggle('visible', visible);
    if (visible) this.renderCorner();
  }

  toggleCorner() {
    this.setVisible(!this.isVisible());
    return this.isVisible();
  }

  showCorner() {
    this.setVisible(true);
  }

  renderCorner() {
    this.listEl.innerHTML = '';
    let totalLevel = 0;
    const totalPerm = getTotalPermLevels(this.state);
    let bestProg = { level: 0, percent: 0 };
    const cookingUnlocked = Boolean(this.state.mastery?.cookingUnlocked);
    const smithingUnlocked = Boolean(this.state.mastery?.smithingUnlocked);

    for (const skillId of SKILL_ORDER) {
      if (skillId === 'cooking' && !cookingUnlocked) continue;
      if (skillId === 'smithing' && !smithingUnlocked) continue;

      const def = SKILLS[skillId];
      const prog = getSkillProgress(this.state.skills[skillId]);
      const perm = this.state.mastery?.permLevels?.[skillId] ?? 0;
      const effective = prog.level + perm;
      totalLevel += effective;

      if (
        prog.level > bestProg.level ||
        (prog.level === bestProg.level && prog.percent > bestProg.percent)
      ) {
        bestProg = prog;
      }

      const permTag = perm > 0 ? ` <span class="muted">(+${perm})</span>` : '';
      const row = document.createElement('div');
      row.className = 'skill-row';
      row.innerHTML = `
        <div class="skill-top">
          <span>${def.name}</span>
          <span class="skill-lvl">Lv. ${effective}${permTag}</span>
        </div>
        <div class="xp-track">
          <div class="xp-fill" style="width:${prog.percent}%"></div>
        </div>
      `;
      row.addEventListener('click', () => this.openSkillModal(skillId));
      this.listEl.appendChild(row);
    }

    const totalPermTag = totalPerm > 0 ? ` <span class="muted">(+${totalPerm})</span>` : '';
    const totalRow = document.createElement('div');
    totalRow.className = 'skill-row total-row';
    totalRow.innerHTML = `
      <div class="skill-top">
        <span>Total Level</span>
        <span class="skill-lvl">Lv. ${totalLevel}${totalPermTag}</span>
      </div>
      <div class="xp-track">
        <div class="xp-fill" style="width:${bestProg.percent}%"></div>
      </div>
    `;
    this.listEl.appendChild(totalRow);

    if (this.isModalOpen() && this.activeSkillId) {
      this.renderSkillModal(this.activeSkillId);
    }
  }

  openSkillModal(skillId) {
    this.activeSkillId = skillId;
    this.skillModal.style.display = 'flex';
    this.modalOverlay.classList.add('visible');
    this.renderSkillModal(skillId);
  }

  closeModal() {
    this.skillModal.style.display = 'none';
    this.activeSkillId = null;
  }

  isModalOpen() {
    return this.skillModal.style.display === 'flex' && this.modalOverlay.classList.contains('visible');
  }

  renderSkillModal(skillId) {
    const def = SKILLS[skillId];
    const prog = getSkillProgress(this.state.skills[skillId]);
    const perm = this.state.mastery?.permLevels?.[skillId] ?? 0;
    const effective = getEffectiveSkillLevel(this.state, skillId);
    const unlocks = getSkillUnlocks(skillId);

    this.titleEl.textContent = `${def.name} · Level ${effective}${perm > 0 ? ` (+${perm})` : ''}`;

    const xpSummary = prog.isMax
      ? `<div class="skill-stat-row"><span>Status</span><span class="req-ok">Max Round Level</span></div>`
      : `
        <div class="skill-stat-row"><span>Round Level</span><span>${prog.level}${perm > 0 ? ` + ${perm} Perm` : ''}</span></div>
        <div class="skill-stat-row"><span>EXP</span><span>${prog.currentXp} / ${prog.requiredXp} (${prog.percent}%)</span></div>
      `;

    const unlockRowsHtml = unlocks.map((u) => {
      const unlocked = effective >= u.level;
      const detailText = u.anvilLevel
        ? `A.${u.anvilLevel}`
        : u.stoveLevel
          ? `S.${u.stoveLevel}`
          : u.xp
            ? `+${u.xp} XP`
            : u.isTool
              ? `T.${u.tableLevel}`
              : '';
      return `
        <div class="unlock-row ${unlocked ? 'unlocked' : 'locked'}">
          <div class="unlock-left">
            <span class="unlock-lvl">Lv.${u.level}</span>
            ${renderItemSvg(u.itemId)}
            <span>${u.itemName}${detailText ? ` <span class="muted">(${detailText})</span>` : ''}</span>
          </div>
          <span class="${unlocked ? 'req-ok' : 'muted'}" title="${unlocked ? 'Unlocked' : 'Locked'}">${unlocked ? CHECK_ICON_SVG : LOCK_ICON_SVG}</span>
        </div>
      `;
    }).join('');

    this.bodyEl.innerHTML = `
      <div class="skill-stat-card">
        ${xpSummary}
        <div class="xp-track-lg">
          <div class="xp-fill" style="width:${prog.percent}%"></div>
        </div>
      </div>
      <div class="unlock-list">${unlockRowsHtml}</div>
    `;
  }
}