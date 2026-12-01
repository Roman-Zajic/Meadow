export class HudUI {
  constructor(onSave, onEndRound, onToggleArrange, onDockToggled) {
    this.hudEl = document.getElementById('hud');
    this.rightDockEl = document.getElementById('rightDock');
    this.dockToggleBtn = document.getElementById('dockToggleBtn');
    this.dockToggleLabel = document.getElementById('dockToggleLabel');
    this.sidePanelBox = document.getElementById('sidePanelBox');
    this.toggleSidePanelBtn = document.getElementById('toggleSidePanelBtn');
    this.inventoryCorner = document.getElementById('inventoryCorner');
    this.toggleBackpackBtn = document.getElementById('toggleBackpackBtn');

    this.roundTimerPill = document.getElementById('roundTimerPill');
    this.endRoundBtn = document.getElementById('endRoundBtn');
    this.timerText = document.getElementById('timerText');
    this.saveBtn = document.getElementById('saveBtn');
    this.arrangeBtn = document.getElementById('arrangeBtn');

    this.saveBtn.addEventListener('click', onSave);
    this.endRoundBtn.addEventListener('click', onEndRound);
    this.arrangeBtn.addEventListener('click', onToggleArrange);

    this.dockToggleBtn.addEventListener('click', () => {
      const next = !this.isDockCollapsed();
      this.setDockCollapsed(next);
      if (onDockToggled) onDockToggled(next);
    });

    this.toggleSidePanelBtn.addEventListener('click', () => {
      this.setSidePanelCollapsed(!this.sidePanelBox.classList.contains('collapsed'));
    });

    this.toggleBackpackBtn.addEventListener('click', () => {
      this.setBackpackCollapsed(!this.inventoryCorner.classList.contains('collapsed'));
    });
  }

  show() {
    this.hudEl.classList.add('visible');
    this.rightDockEl.classList.add('visible');
    this.dockToggleBtn.classList.add('visible');
    this.setDockCollapsed(window.innerWidth <= 680 || window.innerHeight <= 500);
  }

  isDockCollapsed() {
    return this.rightDockEl.classList.contains('collapsed');
  }

  setDockCollapsed(collapsed) {
    this.rightDockEl.classList.toggle('collapsed', collapsed);
    this.dockToggleBtn.classList.toggle('active', !collapsed);
    this.dockToggleLabel.textContent = collapsed ? 'Panel' : 'Hide';
  }

  setSidePanelCollapsed(collapsed) {
    this.sidePanelBox.classList.toggle('collapsed', collapsed);
    this.toggleSidePanelBtn.textContent = collapsed ? '▸' : '▾';
  }

  setBackpackCollapsed(collapsed) {
    this.inventoryCorner.classList.toggle('collapsed', collapsed);
    this.toggleBackpackBtn.textContent = collapsed ? '+' : '−';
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