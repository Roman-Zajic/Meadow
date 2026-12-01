import {
  fetchGlobalMessages,
  sendGlobalMessage,
  fetchWhispers,
  sendWhisper
} from '../systems/ChatSystem.js';

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function formatTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export class ChatUI {
  constructor(state, onOpenChat, onNotify) {
    this.state = state;
    this.onOpenChat = onOpenChat;
    this.onNotify = onNotify;

    this.panelEl = document.getElementById('chatCorner');
    this.tabBtns = Array.from(document.querySelectorAll('#chatTabs .rank-tab'));
    this.whispersTabBtn = this.tabBtns.find((b) => b.dataset.tab === 'whispers');
    this.unreadDotEl = document.getElementById('chatUnreadDot');
    this.dockUnreadDotEl = document.getElementById('dockUnreadDot');
    this.messagesEl = document.getElementById('chatMessages');
    this.whisperRowEl = document.getElementById('whisperTargetRow');
    this.targetInput = document.getElementById('whisperTargetInput');
    this.msgInput = document.getElementById('chatInput');
    this.sendBtn = document.getElementById('chatSendBtn');

    this.activeTab = 'global';
    this.globalMessages = [];
    this.whisperMessages = [];
    this.seenWhisperIds = new Set();
    this.initializedWhispers = false;
    this.unreadWhispers = 0;
    this.pollTimer = null;
    this.sending = false;

    for (const btn of this.tabBtns) {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.tab;
        if (this.activeTab === 'whispers') {
          this.unreadWhispers = 0;
        }
        this.updateTabs();
        this.renderMessages(true);
      });
    }

    this.sendBtn.addEventListener('click', () => this.handleSend());
    this.msgInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.handleSend();
      } else if (e.key === 'Escape') {
        this.msgInput.blur();
      }
    });
    this.targetInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.msgInput.focus();
      } else if (e.key === 'Escape') {
        this.targetInput.blur();
      }
    });
  }

  isVisible() {
    return this.panelEl.classList.contains('visible');
  }

  isDockCollapsed() {
    return Boolean(document.getElementById('rightDock')?.classList.contains('collapsed'));
  }

  setVisible(visible) {
    this.panelEl.classList.toggle('visible', visible);
    if (visible && !this.isDockCollapsed() && this.activeTab === 'whispers') {
      this.unreadWhispers = 0;
    }
    this.updateTabs();
    if (visible) {
      this.refresh();
      this.renderMessages(true);
    }
  }

  onDockToggled(collapsed) {
    if (!collapsed && this.isVisible() && this.activeTab === 'whispers') {
      this.unreadWhispers = 0;
    }
    this.updateTabs();
  }

  start() {
    this.refresh();
    clearInterval(this.pollTimer);
    this.pollTimer = setInterval(() => {
      if (this.state.started) this.refresh();
    }, 4000);
  }

  updateTabs() {
    for (const btn of this.tabBtns) {
      btn.classList.toggle('active', btn.dataset.tab === this.activeTab);
    }
    this.whisperRowEl.style.display = this.activeTab === 'whispers' ? 'flex' : 'none';
    this.msgInput.placeholder = this.activeTab === 'whispers'
      ? 'Write a whisper...'
      : 'Global (or /w name msg)';

    if (this.whispersTabBtn) {
      this.whispersTabBtn.textContent = this.unreadWhispers > 0
        ? `Whispers (${this.unreadWhispers})`
        : 'Whispers';
    }
    const dockCollapsed = this.isDockCollapsed();
    if (this.unreadDotEl) {
      this.unreadDotEl.classList.toggle('visible', this.unreadWhispers > 0 && !this.isVisible());
    }
    if (this.dockUnreadDotEl) {
      this.dockUnreadDotEl.classList.toggle('visible', this.unreadWhispers > 0 && dockCollapsed);
    }
  }

  startWhisperTo(playerName) {
    if (!playerName) return;
    this.activeTab = 'whispers';
    this.unreadWhispers = 0;
    this.targetInput.value = playerName;
    if (!this.isVisible() || this.isDockCollapsed()) {
      this.onOpenChat();
    } else {
      this.updateTabs();
      this.renderMessages(true);
    }
    this.msgInput.focus();
  }

  async refresh() {
    if (!this.state.account) return;
    try {
      const [globals, whispers] = await Promise.all([
        fetchGlobalMessages(),
        fetchWhispers(this.state.account.key)
      ]);
      this.globalMessages = globals;

      if (!this.initializedWhispers) {
        for (const w of whispers) this.seenWhisperIds.add(w.id);
        this.initializedWhispers = true;
      } else {
        const viewingWhispers = this.isVisible() && !this.isDockCollapsed() && this.activeTab === 'whispers';
        for (const w of whispers) {
          if (!this.seenWhisperIds.has(w.id)) {
            this.seenWhisperIds.add(w.id);
            if (!viewingWhispers && w.fromKey !== this.state.account.key) {
              this.unreadWhispers += 1;
            }
          }
        }
      }

      this.whisperMessages = whispers;
      this.updateTabs();
      if (this.isVisible()) this.renderMessages(false);
    } catch {
      // Ignore transient network errors during background polling
    }
  }

  async handleSend() {
    if (this.sending || !this.state.account) return;
    const raw = this.msgInput.value.trim();
    if (!raw) return;

    this.sending = true;
    this.sendBtn.disabled = true;

    try {
      let res;
      if (this.activeTab === 'global' && raw.startsWith('/w ')) {
        const rest = raw.slice(3).trim();
        const spaceIdx = rest.indexOf(' ');
        if (spaceIdx === -1) {
          this.onNotify('Usage: /w Name message');
          return;
        }
        const targetName = rest.slice(0, spaceIdx);
        const text = rest.slice(spaceIdx + 1);
        res = await sendWhisper(this.state.account, targetName, text);
        if (res.ok) {
          this.targetInput.value = res.toName;
          this.activeTab = 'whispers';
          this.unreadWhispers = 0;
        }
      } else if (this.activeTab === 'whispers') {
        res = await sendWhisper(this.state.account, this.targetInput.value, raw);
      } else {
        res = await sendGlobalMessage(this.state.account, raw);
      }

      if (!res.ok) {
        this.onNotify(res.error || 'Could not send message.');
        return;
      }

      this.msgInput.value = '';
      await this.refresh();
      this.renderMessages(true);
    } finally {
      this.sending = false;
      this.sendBtn.disabled = false;
    }
  }

  renderMessages(forceScroll = false) {
    const el = this.messagesEl;
    const wasNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 28;
    const myKey = this.state.account?.key;
    const list = this.activeTab === 'whispers' ? this.whisperMessages : this.globalMessages;

    if (list.length === 0) {
      el.innerHTML = `<div class="muted">${
        this.activeTab === 'whispers' ? 'No whispers yet.' : 'No messages yet.'
      }</div>`;
      return;
    }

    el.innerHTML = '';
    for (const m of list) {
      const row = document.createElement('div');
      row.className = 'chat-msg';

      const timeSpan = document.createElement('span');
      timeSpan.className = 'chat-time';
      timeSpan.textContent = `[${formatTime(m.createdAt)}] `;
      row.appendChild(timeSpan);

      if (this.activeTab === 'whispers') {
        row.classList.add('whisper');
        const isMine = m.fromKey === myKey;
        const otherName = isMine ? m.toName : m.fromName;

        const prefix = document.createElement('span');
        prefix.textContent = isMine ? 'To ' : 'From ';
        row.appendChild(prefix);

        const nameBtn = document.createElement('button');
        nameBtn.type = 'button';
        nameBtn.className = 'chat-author';
        nameBtn.textContent = otherName;
        nameBtn.title = `Whisper ${otherName}`;
        nameBtn.addEventListener('click', () => this.startWhisperTo(otherName));
        row.appendChild(nameBtn);

        const textSpan = document.createElement('span');
        textSpan.innerHTML = `: ${escapeHtml(m.text)}`;
        row.appendChild(textSpan);
      } else {
        const nameBtn = document.createElement('button');
        nameBtn.type = 'button';
        nameBtn.className = `chat-author${m.fromKey === myKey ? ' me' : ''}`;
        nameBtn.textContent = m.fromName;
        nameBtn.title = m.fromKey === myKey ? 'You' : `Whisper ${m.fromName}`;
        if (m.fromKey !== myKey) {
          nameBtn.addEventListener('click', () => this.startWhisperTo(m.fromName));
        }
        row.appendChild(nameBtn);

        const textSpan = document.createElement('span');
        textSpan.innerHTML = `: ${escapeHtml(m.text)}`;
        row.appendChild(textSpan);
      }

      el.appendChild(row);
    }

    if (forceScroll || wasNearBottom) {
      el.scrollTop = el.scrollHeight;
    }
  }
}