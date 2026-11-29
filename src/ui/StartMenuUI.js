export class StartMenuUI {
  constructor(onLogin, onCreate) {
    this.screen = document.getElementById('startScreen');
    this.nameInput = document.getElementById('charNameInput');
    this.passInput = document.getElementById('charPassInput');
    this.statusEl = document.getElementById('authStatus');
    this.loginBtn = document.getElementById('loginBtn');
    this.createBtn = document.getElementById('createBtn');

    const lastName = localStorage.getItem('meadow_last_char');
    if (lastName) this.nameInput.value = lastName;

    const runAction = async (fn) => {
      const name = this.nameInput.value;
      const password = this.passInput.value;
      this.setBusy(true, 'Connecting...');
      const res = await fn(name, password);
      if (res?.ok) {
        localStorage.setItem('meadow_last_char', name.trim());
        this.hide();
      } else {
        this.setBusy(false, res?.error || 'Authentication failed.');
      }
    };

    this.loginBtn.addEventListener('click', () => runAction(onLogin));
    this.createBtn.addEventListener('click', () => runAction(onCreate));
    this.passInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') runAction(onLogin);
    });
  }

  setBusy(busy, msg = '') {
    this.loginBtn.disabled = busy;
    this.createBtn.disabled = busy;
    this.statusEl.textContent = msg;
    this.statusEl.className = busy ? 'auth-status muted' : 'auth-status error';
  }

  hide() {
    this.screen.classList.add('hidden');
  }
}