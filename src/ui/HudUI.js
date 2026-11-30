export class HudUI {
  constructor(onSave, onEndRound, onToggleArrange, onToggleInv, onToggleEquip, onToggleSkills, onToggleRank, onToggleChat) {
    this.hudEl = document.getElementById('hud');
    this.roundTimerPill = document.getElementById('roundTimerPill');
    this.endRoundBtn = document.getElementById('endRoundBtn');
    this.timerText = document.getElementById('timerText');
    this.saveBtn = document.getElementById('saveBtn');
    this.arrangeBtn = document.getElementById('arrangeBtn');
    this.toggleInvBtn = document.getElementById('toggleInvBtn');
    this.toggleEquipBtn = document.getElementById('toggleEquipBtn');
    this.toggleSkillsBtn = document.getElementById('toggleSkillsBtn');
    this.toggleRankBtn = document.getElementById('toggleRankBtn');
    this.toggleChatBtn = document.getElementById('toggleChatBtn');

    this.saveBtn.addEventListener('click', onSave);
    this.endRoundBtn.addEventListener('click', onEndRound);
    this.arrangeBtn.addEventListener('click', onToggleArrange);
    this.toggleInvBtn.addEventListener('click', onToggleInv);
    this.toggleEquipBtn.addEventListener('click', onToggleEquip);
    this.toggleSkillsBtn.addEventListener('click', onToggleSkills);
    this.toggleRankBtn.addEventListener('click', onToggleRank);
    this.toggleChatBtn.addEventListener('click', onToggleChat);
  }

  show() {
    this.hudEl.classList.add('visible');
  }

  setPanelStates({ inv, equip, skills, rank, chat }) {
    this.toggleInvBtn.classList.toggle('active', inv);
    this.toggleEquipBtn.classList.toggle('active', equip);
    this.toggleSkillsBtn.classList.toggle('active', skills);
    this.toggleRankBtn.classList.toggle('active', rank);
    this.toggleChatBtn.classList.toggle('active', chat);
  }

  update(state) {
    this.arrangeBtn.style.display = state.location === 'tent' ? 'flex' : 'none';
    this.arrangeBtn.classList.toggle('active', state.arrange.active);
    this.arrangeBtn.textContent = state.arrange.active ? 'Done Arranging (B)' : 'Arrange Tent (B)';

    const rem = Math.max(0, state.roundEndsAt - Date.now());
    if (rem <= 0) {
      this.roundTimerPill.style.display = 'none';
      this.endRoundBtn.style.display = 'flex';
    } else {
      this.roundTimerPill.style.display = 'flex';
      this.endRoundBtn.style.display = 'none';
      const totalSec = Math.floor(rem / 1000);
      const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
      const secs = String(totalSec % 60).padStart(2, '0');
      this.timerText.textContent = `${mins}:${secs}`;
    }
  }
}