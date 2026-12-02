export class PromptUI {
  constructor(onInteract) {
    this.promptEl = document.getElementById('interactPrompt');
    this.btnEl = document.getElementById('interactBtn');
    this.toastEl = document.getElementById('toast');
    this.toastTimer = null;

    this.btnEl.addEventListener('click', onInteract);
  }

  updatePrompt(target, hidden = false) {
    if (!target || hidden) {
      this.promptEl.classList.remove('visible');
      return;
    }
    this.btnEl.textContent = target.label;
    this.promptEl.classList.add('visible');
  }

  showToast(message) {
    this.toastEl.textContent = message;
    this.toastEl.classList.add('visible');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toastEl.classList.remove('visible');
    }, 4500);
  }
}