// Emberfall Vale main loop: input, gathering, crafting, building,
// combat and the night hunt, wired to the render and HUD modules.
import { generateWorld, nearestGatherableNode, addStructure, structureBlocksAt, NODE_KINDS, WORLD_WIDTH, WORLD_HEIGHT } from './world.js';
import { createPlayer, updatePlayerNeeds, eatFood, hurtPlayer } from './player.js';
import { createInventory, addItem, countItem, selectedHotbarItem, selectHotbarSlot, heldToolDamage, heldTorchLit } from './inventory.js';
import { RECIPES, craftRecipe } from './crafting.js';
import { createDayNight, advanceDayNight, darknessAmount, isNight } from './daynight.js';
import { spawnDayHares, spawnNightHunter, creatureSpeedInLight, damageCreature, CREATURE_KINDS } from './creatures.js';
import { drawWorld, drawNightAndWeather } from './render.js';
import { drawHud, craftPanelLayout } from './hud.js';
import { ensureAudio, playSwingSound, playHitSound, playPickupSound, playCraftSound, playEatSound, playGrowlSound } from './audio.js';
import { clampValue, makeSeededRandom } from './random.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const WORLD_SEED = 20261130;

const state = {
  viewWidth: canvas.width,
  viewHeight: canvas.height,
  world: generateWorld(WORLD_SEED),
  player: createPlayer(WORLD_WIDTH / 2, WORLD_HEIGHT / 2),
  inventory: createInventory(),
  clock: createDayNight(0.3),
  creatures: spawnDayHares(WORLD_WIDTH, WORLD_HEIGHT, 10),
  particles: [],
  floaters: [],
  highlightNode: null,
  promptText: '',
  craftOpen: false,
  bannerText: '',
  bannerUntil: 0,
  raining: false,
  torchLit: false,
  started: false,
  nightSpawnTimer: 0,
  nightsSurvived: 0,
};

const keysDown = new Set();
const mouse = { x: state.viewWidth / 2, y: state.viewHeight / 2, down: false };
let lastFrameMs = performance.now();

function showBanner(text, seconds) {
  state.bannerText = text;
  state.bannerUntil = performance.now() + seconds * 1000;
}

function addFloater(x, y, text, color) {
  state.floaters.push({ x, y, text, color, life: 1 });
}

function burstParticles(x, y, color, count) {
  const random = makeSeededRandom(Math.floor(x * 7 + y * 13 + performance.now()) % 100000);
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      x,
      y,
      vx: (random() - 0.5) * 160,
      vy: (random() - 0.5) * 160 - 30,
      color,
      life: 1,
    });
  }
}

function cameraForPlayer() {
  return {
    x: clampValue(state.player.x - state.viewWidth / 2, 0, WORLD_WIDTH - state.viewWidth),
    y: clampValue(state.player.y - state.viewHeight / 2, 0, WORLD_HEIGHT - state.viewHeight),
  };
}

function lightAmountAt(x, y) {
  let light = 0;
  if (state.torchLit) {
    const d = Math.hypot(state.player.x - x, state.player.y - y);
    light = Math.max(light, clampValue(1 - d / 220, 0, 1));
  }
  for (const structure of state.world.structures) {
    if (structure.kind !== 'campfire') continue;
    const d = Math.hypot(structure.x - x, structure.y - y);
    light = Math.max(light, clampValue(1 - d / 250, 0, 1));
  }
  return light;
}

function nearCampfire() {
  return state.world.structures.some(
    (s) => s.kind === 'campfire' && Math.hypot(s.x - state.player.x, s.y - state.player.y) < 150,
  );
}

