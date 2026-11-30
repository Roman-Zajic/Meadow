export class HudUI {
  constructor(onSave, onEndRound, onToggleArrange) {
    this.hudEl = document.getElementById('hud');
    this.rightDockEl = document.getElementById('rightDock');
    this.roundTimerPill = document.getElementById('roundTimerPill');
    this.endRoundBtn = document.getElementById('endRoundBtn');
    this.timerText = document.getElementById('timerText');
    this.saveBtn = document.getElementById('saveBtn');
    this.arrangeBtn = document.getElementById('arrangeBtn');

    this.saveBtn.addEventListener('click', onSave);
    this.endRoundBtn.addEventListener('click', onEndRound);
    this.arrangeBtn.addEventListener('click', onToggleArrange);
  }

  show() {
    this.hudEl.classList.add('visible');
    this.rightDockEl.classList.add('visible');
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