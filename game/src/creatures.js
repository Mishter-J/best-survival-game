// Creatures: bramble hares by day; gloomhounds and mist stalkers at
// night. Light slows the night hunters, walls block them outright.
import { makeSeededRandom, randomRange } from './random.js';

export const CREATURE_KINDS = {
  hare: { label: 'Bramble hare', health: 12, speed: 95, damage: 0, radius: 14, hostile: false },
  gloomhound: { label: 'Gloomhound', health: 30, speed: 118, damage: 7, radius: 17, hostile: true },
  miststalker: { label: 'Mist stalker', health: 55, speed: 92, damage: 12, radius: 21, hostile: true },
};

export function spawnCreature(kind, x, y, random) {
  return {
    kind,
    x,
    y,
    health: CREATURE_KINDS[kind].health,
    wanderAngle: randomRange(random, 0, Math.PI * 2),
    wanderTimer: 0,
    attackCooldown: 0,
    flashUntil: 0,
    hopPhase: randomRange(random, 0, Math.PI * 2),
  };
}

export function spawnDayHares(worldWidth, worldHeight, count) {
  const random = makeSeededRandom(20261130);
  const hares = [];
  for (let i = 0; i < count; i += 1) {
    hares.push(spawnCreature('hare', randomRange(random, 120, worldWidth - 120), randomRange(random, 120, worldHeight - 120), random));
  }
  return hares;
}

export function spawnNightHunter(playerX, playerY, worldWidth, worldHeight, nightNumber) {
  const random = makeSeededRandom(77000 + nightNumber * 131 + Math.floor(playerX));
  const angle = randomRange(random, 0, Math.PI * 2);
  const distance = 520;
  const x = Math.max(30, Math.min(worldWidth - 30, playerX + Math.cos(angle) * distance));
  const y = Math.max(30, Math.min(worldHeight - 30, playerY + Math.sin(angle) * distance));
  const kind = nightNumber >= 2 && random() < 0.35 ? 'miststalker' : 'gloomhound';
  return spawnCreature(kind, x, y, random);
}

export function creatureSpeedInLight(creature, lightAmount) {
  const base = CREATURE_KINDS[creature.kind].speed;
  if (!CREATURE_KINDS[creature.kind].hostile) return base;
  return base * (1 - 0.55 * lightAmount);
}

export function damageCreature(creature, amount, nowMs) {
  creature.health -= amount;
  creature.flashUntil = nowMs + 140;
  return creature.health <= 0;
}
