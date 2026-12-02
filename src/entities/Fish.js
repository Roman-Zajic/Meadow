export function createFishForPonds(ponds) {
  const fish = [];
  ponds.forEach((pond, pondIdx) => {
    for (let i = 0; i < 4; i++) {
      fish.push({
        pondIdx,
        cx: pond.x + pond.w * 0.5,
        cy: pond.y + pond.h * 0.5,
        rx: 0.65 + Math.random() * 0.7,
        ry: 0.55 + Math.random() * 0.65,
        speed: (0.55 + Math.random() * 0.5) * (i % 2 === 0 ? 1 : -1),
        phase: Math.random() * Math.PI * 2,
        color: i === 0 ? '#ffa94d' : '#ffd8a8'
      });
    }
  });
  return fish;
}