function gatherFromNode(node) {
  const spec = NODE_KINDS[node.kind];
  const random = makeSeededRandom(node.id * 97 + state.clock.dayCount * 13 + node.hitsLeft);
  node.hitsLeft -= 1;
  playHitSound();
  burstParticles(node.x, node.y, '#c9a86a', 6);
  if (node.hitsLeft <= 0) {
    const amount = spec.yieldMin + Math.floor(random() * (spec.yieldMax - spec.yieldMin + 1));
    addItem(state.inventory, spec.item, amount);
    addFloater(node.x, node.y - 26, `+${amount} ${spec.item}`, '#ffd98a');
    playPickupSound();
    node.regrowAt = performance.now() + 45000;
  } else {
    addFloater(node.x, node.y - 26, `${spec.label} ${node.hitsLeft} hits left`, '#f2e8cf');
  }
}

function swingTool(nowMs) {
  const player = state.player;
  if (nowMs < player.swingCooldown || player.dead) return;
  player.swingCooldown = nowMs + 340;
  player.swingUntil = nowMs + 160;
  playSwingSound();
  const reach = selectedHotbarItem(state.inventory) === 'spear' ? 86 : 64;
  const hitX = player.x + Math.cos(player.facingAngle) * reach * 0.6;
  const hitY = player.y + Math.sin(player.facingAngle) * reach * 0.6;
  let struck = false;
  for (const creature of state.creatures) {
    if (Math.hypot(creature.x - hitX, creature.y - hitY) < reach * 0.55 + CREATURE_KINDS[creature.kind].radius) {
      const died = damageCreature(creature, heldToolDamage(state.inventory), nowMs);
      burstParticles(creature.x, creature.y, '#e4572e', 7);
      playHitSound();
      struck = true;
      if (died) {
        creature.health = -999;
        if (creature.kind === 'hare') {
          addItem(state.inventory, 'meat', 1);
          addFloater(creature.x, creature.y - 24, '+1 meat', '#ffd98a');
        } else {
          addFloater(creature.x, creature.y - 24, `${CREATURE_KINDS[creature.kind].label} felled`, '#ffb45e');
        }
        playPickupSound();
      }
    }
  }
  if (!struck && state.highlightNode) gatherFromNode(state.highlightNode);
  state.creatures = state.creatures.filter((c) => c.health > -100);
}

function tryBuild() {
  const held = selectedHotbarItem(state.inventory);
  if (held !== 'campfire' && held !== 'wall') {
    showBanner('Select a campfire or wall kit (slots 4-5), then press B', 2.5);
    return;
  }
  if (countItem(state.inventory, held) <= 0) {
    showBanner(`Craft a ${held} kit first (C)`, 2.5);
    return;
  }
  const x = state.player.x + Math.cos(state.player.facingAngle) * 56;
  const y = state.player.y + Math.sin(state.player.facingAngle) * 56;
  state.inventory.counts[held] -= 1;
  addStructure(state.world, held, clampValue(x, 30, WORLD_WIDTH - 30), clampValue(y, 30, WORLD_HEIGHT - 30));
  playCraftSound();
  burstParticles(x, y, '#ffb45e', 10);
  showBanner(held === 'campfire' ? 'Campfire lit — the gloom keeps its distance' : 'Wall raised', 2.5);
}

function tryEat() {
  if (countItem(state.inventory, 'stew') > 0 && selectedHotbarItem(state.inventory) === 'stew') {
    state.inventory.counts.stew -= 1;
    eatFood(state.player, 55, 18);
    addFloater(state.player.x, state.player.y - 30, 'Berry stew +55 hunger', '#ffb45e');
    playEatSound();
    return;
  }
  if (countItem(state.inventory, 'berries') > 0) {
    state.inventory.counts.berries -= 1;
    eatFood(state.player, 14, 2);
    addFloater(state.player.x, state.player.y - 30, 'Berries +14 hunger', '#ffb45e');
    playEatSound();
    return;
  }
  if (countItem(state.inventory, 'meat') > 0) {
    state.inventory.counts.meat -= 1;
    eatFood(state.player, 30, 6);
    addFloater(state.player.x, state.player.y - 30, 'Hare meat +30 hunger', '#ffb45e');
    playEatSound();
    return;
  }
  showBanner('Nothing to eat — gather berries or hunt a hare', 2.5);
}

