import { fetchGlobalMessages, sendGlobalMessage } from '../systems/ChatSystem.js';

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function formatTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  const now = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) return `${hh}:${mm}`;
  const dd = String(d.getDate()).padStart(2, '0');
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mo} ${hh}:${mm}`;
}

export class ChatUI {
  constructor(state, onNotify) {
    this.state = state;
    this.onNotify = onNotify;

    this.panelEl = document.getElementById('chatCorner');
    this.unreadDotEl = document.getElementById('chatUnreadDot');
    this.dockUnreadDotEl = document.getElementById('dockUnreadDot');
    this.messagesEl = document.getElementById('chatMessages');
    this.msgInput = document.getElementById('chatInput');
    this.sendBtn = document.getElementById('chatSendBtn');

    this.messages = [];
    this.seenIds = new Set();
    this.initialized = false;
    this.unreadCount = 0;
    this.pollTimer = null;
    this.sending = false;

    this.sendBtn.addEventListener('click', () => this.handleSend());
    this.msgInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.handleSend();
      } else if (e.key === 'Escape') {
        this.msgInput.blur();
      }
    });
  }

  isVisible() {
    return this.panelEl.classList.contains('visible');
  }

  isDockCollapsed() {
    return Boolean(document.getElementById('rightDock')?.classList.contains('collapsed'));
  }

  isSidePanelCollapsed() {
    return Boolean(document.getElementById('sidePanelBox')?.classList.contains('collapsed'));
  }

  isActivelyViewing() {
    return this.isVisible() && !this.isDockCollapsed() && !this.isSidePanelCollapsed();
  }

  setVisible(visible) {
    this.panelEl.classList.toggle('visible', visible);
    if (this.isActivelyViewing()) {
      this.unreadCount = 0;
    }
    this.updateBadges();
    if (visible) {
      this.refresh();
      this.renderMessages(true);
    }
  }

  syncVisibility() {
    if (this.isActivelyViewing()) {
      this.unreadCount = 0;
    }
    this.updateBadges();
  }

  start() {
    this.refresh();
    clearInterval(this.pollTimer);
    this.pollTimer = setInterval(() => {
      if (this.state.started) this.refresh();
    }, 4000);
  }

  updateBadges() {
    const dockCollapsed = this.isDockCollapsed();
    const viewing = this.isActivelyViewing();
    const hasUnread = this.unreadCount > 0;
    const label = this.unreadCount > 99 ? '99+' : String(this.unreadCount);

    if (this.unreadDotEl) {
      this.unreadDotEl.textContent = label;
      this.unreadDotEl.classList.toggle('visible', hasUnread && !viewing);
    }
    if (this.dockUnreadDotEl) {
      this.dockUnreadDotEl.textContent = label;
      this.dockUnreadDotEl.classList.toggle('visible', hasUnread && dockCollapsed);
    }
  }

  async refresh() {
    if (!this.state.account) return;
    try {
      const list = await fetchGlobalMessages();
      this.messages = list;

      if (!this.initialized) {
        for (const m of list) this.seenIds.add(m.id);
        this.initialized = true;
      } else {
        const viewing = this.isActivelyViewing();
        for (const m of list) {
          if (!this.seenIds.has(m.id)) {
            this.seenIds.add(m.id);
            if (!viewing && m.fromKey !== this.state.account.key) {
              this.unreadCount += 1;
            }
          }
        }
      }

      if (this.isActivelyViewing()) {
        this.unreadCount = 0;
      }
      this.updateBadges();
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
      const res = await sendGlobalMessage(this.state.account, raw);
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

    if (this.messages.length === 0) {
      el.innerHTML = '<div class="muted">No messages yet.</div>';
      return;
    }

    el.innerHTML = '';
    for (const m of this.messages) {
      const row = document.createElement('div');
      row.className = 'chat-msg';

      const timeSpan = document.createElement('span');
      timeSpan.className = 'chat-time';
      timeSpan.textContent = `[${formatTime(m.createdAt)}] `;
      if (m.createdAt) timeSpan.title = new Date(m.createdAt).toLocaleString();
      row.appendChild(timeSpan);

      const nameSpan = document.createElement('span');
      nameSpan.className = `chat-author${m.fromKey === myKey ? ' me' : ''}`;
      nameSpan.textContent = m.fromName;
      row.appendChild(nameSpan);

      const textSpan = document.createElement('span');
      textSpan.innerHTML = `: ${escapeHtml(m.text)}`;
      row.appendChild(textSpan);

      el.appendChild(row);
    }

    if (forceScroll || wasNearBottom) {
      el.scrollTop = el.scrollHeight;
    }
  }
}