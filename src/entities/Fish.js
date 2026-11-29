export function createFishForPonds(ponds) {
  const fish = [];
  ponds.forEach((pond, pondIdx) => {
    for (let i = 0; i < 3; i++) {
      fish.push({
        pondIdx,
        cx: pond.x + pond.w * 0.5,
        cy: pond.y + pond.h * 0.5,
        rx: 0.45 + Math.random() * 0.45,
        ry: 0.35 + Math.random() * 0.4,
        speed: (0.6 + Math.random() * 0.5) * (i % 2 === 0 ? 1 : -1),
        phase: Math.random() * Math.PI * 2,
        color: i === 0 ? '#ffa94d' : '#ffd8a8'
      });
    }
  });
  return fish;
}