function updateCreatures(dtSeconds, nowMs) {
  const player = state.player;
  for (const creature of state.creatures) {
    const spec = CREATURE_KINDS[creature.kind];
    const toPlayer = Math.hypot(player.x - creature.x, player.y - creature.y);
    let moveX = 0;
    let moveY = 0;
    if (spec.hostile && !player.dead) {
      const speed = creatureSpeedInLight(creature, lightAmountAt(creature.x, creature.y));
      moveX = ((player.x - creature.x) / Math.max(1, toPlayer)) * speed;
      moveY = ((player.y - creature.y) / Math.max(1, toPlayer)) * speed;
      if (toPlayer < spec.radius + player.radius + 6 && nowMs > creature.attackCooldown) {
        creature.attackCooldown = nowMs + 900;
        hurtPlayer(player, spec.damage, nowMs);
        playGrowlSound();
        burstParticles(player.x, player.y, '#ff8a7a', 6);
      }
    } else {
      creature.wanderTimer -= dtSeconds;
      if (creature.wanderTimer <= 0) {
        creature.wanderTimer = 1.5 + Math.random() * 2;
        creature.wanderAngle = Math.random() * Math.PI * 2;
      }
      const flee = creature.kind === 'hare' && toPlayer < 120 ? 1.7 : 0.45;
      const fleeAngle = creature.kind === 'hare' && toPlayer < 120
        ? Math.atan2(creature.y - player.y, creature.x - player.x)
        : creature.wanderAngle;
      moveX = Math.cos(fleeAngle) * spec.speed * flee;
      moveY = Math.sin(fleeAngle) * spec.speed * flee;
    }
    const nextX = clampValue(creature.x + moveX * dtSeconds, 20, WORLD_WIDTH - 20);
    const nextY = clampValue(creature.y + moveY * dtSeconds, 20, WORLD_HEIGHT - 20);
    if (!structureBlocksAt(state.world, nextX, nextY)) {
      creature.x = nextX;
      creature.y = nextY;
    } else if (spec.hostile) {
      const wall = structureBlocksAt(state.world, nextX, nextY);
      if (wall && nowMs > creature.attackCooldown) {
        creature.attackCooldown = nowMs + 900;
        wall.health -= spec.damage;
        burstParticles(wall.x, wall.y, '#c9a86a', 5);
        if (wall.health <= 0) state.world.structures = state.world.structures.filter((s) => s !== wall);
      }
    }
  }
}

