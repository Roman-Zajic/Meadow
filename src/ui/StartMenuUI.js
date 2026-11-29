export class StartMenuUI {
  constructor(savedData, onStartNew, onContinue) {
    this.screen = document.getElementById('startScreen');
    this.startNewBtn = document.getElementById('startNewBtn');
    this.continueBtn = document.getElementById('continueBtn');

    if (savedData) {
      const gx = Math.floor(savedData.playerX);
      const gy = Math.floor(savedData.playerY);
      const loc = savedData.location === 'tent' ? 'Tent' : `X:${gx}, Y:${gy}`;
      this.continueBtn.style.display = 'block';
      this.continueBtn.textContent = `Continue Saved (${loc})`;
    }

    this.startNewBtn.addEventListener('click', () => {
      this.hide();
      onStartNew();
    });

    this.continueBtn.addEventListener('click', () => {
      this.hide();
      onContinue();
    });
  }

  hide() {
    this.screen.classList.add('hidden');
  }
}