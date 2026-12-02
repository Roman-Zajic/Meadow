import { CONFIG } from '../config.js';
import { MASTERY_DATA } from '../data/dataLoader.js';
import { SKILLS, SKILL_ORDER } from '../data/skills.js';
import { createInitialSkills } from './SkillsSystem.js';
import { buildSavePayload } from './SaveSystem.js';

const LOCAL_PLAYERS_KEY = 'meadow_players_local_v1';

function getBaseUrl() {
  return (CONFIG.FIREBASE_DB_URL || '').trim().replace(/\/+$/, '');
}

export function isRemoteRepoEnabled() {
  return Boolean(getBaseUrl());
}

function normalizeCharKey(name) {
  return name.trim().toLowerCase().replace(/\s+/g, '_');
}

function validateCredentials(name, password) {
  const cleanName = name.trim();
  if (cleanName.length < 2 || cleanName.length > 16) return 'Name must be 2–16 characters.';
  if (!/^[a-zA-Z0-9 _-]+$/.test(cleanName)) return 'Use only letters, numbers, spaces, _ or -.';
  if (!password || password.length < 3) return 'Password must be at least 3 characters.';
  return null;
}

export function getUnlockedMapFromMastery(mastery, skills = null, permLevels = null) {
  const map = {};
  for (const [skillId, cfg] of Object.entries(MASTERY_DATA.skillUnlocks)) {
    map[skillId] = Boolean(
      mastery?.[cfg.unlockKey] ||
      ((skills?.[skillId]?.level ?? 1) > 1) ||
      ((permLevels?.[skillId] ?? 0) > 0)
    );
  }
  return map;
}

export function getTotalScore(skills, masteryEarned = null, permLevels = null, unlockedMap = {}) {
  let totalLevel = 0;
  let totalMastery = 0;
  for (const k of SKILL_ORDER) {
    if (!SKILLS[k]?.unlockedByDefault && !unlockedMap?.[k]) continue;
    totalLevel += (skills?.[k]?.level ?? 1) + (permLevels?.[k] ?? 0);
    totalMastery += masteryEarned?.[k] ?? 0;
  }
  return { totalLevel, totalMastery };
}

async function hashPassword(charKey, password) {
  const raw = `meadow_v1:${charKey}:${password}`;
  if (window.crypto?.subtle) {
    const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

function readLocalAll() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_PLAYERS_KEY) || '{}');
  } catch {
    return {};
  }
}

function writeLocalAll(data) {
  localStorage.setItem(LOCAL_PLAYERS_KEY, JSON.stringify(data));
}

async function readPlayer(key) {
  const baseUrl = getBaseUrl();
  if (!baseUrl) return readLocalAll()[key] || null;
  const res = await fetch(`${baseUrl}/players/${encodeURIComponent(key)}.json`);
  if (!res.ok) throw new Error('Failed to reach player repository');
  return res.json();
}

async function writePlayer(key, record) {
  const baseUrl = getBaseUrl();
  if (!baseUrl) {
    const all = readLocalAll();
    all[key] = record;
    writeLocalAll(all);
    return;
  }
  const res = await fetch(`${baseUrl}/players/${encodeURIComponent(key)}.json`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(record)
  });
  if (!res.ok) throw new Error('Failed to save to player repository');
}

async function readAllPlayers() {
  const baseUrl = getBaseUrl();
  if (!baseUrl) return readLocalAll();
  const res = await fetch(`${baseUrl}/players.json`);
  if (!res.ok) throw new Error('Failed to load ranking');
  return (await res.json()) || {};
}

