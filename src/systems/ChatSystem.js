import { CONFIG } from '../config.js';
import { normalizeCharKey } from './AccountSystem.js';

const LOCAL_GLOBAL_KEY = 'meadow_chat_global_v1';
const LOCAL_WHISPERS_KEY = 'meadow_chat_whispers_v1';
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

function mapEntriesToList(data) {
  if (!data || typeof data !== 'object') return [];
  return Object.entries(data)
    .filter(([, m]) => m && m.text)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, m]) => ({ id, ...m }));
}

export async function fetchGlobalMessages() {
  const baseUrl = getBaseUrl();
  if (!baseUrl) {
    return readLocalJson(LOCAL_GLOBAL_KEY, []);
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
    const list = readLocalJson(LOCAL_GLOBAL_KEY, []);
    list.push({ id: String(Date.now()), ...entry });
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

export async function fetchWhispers(myKey) {
  if (!myKey) return [];
  const baseUrl = getBaseUrl();
  if (!baseUrl) {
    const all = readLocalJson(LOCAL_WHISPERS_KEY, {});
    return all[myKey] || [];
  }
  const url = `${baseUrl}/chat/whispers/${encodeURIComponent(myKey)}.json?orderBy=%22$key%22&limitToLast=${MAX_MESSAGES}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to load whispers');
  return mapEntriesToList(await res.json());
}

async function findPlayerName(targetKey) {
  const baseUrl = getBaseUrl();
  if (!baseUrl) {
    const players = readLocalJson('meadow_players_local_v1', {});
    return players[targetKey]?.name || null;
  }
  const res = await fetch(`${baseUrl}/players/${encodeURIComponent(targetKey)}.json`);
  if (!res.ok) return null;
  const record = await res.json();
  return record?.name || null;
}

export async function sendWhisper(account, targetName, text) {
  if (!account) return { ok: false, error: 'Not logged in.' };
  const toKey = normalizeCharKey(targetName || '');
  const clean = text.trim().slice(0, MAX_TEXT_LEN);
  if (!toKey) return { ok: false, error: 'Enter a player name.' };
  if (!clean) return { ok: false, error: 'Empty message.' };

  const resolvedName = await findPlayerName(toKey);
  if (!resolvedName) return { ok: false, error: 'Player not found.' };

  const entry = {
    fromKey: account.key,
    fromName: account.name,
    toKey,
    toName: resolvedName,
    text: clean,
    createdAt: Date.now()
  };

  const baseUrl = getBaseUrl();
  if (!baseUrl) {
    const all = readLocalJson(LOCAL_WHISPERS_KEY, {});
    const item = { id: String(Date.now()), ...entry };
    all[toKey] = [...(all[toKey] || []), item].slice(-MAX_MESSAGES);
    if (toKey !== account.key) {
      all[account.key] = [...(all[account.key] || []), item].slice(-MAX_MESSAGES);
    }
    localStorage.setItem(LOCAL_WHISPERS_KEY, JSON.stringify(all));
    return { ok: true, toName: resolvedName };
  }

  const reqs = [
    fetch(`${baseUrl}/chat/whispers/${encodeURIComponent(toKey)}.json`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry)
    })
  ];

  if (toKey !== account.key) {
    reqs.push(
      fetch(`${baseUrl}/chat/whispers/${encodeURIComponent(account.key)}.json`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry)
      })
    );
  }

  const results = await Promise.all(reqs);
  if (results.some((r) => !r.ok)) {
    return { ok: false, error: 'Failed to send whisper.' };
  }
  return { ok: true, toName: resolvedName };
}