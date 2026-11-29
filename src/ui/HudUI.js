export class HudUI {
  constructor(onSave, onToggleArrange) {
    this.hudEl = document.getElementById('hud');
    this.locText = document.getElementById('locText');
    this.coordText = document.getElementById('coordText');
    this.timerText = document.getElementById('timerText');
    this.saveBtn = document.getElementById('saveBtn');
    this.arrangeBtn = document.getElementById('arrangeBtn');

    this.saveBtn.addEventListener('click', onSave);
    this.arrangeBtn.addEventListener('click', onToggleArrange);
  }

  show() {
    this.hudEl.classList.add('visible');
  }

  update(state) {
    this.locText.textContent = state.location === 'tent'
      ? `Tent (${state.tentSize.w}×${state.tentSize.h})`
      : 'Grass Plain';
    this.coordText.textContent = `X: ${Math.floor(state.player.x)}, Y: ${Math.floor(state.player.y)}`;

    this.arrangeBtn.style.display = state.location === 'tent' ? 'flex' : 'none';
    this.arrangeBtn.classList.toggle('active', state.arrange.active);
    this.arrangeBtn.textContent = state.arrange.active ? 'Done Arranging (B)' : 'Arrange Tent (B)';

    const rem = Math.max(0, state.roundEndsAt - Date.now());
    const totalSec = Math.floor(rem / 1000);
    const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const secs = String(totalSec % 60).padStart(2, '0');
    this.timerText.textContent = `${mins}:${secs}`;
  }
}