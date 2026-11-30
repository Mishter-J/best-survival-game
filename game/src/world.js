// World generation: a vale of pines, boulders, berry thickets and reed
// ponds placed from a fixed seed, plus the structures the player builds.
import { makeSeededRandom, randomInt, randomRange } from './random.js';

export const WORLD_WIDTH = 2600;
export const WORLD_HEIGHT = 1800;

export const NODE_KINDS = {
  pine: { label: 'Pine tree', item: 'wood', yieldMin: 2, yieldMax: 4, hits: 3, radius: 26 },
  boulder: { label: 'Boulder', item: 'stone', yieldMin: 2, yieldMax: 3, hits: 4, radius: 24 },
  berry: { label: 'Berry thicket', item: 'berries', yieldMin: 2, yieldMax: 3, hits: 1, radius: 18 },
  reeds: { label: 'Reed bed', item: 'fiber', yieldMin: 2, yieldMax: 3, hits: 2, radius: 20 },
  flint: { label: 'Flint outcrop', item: 'flint', yieldMin: 1, yieldMax: 2, hits: 3, radius: 20 },
};

export function generateWorld(seed) {
  const random = makeSeededRandom(seed);
  const nodes = [];
  const scatter = (kind, count, margin) => {
    for (let i = 0; i < count; i += 1) {
      nodes.push({
        id: nodes.length,
        kind,
        x: randomRange(random, margin, WORLD_WIDTH - margin),
        y: randomRange(random, margin, WORLD_HEIGHT - margin),
        hitsLeft: NODE_KINDS[kind].hits,
        regrowAt: 0,
        sway: randomRange(random, 0, Math.PI * 2),
      });
    }
  };
  scatter('pine', 90, 80);
  scatter('boulder', 46, 80);
  scatter('berry', 34, 80);
  scatter('reeds', 26, 80);
  scatter('flint', 20, 80);
  const ponds = [];
  for (let i = 0; i < 7; i += 1) {
    ponds.push({
      x: randomRange(random, 160, WORLD_WIDTH - 160),
      y: randomRange(random, 160, WORLD_HEIGHT - 160),
      radius: randomRange(random, 46, 84),
    });
  }
  const grassTufts = [];
  for (let i = 0; i < 420; i += 1) {
    grassTufts.push({
      x: randomRange(random, 20, WORLD_WIDTH - 20),
      y: randomRange(random, 20, WORLD_HEIGHT - 20),
      tone: randomInt(random, 0, 2),
    });
  }
  return { nodes, ponds, grassTufts, structures: [] };
}

export function nearestGatherableNode(world, x, y, reach) {
  let best = null;
  let bestDistance = reach;
  for (const node of world.nodes) {
    if (node.hitsLeft <= 0) continue;
    const d = Math.hypot(node.x - x, node.y - y);
    if (d < bestDistance) {
      best = node;
      bestDistance = d;
    }
  }
  return best;
}

export function addStructure(world, kind, x, y) {
  const structure = { kind, x, y, health: kind === 'wall' ? 60 : 30, placedAt: performance.now() };
  world.structures.push(structure);
  return structure;
}

export function structureBlocksAt(world, x, y) {
  for (const structure of world.structures) {
    if (structure.kind === 'wall' && Math.abs(structure.x - x) < 26 && Math.abs(structure.y - y) < 26) {
      return structure;
    }
  }
  return null;
}

export function campfireLightRadius(structure) {
  return structure.kind === 'campfire' ? 230 : 0;
}
