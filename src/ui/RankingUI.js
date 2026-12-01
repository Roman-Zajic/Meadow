import { SKILLS } from '../data/skills.js';
import {
  fetchAllPlayers,
  sortPlayersByCategory,
  getTotalScore
} from '../systems/AccountSystem.js';

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

export class RankingUI {
  constructor(state) {
    this.state = state;
    this.panelEl = document.getElementById('rankingCorner');
    this.myRankEl = document.getElementById('myRankBox');
    this.listEl = document.getElementById('rankingList');
    this.refreshBtn = document.getElementById('refreshRankBtn');
    this.tabBtns = Array.from(document.querySelectorAll('#rankTabs .rank-tab'));

    this.activeCategory = 'total';
    this.cachedPlayers = [];

    this.refreshBtn.addEventListener('click', () => this.refresh());
    for (const btn of this.tabBtns) {
      btn.addEventListener('click', () => {
        this.activeCategory = btn.dataset.cat;
        this.updateTabs();
        this.renderList();
      });
    }
  }

  isVisible() {
    return this.panelEl.classList.contains('visible');
  }

  setVisible(visible) {
    this.panelEl.classList.toggle('visible', visible);
    if (visible) this.refresh();
  }

  toggleCorner() {
    this.setVisible(!this.isVisible());
    return this.isVisible();
  }

  updateTabs() {
    for (const btn of this.tabBtns) {
      btn.classList.toggle('active', btn.dataset.cat === this.activeCategory);
    }
  }

  async refresh() {
    this.updateTabs();
    this.listEl.innerHTML = '<div class="muted" style="padding:6px 0;">Loading...</div>';

    const res = await fetchAllPlayers();
    if (!res.ok) {
      this.listEl.innerHTML = `<div class="req-miss">${res.error}</div>`;
      return;
    }

    this.cachedPlayers = res.players;
    this.renderList();
  }

  renderList() {
    const cat = this.activeCategory;
    const myKey = this.state.account?.key;
    const sorted = sortPlayersByCategory(this.cachedPlayers, cat);
    const myIdx = sorted.findIndex((p) => p.key === myKey);
    const myRankText = myIdx >= 0 ? `#${myIdx + 1} of ${sorted.length}` : 'Unranked';

    if (cat === 'total') {
      const localScore = getTotalScore(
        this.state.skills,
        this.state.mastery?.earned,
        this.state.mastery?.permLevels,
        Boolean(this.state.mastery?.cookingUnlocked),
        Boolean(this.state.mastery?.smithingUnlocked)
      );
      const myLvl = Math.max(localScore.totalLevel, sorted[myIdx]?.totalLevel ?? 0);

      this.myRankEl.innerHTML = `
        <div class="rank-summary-top">
          <span>${escapeHtml(this.state.account?.name || 'Player')}</span>
          <span class="skill-lvl">${myRankText}</span>
        </div>
        <div class="rank-summary-sub">
          <span>Total Level</span>
          <strong>Lv. ${myLvl}</strong>
        </div>
      `;
    } else {
      const skillName = SKILLS[cat]?.name || cat;
      const localLvl = (this.state.skills?.[cat]?.level ?? 1) + (this.state.mastery?.permLevels?.[cat] ?? 0);
      const remoteLvl = sorted[myIdx]?.effectiveSkills?.[cat] ?? 1;
      const myLvl = Math.max(localLvl, remoteLvl);

      this.myRankEl.innerHTML = `
        <div class="rank-summary-top">
          <span>${escapeHtml(this.state.account?.name || 'Player')}</span>
          <span class="skill-lvl">${myRankText}</span>
        </div>
        <div class="rank-summary-sub">
          <span>${skillName}</span>
          <strong>Lv. ${myLvl}</strong>
        </div>
      `;
    }

    const top = sorted.slice(0, 10);
    if (top.length === 0) {
      this.listEl.innerHTML = '<div class="muted">No players yet.</div>';
      return;
    }

    this.listEl.innerHTML = top.map((p, i) => {
      const isMe = p.key === myKey;
      const lvl = cat === 'total'
        ? p.totalLevel
        : (p.effectiveSkills?.[cat] ?? 1);

      return `
        <div class="rank-row ${isMe ? 'me' : ''}">
          <div class="rank-left">
            <span class="rank-num">#${i + 1}</span>
            <span class="rank-name">${escapeHtml(p.name)}</span>
          </div>
          <div class="rank-right">
            <span class="skill-lvl">Lv. ${lvl}</span>
          </div>
        </div>
      `;
    }).join('');
  }
}