function update(dtSeconds, nowMs) {
  const player = state.player;
  const wasNight = isNight(state.clock);
  advanceDayNight(state.clock, dtSeconds);
  if (!wasNight && isNight(state.clock)) {
    showBanner('Night falls — gloomhounds are coming', 4);
    playGrowlSound();
  }
  if (wasNight && !isNight(state.clock)) {
    state.nightsSurvived += 1;
    showBanner(`Dawn of day ${state.clock.dayCount} — you survived the night`, 4);
  }
  state.raining = Math.floor(state.clock.fraction * 10 + state.clock.dayCount) % 4 === 3;
  state.torchLit = heldTorchLit(state.inventory) && isNight(state.clock);
  if (isNight(state.clock)) {
    state.nightSpawnTimer -= dtSeconds;
    const hunters = state.creatures.filter((c) => CREATURE_KINDS[c.kind].hostile).length;
    if (state.nightSpawnTimer <= 0 && hunters < 3 + state.clock.dayCount) {
      state.nightSpawnTimer = 9;
      state.creatures.push(spawnNightHunter(player.x, player.y, WORLD_WIDTH, WORLD_HEIGHT, state.clock.dayCount));
    }
  }
  const camera = cameraForPlayer();
  player.facingAngle = Math.atan2(mouse.y + camera.y - player.y, mouse.x + camera.x - player.x);
  if (!player.dead) {
    let moveX = 0;
    let moveY = 0;
    if (keysDown.has('a') || keysDown.has('arrowleft')) moveX -= 1;
    if (keysDown.has('d') || keysDown.has('arrowright')) moveX += 1;
    if (keysDown.has('w') || keysDown.has('arrowup')) moveY -= 1;
    if (keysDown.has('s') || keysDown.has('arrowdown')) moveY += 1;
    const sprinting = (keysDown.has('shift')) && player.stamina > 1;
    const speed = sprinting ? 235 : 165;
    if (moveX !== 0 || moveY !== 0) {
      const length = Math.hypot(moveX, moveY);
      player.x = clampValue(player.x + (moveX / length) * speed * dtSeconds, 24, WORLD_WIDTH - 24);
      player.y = clampValue(player.y + (moveY / length) * speed * dtSeconds, 24, WORLD_HEIGHT - 24);
      player.walkPhase += dtSeconds * 11;
    }
    updatePlayerNeeds(player, dtSeconds, sprinting, nearCampfire());
    if (mouse.down) swingTool(nowMs);
  }
  state.highlightNode = nearestGatherableNode(state.world, player.x, player.y, 78);
  state.promptText = state.highlightNode
    ? `E / click — gather ${NODE_KINDS[state.highlightNode.kind].label.toLowerCase()}`
    : '';
  for (const node of state.world.nodes) {
    if (node.hitsLeft <= 0 && node.regrowAt > 0 && nowMs > node.regrowAt) {
      node.hitsLeft = NODE_KINDS[node.kind].hits;
      node.regrowAt = 0;
    }
  }
  updateCreatures(dtSeconds, nowMs);
  for (const particle of state.particles) {
    particle.x += particle.vx * dtSeconds;
    particle.y += particle.vy * dtSeconds;
    particle.life -= dtSeconds * 1.6;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const floater of state.floaters) {
    floater.y -= dtSeconds * 26;
    floater.life -= dtSeconds * 0.8;
  }
  state.floaters = state.floaters.filter((f) => f.life > 0);
}

function frame(nowMs) {
  const dtSeconds = Math.min(0.05, (nowMs - lastFrameMs) / 1000);
  lastFrameMs = nowMs;
  if (state.started) update(dtSeconds, nowMs);
  const camera = cameraForPlayer();
  drawWorld(ctx, state, camera, nowMs);
  drawNightAndWeather(ctx, state, camera, darknessAmount(state.clock));
  drawHud(ctx, state);
  requestAnimationFrame(frame);
}

function canvasPosition(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}

canvas.addEventListener('mousemove', (event) => {
  const pos = canvasPosition(event);
  mouse.x = pos.x;
  mouse.y = pos.y;
});

canvas.addEventListener('mousedown', (event) => {
  ensureAudio();
  const pos = canvasPosition(event);
  if (state.craftOpen) {
    const layout = craftPanelLayout(state);
    RECIPES.forEach((recipe, index) => {
      const rowY = layout.y + layout.header + index * layout.rowHeight;
      if (pos.x > layout.x + 10 && pos.x < layout.x + layout.width - 10 && pos.y > rowY && pos.y < rowY + layout.rowHeight - 8) {
        if (craftRecipe(state.inventory, recipe)) {
          playCraftSound();
          showBanner(`Crafted ${recipe.label}`, 2);
        } else {
          showBanner(`Not enough materials for ${recipe.label}`, 2);
        }
      }
    });
    return;
  }
  mouse.down = true;
  swingTool(performance.now());
});

window.addEventListener('mouseup', () => {
  mouse.down = false;
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  keysDown.add(key);
  if (key === 'shift') keysDown.add('shift');
  ensureAudio();
  if (!state.started) return;
  if (key === ' ') {
    event.preventDefault();
    swingTool(performance.now());
  } else if (key === 'e' && state.highlightNode) {
    gatherFromNode(state.highlightNode);
  } else if (key === 'c') {
    state.craftOpen = !state.craftOpen;
  } else if (key === 'b') {
    tryBuild();
  } else if (key === 'q') {
    tryEat();
  } else if (key >= '1' && key <= '6') {
    selectHotbarSlot(state.inventory, Number(key) - 1);
  } else if (key === 'r' && state.player.dead) {
    window.location.hash = '';
    window.location.reload();
  }
});

