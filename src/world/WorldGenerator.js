import { CONFIG } from '../config.js';
import { rectsOverlap } from '../engine/Collision.js';

function randomResourceAmount() {
  return 1 + Math.floor(Math.random() * 10);
}

export function generateGrassDetails() {
  const count = CONFIG.GRID_SIZE * CONFIG.GRID_SIZE;
  const arr = new Array(count);
  for (let i = 0; i < count; i++) {
    arr[i] = {
      tone: (Math.random() - 0.5) * 10,
      hasTuft: Math.random() < 0.2,
      tuftX: 0.2 + Math.random() * 0.6,
      tuftY: 0.25 + Math.random() * 0.55
    };
  }
  return arr;
}

function placeRandomRect(occupied, w, h, margin = 2, pad = 2) {
  for (let tries = 0; tries < 400; tries++) {
    const x = margin + Math.floor(Math.random() * (CONFIG.GRID_SIZE - w - margin * 2));
    const y = margin + Math.floor(Math.random() * (CONFIG.GRID_SIZE - h - margin * 2));
    const candidate = { x, y, w, h };
    if (occupied.every((occ) => !rectsOverlap(candidate, occ, pad))) {
      occupied.push(candidate);
      return candidate;
    }
  }
  return { x: margin, y: margin, w, h };
}

const PATCH_OFFSETS = [
  { dx: 0.75, dy: 0.85, scale: 1.0 },
  { dx: 2.2,  dy: 0.75, scale: 1.1 },
  { dx: 3.3,  dy: 1.2,  scale: 0.92 },
  { dx: 1.1,  dy: 2.15, scale: 1.12 },
  { dx: 2.55, dy: 2.35, scale: 1.02 },
  { dx: 0.85, dy: 3.3,  scale: 0.95 },
  { dx: 3.15, dy: 3.35, scale: 1.06 }
];

function createNodeList(rect, prefix, patchIdx) {
  return PATCH_OFFSETS.map((off, idx) => ({
    id: `${prefix}_${patchIdx}_${idx}`,
    x: rect.x + off.dx + (Math.random() - 0.5) * 0.2,
    y: rect.y + off.dy + (Math.random() - 0.5) * 0.2,
    scale: off.scale,
    remaining: randomResourceAmount(),
    regenTimer: 0
  }));
}

export function ensureWorldHerbs(world) {
  if (!world || Array.isArray(world.herbs)) return;
  const occupied = [
    { x: 18, y: 18, w: 5, h: 5 },
    { x: world.tent.x, y: world.tent.y, w: 2, h: 3 },
    ...(world.stones || []).map((s) => ({ x: s.x, y: s.y, w: s.w, h: s.h })),
    ...(world.ponds || []).map((p) => ({ x: p.x, y: p.y, w: p.w, h: p.h })),
    ...(world.forests || []).map((f) => ({ x: f.x, y: f.y, w: f.w, h: f.h }))
  ];
  world.herbs = [];
  for (let i = 0; i < 2; i++) {
    const r = placeRandomRect(occupied, 4, 4, 2, 2);
    world.herbs.push({ x: r.x, y: r.y, w: 4, h: 4, bushes: createNodeList(r, 'herb', i) });
  }
}

export function ensureWorldHunting(world) {
  if (!world || Array.isArray(world.hunting)) return;
  const occupied = [
    { x: 18, y: 18, w: 5, h: 5 },
    { x: world.tent.x, y: world.tent.y, w: 2, h: 3 },
    ...(world.stones || []).map((s) => ({ x: s.x, y: s.y, w: s.w, h: s.h })),
    ...(world.ponds || []).map((p) => ({ x: p.x, y: p.y, w: p.w, h: p.h })),
    ...(world.forests || []).map((f) => ({ x: f.x, y: f.y, w: f.w, h: f.h })),
    ...(world.herbs || []).map((h) => ({ x: h.x, y: h.y, w: h.w, h: h.h }))
  ];
  world.hunting = [];
  for (let i = 0; i < 2; i++) {
    const r = placeRandomRect(occupied, 4, 4, 2, 2);
    world.hunting.push({ x: r.x, y: r.y, w: 4, h: 4, animals: createNodeList(r, 'hunt', i) });
  }
}

export function generateWorld(keepCenterClear = true) {
  const occupied = keepCenterClear ? [{ x: 18, y: 18, w: 5, h: 5 }] : [];

  const tent = placeRandomRect(occupied, 2, 3, 3, 2);
  tent.h = 2;

  const stones = [];
  for (let i = 0; i < 2; i++) {
    const r = placeRandomRect(occupied, 4, 4, 2, 2);
    stones.push({ x: r.x, y: r.y, w: 4, h: 4, rocks: createNodeList(r, 'stone', i) });
  }

  const fishSpotOffsets = [
    { dx: 1.0,  dy: 0.65 },
    { dx: 2.8,  dy: 0.65 },
    { dx: 0.65, dy: 1.9 },
    { dx: 3.35, dy: 2.0 },
    { dx: 0.9,  dy: 3.3 },
    { dx: 2.1,  dy: 3.35 },
    { dx: 3.2,  dy: 3.25 }
  ];

  const ponds = [];
  for (let i = 0; i < 2; i++) {
    const r = placeRandomRect(occupied, 4, 4, 2, 2);
    const spots = fishSpotOffsets.map((off, sIdx) => ({
      id: `fish_${i}_${sIdx}`,
      x: r.x + off.dx,
      y: r.y + off.dy,
      remaining: randomResourceAmount(),
      regenTimer: 0
    }));
    ponds.push({ x: r.x, y: r.y, w: 4, h: 4, spots });
  }

  const forests = [];
  for (let i = 0; i < 2; i++) {
    const r = placeRandomRect(occupied, 4, 4, 2, 2);
    forests.push({ x: r.x, y: r.y, w: 4, h: 4, trees: createNodeList(r, 'tree', i) });
  }

  const herbs = [];
  for (let i = 0; i < 2; i++) {
    const r = placeRandomRect(occupied, 4, 4, 2, 2);
    herbs.push({ x: r.x, y: r.y, w: 4, h: 4, bushes: createNodeList(r, 'herb', i) });
  }

  const hunting = [];
  for (let i = 0; i < 2; i++) {
    const r = placeRandomRect(occupied, 4, 4, 2, 2);
    hunting.push({ x: r.x, y: r.y, w: 4, h: 4, animals: createNodeList(r, 'hunt', i) });
  }

  return { tent, stones, ponds, forests, herbs, hunting };
}