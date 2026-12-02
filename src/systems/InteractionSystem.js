import { getTentDoorTile } from './TentLayoutSystem.js';

export function findClosestInteractable(state) {
  if (state.arrange.active) {
    state.highlightedTarget = null;
    return null;
  }

  if (state.extraction.active && state.extraction.targetRef) {
    const ext = state.extraction;
    const locked = { type: ext.targetType, ref: ext.targetRef, label: '', x: ext.x, y: ext.y, range: 1.5 };
    state.highlightedTarget = locked;
    return locked;
  }

  const p = state.player;
  const candidates = [];

  if (state.location === 'tent') {
    const door = getTentDoorTile(state.tentSize);
    candidates.push({ type: 'exit', label: 'Exit Tent (E)', x: door.x + 0.5, y: door.y + 0.65, range: 0.95 });

    for (const obj of state.tentObjects) {
      const cx = obj.x + obj.w * 0.5;
      const cy = obj.y + obj.h * 0.5;
      const labels = {
        bed: ['bed', 'Rest on Bed (E)', 1.35],
        chest: ['container', 'Open Chest (E)', 1.25],
        craft: ['craft', 'Crafting Table (E)', 1.25],
        stove: ['stove', 'Use Stove (E)', 1.25],
        anvil: ['anvil', 'Use Anvil (E)', 1.25],
        alchemy_table: ['alchemy_table', 'Alchemy Table (E)', 1.25],
        tanning_rack: ['tanning_rack', 'Tanning Rack (E)', 1.25]
      };
      const entry = labels[obj.type];
      if (entry) candidates.push({ type: entry[0], ref: obj, label: entry[1], x: cx, y: cy, range: entry[2] });
    }
  } else if (state.world) {
    const t = state.world.tent;
    candidates.push({ type: 'tent', ref: t, label: 'Enter Tent (E)', x: t.x + 1.0, y: t.y + 2.15, range: 1.15 });

    for (const patch of state.world.stones || []) {
      for (const rock of patch.rocks) {
        if (rock.remaining > 0) candidates.push({ type: 'stone', ref: rock, label: `Mine Stone (E) [${rock.remaining}]`, x: rock.x, y: rock.y, range: 1.25 });
      }
    }
    for (const forest of state.world.forests || []) {
      for (const tree of forest.trees) {
        if (tree.remaining > 0) candidates.push({ type: 'tree', ref: tree, label: `Chop Tree (E) [${tree.remaining}]`, x: tree.x, y: tree.y, range: 1.2 });
      }
    }
    for (const pond of state.world.ponds || []) {
      for (const spot of pond.spots) {
        if (spot.remaining > 0) candidates.push({ type: 'pond', ref: spot, label: `Fish (E) [${spot.remaining}]`, x: spot.x, y: spot.y, range: 1.35 });
      }
    }
    for (const patch of state.world.herbs || []) {
      for (const bush of patch.bushes) {
        if (bush.remaining > 0) candidates.push({ type: 'herb', ref: bush, label: `Forage Herbs (E) [${bush.remaining}]`, x: bush.x, y: bush.y, range: 1.25 });
      }
    }
    for (const patch of state.world.hunting || []) {
      for (const animal of patch.animals) {
        if (animal.remaining > 0) candidates.push({ type: 'hunt', ref: animal, label: `Hunt (E) [${animal.remaining}]`, x: animal.x, y: animal.y, range: 1.3 });
      }
    }
  }

  let closest = null;
  let bestDist = Infinity;
  for (const c of candidates) {
    const d = Math.hypot(p.x - c.x, p.y - c.y);
    if (d <= c.range && d < bestDist) {
      bestDist = d;
      closest = c;
    }
  }

  state.highlightedTarget = closest;
  return closest;
}