window.addEventListener('keyup', (event) => {
  keysDown.delete(event.key.toLowerCase());
});

function startGame() {
  state.started = true;
  document.getElementById('start-overlay').style.display = 'none';
  ensureAudio();
  showBanner('Gather wood and stone before dusk', 4);
}

document.getElementById('start-button').addEventListener('click', startGame);

// Screenshot staging: hash presets drive the real game systems into a
// representative moment (gathered stock, built structures, live threats).
function stageScene(name) {
  startGame();
  const player = state.player;
  const grantStock = () => {
    addItem(state.inventory, 'wood', 12);
    addItem(state.inventory, 'stone', 8);
    addItem(state.inventory, 'berries', 6);
    addItem(state.inventory, 'fiber', 4);
    addItem(state.inventory, 'flint', 3);
    addItem(state.inventory, 'meat', 2);
  };
  if (name === 'cover') {
    state.clock.fraction = 0.55;
    grantStock();
    craftRecipe(state.inventory, RECIPES[0]);
    craftRecipe(state.inventory, RECIPES[2]);
    craftRecipe(state.inventory, RECIPES[3]);
    craftRecipe(state.inventory, RECIPES[4]);
    addStructure(state.world, 'campfire', player.x + 70, player.y + 30);
    addStructure(state.world, 'wall', player.x - 90, player.y - 40);
    addStructure(state.world, 'wall', player.x - 90, player.y + 16);
    player.health = 82;
    player.hunger = 64;
    selectHotbarSlot(state.inventory, 2);
    state.creatures.push(spawnNightHunter(player.x, player.y, WORLD_WIDTH, WORLD_HEIGHT, 1));
    const hunter = state.creatures[state.creatures.length - 1];
    hunter.x = player.x + 300;
    hunter.y = player.y - 60;
    state.creatures[0].x = player.x - 220;
    state.creatures[0].y = player.y + 120;
    showBanner('Dusk — build and light a fire', 30);
  } else if (name === 'day') {
    state.clock.fraction = 0.34;
    addItem(state.inventory, 'wood', 5);
    addItem(state.inventory, 'stone', 3);
    addItem(state.inventory, 'berries', 4);
    player.health = 96;
    player.hunger = 78;
    const node = nearestGatherableNode(state.world, player.x, player.y, 4000);
    if (node) {
      player.x = node.x + 60;
      player.y = node.y + 40;
    }
    state.creatures[1].x = player.x + 240;
    state.creatures[1].y = player.y - 90;
    showBanner('Gather by day — pines, boulders, berries', 30);
  } else if (name === 'craft') {
    state.clock.fraction = 0.42;
    grantStock();
    state.craftOpen = true;
    player.health = 88;
    player.hunger = 57;
    addStructure(state.world, 'campfire', player.x - 120, player.y + 60);
    showBanner('Craft what answers the night', 30);
  } else if (name === 'night') {
    state.clock.fraction = 0.74;
    grantStock();
    craftRecipe(state.inventory, RECIPES[1]);
    craftRecipe(state.inventory, RECIPES[2]);
    craftRecipe(state.inventory, RECIPES[3]);
    addStructure(state.world, 'campfire', player.x + 40, player.y + 50);
    addStructure(state.world, 'wall', player.x + 150, player.y - 30);
    player.health = 71;
    player.hunger = 43;
    selectHotbarSlot(state.inventory, 2);
    for (let i = 0; i < 3; i += 1) {
      const hunter = spawnNightHunter(player.x, player.y, WORLD_WIDTH, WORLD_HEIGHT, 2);
      hunter.x = player.x + 190 + i * 90;
      hunter.y = player.y - 130 + i * 110;
      state.creatures.push(hunter);
    }
    showBanner('Night — the gloom hunts', 30);
  }
}

const stageMatch = window.location.hash.match(/stage=([a-z]+)/);
if (stageMatch) stageScene(stageMatch[1]);

requestAnimationFrame(frame);
