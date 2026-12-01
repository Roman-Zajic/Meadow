export function drawMoveTarget(ctx, player, camera, viewW, viewH, time) {
  if (!player.target) return;
  const pos = camera.worldToScreen(player.target.x, player.target.y, 0, viewW, viewH);
  const pulse = 0.75 + Math.sin(time * 8) * 0.25;

  ctx.save();
  ctx.strokeStyle = `rgba(125, 249, 255, ${0.75 * pulse})`;
  ctx.fillStyle = `rgba(125, 249, 255, ${0.16 * pulse})`;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(pos.x, pos.y, 10 * pulse, 6 * pulse, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawGhostPlayer(ctx, player, extraction, camera, viewW, viewH, time) {
  const speed = Math.hypot(player.vx, player.vy);
  const hop = speed > 0.25
    ? Math.abs(Math.sin(player.walkCycle)) * 0.14
    : Math.sin(time * 2.5) * 0.025;

  const ground = camera.worldToScreen(player.x, player.y, 0, viewW, viewH);
  const bodyPos = camera.worldToScreen(player.x, player.y, hop, viewW, viewH);

  const shadowScale = 1 - hop * 1.5;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(ground.x, ground.y + 1, 14 * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(bodyPos.x, bodyPos.y);
  ctx.transform(1, 0, player.leanX, 1, 0, 0);

  const grad = ctx.createLinearGradient(-12, -34, 12, 0);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(1, '#c8d6f0');
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.roundRect(-12, -34, 24, 34, [12, 12, 8, 8]);
  ctx.fill();

  ctx.strokeStyle = 'rgba(20, 32, 48, 0.25)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  if (player.facingY > -0.65) {
    const lookX = player.facingX * 4.2;
    const lookY = player.facingY * 2.1;

    ctx.fillStyle = '#1b2234';
    ctx.beginPath();
    ctx.roundRect(-7 + lookX * 0.8, -23 + lookY, 14, 6, 3);
    ctx.fill();

    ctx.fillStyle = '#7df9ff';
    ctx.beginPath();
    ctx.arc(-3 + lookX, -20 + lookY, 1.5, 0, Math.PI * 2);
    ctx.arc(3 + lookX, -20 + lookY, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (extraction?.active) {
    const barW = 46;
    const barH = 7;
    const bx = bodyPos.x - barW * 0.5;
    const by = bodyPos.y - 48;
    const remSec = Math.max(0, (1 - Math.min(1, extraction.progress)) * (extraction.duration || 0));

    ctx.fillStyle = 'rgba(12, 18, 14, 0.85)';
    ctx.beginPath();
    ctx.roundRect(bx - 1, by - 1, barW + 2, barH + 2, 4);
    ctx.fill();

    ctx.fillStyle = '#7df9ff';
    ctx.beginPath();
    ctx.roundRect(bx, by, barW * Math.min(1, extraction.progress), barH, 3);
    ctx.fill();

    ctx.fillStyle = '#edf5ee';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${remSec.toFixed(1)}s`, bodyPos.x, by - 4);
  }
}