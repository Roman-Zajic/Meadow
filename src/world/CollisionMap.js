export function getSolidBoxes(location, world) {
  if (location === 'tent') {
    return [
      { x: 0.05, y: 0.05, w: 1.9, h: 0.92 }, // Bed (2x1)
      { x: 3.05, y: 0.05, w: 0.9, h: 0.9 },  // Chest (1x1)
      { x: 0.05, y: 2.05, w: 0.9, h: 0.9 }   // Crafting Table (1x1)
    ];
  }

  if (!world) return [];
  const boxes = [];
  boxes.push({ x: world.tent.x + 0.08, y: world.tent.y + 0.08, w: 1.84, h: 1.84 });

  for (const patch of world.stones) {
    for (const r of patch.rocks) {
      boxes.push({ x: r.x - 0.26, y: r.y - 0.18, w: 0.52, h: 0.36 });
    }
  }
  for (const p of world.ponds) {
    boxes.push({ x: p.x + 0.1, y: p.y + 0.1, w: p.w - 0.2, h: p.h - 0.2 });
  }
  for (const f of world.forests) {
    for (const t of f.trees) {
      boxes.push({ x: t.x - 0.22, y: t.y - 0.18, w: 0.44, h: 0.36 });
    }
  }
  return boxes;
}