export async function registerCharacter(name, password) {
  const err = validateCredentials(name, password);
  if (err) return { ok: false, error: err };

  const key = normalizeCharKey(name);
  try {
    if (await readPlayer(key)) return { ok: false, error: 'Character name already taken.' };

    const passHash = await hashPassword(key, password);
    const skills = createInitialSkills();
    const permLevels = {};
    const masteryEarned = {};
    for (const k of SKILL_ORDER) {
      permLevels[k] = 0;
      masteryEarned[k] = 0;
    }
    const { totalLevel, totalMastery } = getTotalScore(skills, masteryEarned, permLevels, {});

    const record = {
      name: name.trim(),
      passHash,
      skills,
      permLevels,
      masteryEarned,
      unlockedSkills: {},
      totalLevel,
      totalMastery,
      saveData: null,
      updatedAt: Date.now()
    };

    await writePlayer(key, record);
    return { ok: true, account: { key, name: record.name, passHash, skills, saveData: null } };
  } catch {
    return { ok: false, error: 'Repository error. Check connection or DB URL.' };
  }
}

export async function loginCharacter(name, password) {
  const err = validateCredentials(name, password);
  if (err) return { ok: false, error: err };

  const key = normalizeCharKey(name);
  try {
    const record = await readPlayer(key);
    if (!record) return { ok: false, error: 'Character not found.' };

    const passHash = await hashPassword(key, password);
    if (record.passHash !== passHash) return { ok: false, error: 'Incorrect password.' };

    return {
      ok: true,
      account: {
        key,
        name: record.name,
        passHash,
        skills: record.skills || createInitialSkills(),
        saveData: record.saveData || null
      }
    };
  } catch {
    return { ok: false, error: 'Repository error. Check connection or DB URL.' };
  }
}

export async function syncPlayerToRepo(state, saveData = null) {
  if (!state.account) return { ok: false };
  const masteryEarned = state.mastery?.earned || {};
  const permLevels = state.mastery?.permLevels || {};
  const unlockedSkills = getUnlockedMapFromMastery(state.mastery, state.skills, permLevels);
  const { totalLevel, totalMastery } = getTotalScore(state.skills, masteryEarned, permLevels, unlockedSkills);

  const record = {
    name: state.account.name,
    passHash: state.account.passHash,
    skills: state.skills,
    permLevels,
    masteryEarned,
    unlockedSkills,
    totalLevel,
    totalMastery,
    saveData: saveData || buildSavePayload(state),
    updatedAt: Date.now()
  };

  try {
    await writePlayer(state.account.key, record);
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

export async function fetchAllPlayers() {
  try {
    const all = await readAllPlayers();
    const players = Object.entries(all)
      .filter(([, p]) => p && p.name)
      .map(([key, p]) => {
        const skills = p.skills || {};
        const permLevels = p.permLevels || p.saveData?.mastery?.permLevels || {};
        const masteryEarned = p.masteryEarned || p.saveData?.mastery?.earned || {};
        const unlockedSkills = {
          ...getUnlockedMapFromMastery(p.saveData?.mastery, skills, permLevels),
          ...(p.unlockedSkills || {}),
          ...(p.cookingUnlocked ? { cooking: true } : {}),
          ...(p.smithingUnlocked ? { smithing: true } : {})
        };
        const effectiveSkills = {};
        for (const k of SKILL_ORDER) {
          effectiveSkills[k] = (skills[k]?.level ?? 1) + (permLevels[k] ?? 0);
        }
        const computed = getTotalScore(skills, masteryEarned, permLevels, unlockedSkills);
        return {
          key,
          name: p.name,
          skills,
          permLevels,
          effectiveSkills,
          masteryEarned,
          unlockedSkills,
          totalLevel: computed.totalLevel,
          totalMastery: computed.totalMastery
        };
      });
    return { ok: true, players };
  } catch {
    return { ok: false, error: 'Could not load ranking.' };
  }
}

export function sortPlayersByCategory(players, category = 'total') {
  return [...players].sort((a, b) => {
    if (category === 'total') return (b.totalLevel - a.totalLevel) || (b.totalMastery - a.totalMastery);
    const la = a.effectiveSkills?.[category] ?? 1;
    const lb = b.effectiveSkills?.[category] ?? 1;
    const ma = a.masteryEarned?.[category] ?? 0;
    const mb = b.masteryEarned?.[category] ?? 0;
    return (lb - la) || (mb - ma) || (b.totalLevel - a.totalLevel);
  });
}