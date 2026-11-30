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
      const localScore = getTotalScore(this.state.skills, this.state.mastery?.earned);
      const myLvl = Math.max(localScore.totalLevel, sorted[myIdx]?.totalLevel ?? 0);
      const myMastery = Math.max(localScore.totalMastery, sorted[myIdx]?.totalMastery ?? 0);
      const myXp = Math.max(localScore.totalXp, sorted[myIdx]?.totalXp ?? 0);

      this.myRankEl.innerHTML = `
        <div class="rank-summary-top">
          <span>${escapeHtml(this.state.account?.name || 'Player')}</span>
          <span class="skill-lvl">${myRankText}</span>
        </div>
        <div class="rank-summary-sub">
          <span>Total: <strong>Lv. ${myLvl}</strong> · M: ${myMastery}</span>
          <span class="muted">${myXp.toLocaleString()} XP</span>
        </div>
      `;
    } else {
      const skillName = SKILLS[cat]?.name || cat;
      const localSkill = this.state.skills[cat] || { level: 1, xp: 0 };
      const remoteSkill = sorted[myIdx]?.skills?.[cat];
      const localM = this.state.mastery?.earned?.[cat] ?? 0;
      const remoteM = sorted[myIdx]?.masteryEarned?.[cat] ?? 0;
      const myM = Math.max(localM, remoteM);
      const myLvl = Math.max(localSkill.level ?? 1, remoteSkill?.level ?? 1);
      const myXp = localSkill.level >= (remoteSkill?.level ?? 1)
        ? (localSkill.xp ?? 0)
        : (remoteSkill?.xp ?? 0);

      this.myRankEl.innerHTML = `
        <div class="rank-summary-top">
          <span>${escapeHtml(this.state.account?.name || 'Player')}</span>
          <span class="skill-lvl">${myRankText}</span>
        </div>
        <div class="rank-summary-sub">
          <span>${skillName}: <strong>Lv. ${myLvl}</strong> · M: ${myM}</span>
          <span class="muted">${myXp.toLocaleString()} XP</span>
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
      let scoreHtml = '';
      if (cat === 'total') {
        scoreHtml = `
          <span class="skill-lvl">Lv. ${p.totalLevel} · M: ${p.totalMastery}</span>
          <span class="muted" style="font-size:10px;">${p.totalXp.toLocaleString()} XP</span>
        `;
      } else {
        const s = p.skills?.[cat] || { level: 1, xp: 0 };
        const m = p.masteryEarned?.[cat] ?? 0;
        scoreHtml = `
          <span class="skill-lvl">Lv. ${s.level} · M: ${m}</span>
          <span class="muted" style="font-size:10px;">${(s.xp || 0).toLocaleString()} XP</span>
        `;
      }

      return `
        <div class="rank-row ${isMe ? 'me' : ''}">
          <div class="rank-left">
            <span class="rank-num">#${i + 1}</span>
            <span class="rank-name">${escapeHtml(p.name)}</span>
          </div>
          <div class="rank-right">${scoreHtml}</div>
        </div>
      `;
    }).join('');
  }
}