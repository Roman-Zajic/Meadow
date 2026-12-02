import { CONFIG } from '../config.js';

const LOCAL_GLOBAL_KEY = 'meadow_chat_global_v1';
const MAX_MESSAGES = 40;
const MAX_TEXT_LEN = 160;

function getBaseUrl() {
  return (CONFIG.FIREBASE_DB_URL || '').trim().replace(/\/+$/, '');
}

function readLocalJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback;
  } catch {
    return fallback;
  }
}

function sortByTimestamp(list) {
  return [...list].sort((a, b) => {
    const ta = Number(a.createdAt) || 0;
    const tb = Number(b.createdAt) || 0;
    if (ta !== tb) return ta - tb;
    return String(a.id || '').localeCompare(String(b.id || ''));
  });
}

function mapEntriesToList(data) {
  if (!data || typeof data !== 'object') return [];
  const list = Object.entries(data)
    .filter(([, m]) => m && m.text)
    .map(([id, m]) => ({ id, ...m }));
  return sortByTimestamp(list);
}

export async function fetchGlobalMessages() {
  const baseUrl = getBaseUrl();
  if (!baseUrl) {
    return sortByTimestamp(readLocalJson(LOCAL_GLOBAL_KEY, [])).slice(-MAX_MESSAGES);
  }
  const url = `${baseUrl}/chat/global.json?orderBy=%22$key%22&limitToLast=${MAX_MESSAGES}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to load global chat');
  return mapEntriesToList(await res.json());
}

export async function sendGlobalMessage(account, text) {
  if (!account) return { ok: false, error: 'Not logged in.' };
  const clean = text.trim().slice(0, MAX_TEXT_LEN);
  if (!clean) return { ok: false, error: 'Empty message.' };

  const entry = {
    fromKey: account.key,
    fromName: account.name,
    text: clean,
    createdAt: Date.now()
  };

  const baseUrl = getBaseUrl();
  if (!baseUrl) {
    const list = sortByTimestamp(readLocalJson(LOCAL_GLOBAL_KEY, []));
    list.push({ id: `${entry.createdAt}_${Math.random().toString(36).slice(2, 6)}`, ...entry });
    localStorage.setItem(LOCAL_GLOBAL_KEY, JSON.stringify(list.slice(-MAX_MESSAGES)));
    return { ok: true };
  }

  const res = await fetch(`${baseUrl}/chat/global.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entry)
  });
  if (!res.ok) return { ok: false, error: 'Failed to send message.' };
  return { ok: true };
}