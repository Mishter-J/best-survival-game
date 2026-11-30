// Rendering: painted vale ground, gather nodes, built structures,
// creatures, the player, night darkness cut by firelight, and rain.
import { NODE_KINDS } from './world.js';
import { CREATURE_KINDS } from './creatures.js';

const GROUND_TONES = ['#3a5c2e', '#406634', '#35542a'];

export function drawWorld(ctx, state, camera, nowMs) {
  ctx.fillStyle = '#37582c';
  ctx.fillRect(0, 0, state.viewWidth, state.viewHeight);
  for (const tuft of state.world.grassTufts) {
    const sx = tuft.x - camera.x;
    const sy = tuft.y - camera.y;
    if (sx < -20 || sy < -20 || sx > state.viewWidth + 20 || sy > state.viewHeight + 20) continue;
    ctx.fillStyle = GROUND_TONES[tuft.tone];
    ctx.fillRect(sx, sy, 14, 6);
  }
  for (const pond of state.world.ponds) {
    const sx = pond.x - camera.x;
    const sy = pond.y - camera.y;
    if (sx < -120 || sy < -120 || sx > state.viewWidth + 120 || sy > state.viewHeight + 120) continue;
    ctx.fillStyle = '#274b5c';
    ctx.beginPath();
    ctx.ellipse(sx, sy, pond.radius, pond.radius * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(160,210,235,0.35)';
    ctx.beginPath();
    ctx.ellipse(sx - pond.radius * 0.25, sy - pond.radius * 0.18, pond.radius * 0.4, pond.radius * 0.16, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const node of state.world.nodes) drawGatherNode(ctx, node, camera, nowMs, state);
  for (const structure of state.world.structures) drawStructure(ctx, structure, camera, nowMs);
  for (const creature of state.creatures) drawCreature(ctx, creature, camera, nowMs);
  drawPlayer(ctx, state, camera, nowMs);
  drawParticles(ctx, state, camera);
  drawFloaters(ctx, state, camera);
}

function drawGatherNode(ctx, node, camera, nowMs, state) {
  const sx = node.x - camera.x;
  const sy = node.y - camera.y;
  if (sx < -70 || sy < -70 || sx > state.viewWidth + 70 || sy > state.viewHeight + 70) return;
  const depleted = node.hitsLeft <= 0;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(1.35, 1.35);
  if (node.kind === 'pine') {
    ctx.fillStyle = '#5a3d22';
    ctx.fillRect(-4, 6, 8, 16);
    ctx.fillStyle = depleted ? '#4c5a3a' : '#1f4d2a';
    const sway = Math.sin(nowMs / 900 + node.sway) * 2;
    ctx.beginPath();
    ctx.moveTo(sway, -34);
    ctx.lineTo(-20, 8);
    ctx.lineTo(20, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = depleted ? '#5a6a44' : '#276234';
    ctx.beginPath();
    ctx.moveTo(sway, -22);
    ctx.lineTo(-14, 4);
    ctx.lineTo(14, 4);
    ctx.closePath();
    ctx.fill();
  } else if (node.kind === 'boulder') {
    ctx.fillStyle = depleted ? '#6a6a66' : '#8b8b84';
    ctx.beginPath();
    ctx.moveTo(-20, 12);
    ctx.lineTo(-12, -12);
    ctx.lineTo(6, -18);
    ctx.lineTo(20, 2);
    ctx.lineTo(14, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(-10, -10, 12, 5);
  } else if (node.kind === 'berry') {
    ctx.fillStyle = depleted ? '#3d5230' : '#2f6b2e';
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    if (!depleted) {
      ctx.fillStyle = '#c23b5e';
      for (const [bx, by] of [[-7, -4], [5, -8], [8, 4], [-4, 6], [0, -1]]) {
        ctx.beginPath();
        ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (node.kind === 'reeds') {
    ctx.strokeStyle = depleted ? '#6a7a4a' : '#7fae4c';
    ctx.lineWidth = 3;
    for (const dx of [-10, -4, 2, 8]) {
      ctx.beginPath();
      ctx.moveTo(dx, 14);
      ctx.quadraticCurveTo(dx + 3, -6, dx + 6, -18);
      ctx.stroke();
    }
  } else if (node.kind === 'flint') {
    ctx.fillStyle = depleted ? '#55504a' : '#3c3a38';
    ctx.beginPath();
    ctx.moveTo(-16, 10);
    ctx.lineTo(-6, -14);
    ctx.lineTo(10, -8);
    ctx.lineTo(16, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d8d2c4';
    ctx.fillRect(-3, -8, 6, 4);
  }
  ctx.restore();
  if (state.highlightNode === node) {
    ctx.strokeStyle = '#ffd98a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, NODE_KINDS[node.kind].radius + 6, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawStructure(ctx, structure, camera, nowMs) {
  const sx = structure.x - camera.x;
  const sy = structure.y - camera.y;
  ctx.save();
  ctx.translate(sx, sy);
  if (structure.kind === 'campfire') {
    ctx.fillStyle = '#6e6e68';
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 17, Math.sin(a) * 11, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#5a3d22';
    ctx.fillRect(-13, 2, 26, 5);
    const flicker = 1 + Math.sin(nowMs / 90) * 0.12;
    ctx.fillStyle = '#e8762a';
    ctx.beginPath();
    ctx.ellipse(0, -6, 10 * flicker, 16 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffc95e';
    ctx.beginPath();
    ctx.ellipse(0, -4, 5.5 * flicker, 9 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (structure.kind === 'wall') {
    ctx.fillStyle = '#7a5a34';
    for (const dx of [-22, -11, 0, 11, 22]) {
      ctx.beginPath();
      ctx.moveTo(dx - 5, 14);
      ctx.lineTo(dx - 5, -10);
      ctx.lineTo(dx, -17);
      ctx.lineTo(dx + 5, -10);
      ctx.lineTo(dx + 5, 14);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#5a3d22';
    ctx.fillRect(-26, -4, 52, 5);
    ctx.fillRect(-26, 6, 52, 5);
  }
  ctx.restore();
}

function drawCreature(ctx, creature, camera, nowMs) {
  const sx = creature.x - camera.x;
  const sy = creature.y - camera.y;
  const spec = CREATURE_KINDS[creature.kind];
  const flashing = nowMs < creature.flashUntil;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, spec.radius * 0.7, spec.radius * 0.9, spec.radius * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  if (creature.kind === 'hare') {
    const hop = Math.abs(Math.sin(nowMs / 160 + creature.hopPhase)) * 5;
    ctx.translate(0, -hop);
    ctx.fillStyle = flashing ? '#ffffff' : '#b09a78';
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flashing ? '#ffffff' : '#c4ac86';
    ctx.beginPath();
    ctx.arc(11, -4, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(8, -18, 3.5, 11);
    ctx.fillRect(13, -17, 3.5, 10);
    ctx.fillStyle = '#2b2118';
    ctx.beginPath();
    ctx.arc(13, -5, 1.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (creature.kind === 'gloomhound') {
    ctx.scale(1.3, 1.3);
    ctx.fillStyle = flashing ? '#ffffff' : '#23202e';
    ctx.beginPath();
    ctx.ellipse(0, 0, 19, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(15, -4, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(9, -11);
    ctx.lineTo(13, -20);
    ctx.lineTo(17, -11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff5e4d';
    ctx.beginPath();
    ctx.arc(18, -5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = flashing ? '#ffffff' : '#23202e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-17, -2);
    ctx.quadraticCurveTo(-26, -8, -24, -16);
    ctx.stroke();
  } else {
    ctx.fillStyle = flashing ? '#ffffff' : 'rgba(150,170,200,0.85)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 15, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -18, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b2a3a';
    ctx.beginPath();
    ctx.arc(-3.5, -19, 2, 0, Math.PI * 2);
    ctx.arc(3.5, -19, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  if (creature.health < spec.health) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(sx - 18, sy - spec.radius - 14, 36, 5);
    ctx.fillStyle = '#e4572e';
    ctx.fillRect(sx - 18, sy - spec.radius - 14, 36 * Math.max(0, creature.health / spec.health), 5);
  }
}

function drawPlayer(ctx, state, camera, nowMs) {
  const player = state.player;
  const sx = player.x - camera.x;
  const sy = player.y - camera.y;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 13, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  const bob = Math.sin(player.walkPhase) * 1.6;
  ctx.translate(0, bob);
  ctx.fillStyle = nowMs < player.hurtFlashUntil ? '#ff8a7a' : '#c96f3b';
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f0c297';
  ctx.beginPath();
  ctx.arc(Math.cos(player.facingAngle) * 5, Math.sin(player.facingAngle) * 5 - 2, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f6b4f';
  ctx.beginPath();
  ctx.arc(Math.cos(player.facingAngle) * 5, Math.sin(player.facingAngle) * 5 - 5, 8, Math.PI, Math.PI * 2);
  ctx.fill();
  const swinging = nowMs < player.swingUntil;
  const swingAngle = player.facingAngle + (swinging ? -0.9 + (1 - (player.swingUntil - nowMs) / 160) * 1.8 : 0.5);
  const handX = Math.cos(swingAngle) * 20;
  const handY = Math.sin(swingAngle) * 20;
  ctx.strokeStyle = '#6b4a2a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(Math.cos(player.facingAngle) * 8, Math.sin(player.facingAngle) * 8);
  ctx.lineTo(handX, handY);
  ctx.stroke();
  ctx.fillStyle = '#cfd6da';
  ctx.beginPath();
  ctx.arc(handX, handY, 4.5, 0, Math.PI * 2);
  ctx.fill();
  if (state.torchLit) {
    ctx.fillStyle = '#ffc95e';
    ctx.beginPath();
    ctx.arc(handX, handY - 6, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawParticles(ctx, state, camera) {
  for (const particle of state.particles) {
    ctx.fillStyle = particle.color;
    ctx.globalAlpha = Math.max(0, particle.life);
    ctx.fillRect(particle.x - camera.x - 2, particle.y - camera.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, state, camera) {
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  for (const floater of state.floaters) {
    ctx.globalAlpha = Math.max(0, floater.life);
    ctx.fillStyle = '#1c1408';
    ctx.fillText(floater.text, floater.x - camera.x + 1, floater.y - camera.y + 1);
    ctx.fillStyle = floater.color;
    ctx.fillText(floater.text, floater.x - camera.x, floater.y - camera.y);
  }
  ctx.globalAlpha = 1;
}

export function drawNightAndWeather(ctx, state, camera, darkness) {
  if (darkness > 0) {
    const overlay = document.createElement('canvas');
    overlay.width = state.viewWidth;
    overlay.height = state.viewHeight;
    const octx = overlay.getContext('2d');
    octx.fillStyle = `rgba(8,10,26,${0.82 * darkness})`;
    octx.fillRect(0, 0, overlay.width, overlay.height);
    octx.globalCompositeOperation = 'destination-out';
    const cutLight = (x, y, radius) => {
      const gradient = octx.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, 'rgba(0,0,0,1)');
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      octx.fillStyle = gradient;
      octx.beginPath();
      octx.arc(x, y, radius, 0, Math.PI * 2);
      octx.fill();
    };
    cutLight(state.player.x - camera.x, state.player.y - camera.y, state.torchLit ? 210 : 95);
    for (const structure of state.world.structures) {
      if (structure.kind === 'campfire') cutLight(structure.x - camera.x, structure.y - camera.y, 240);
    }
    ctx.drawImage(overlay, 0, 0);
  }
  if (state.raining) {
    ctx.strokeStyle = 'rgba(170,200,230,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 90; i += 1) {
      const x = (i * 137 + Math.floor(performance.now() / 16) * 7) % state.viewWidth;
      const y = (i * 89 + Math.floor(performance.now() / 10) * 11) % state.viewHeight;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 13);
    }
    ctx.stroke();
  }
}
