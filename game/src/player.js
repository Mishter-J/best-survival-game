// Player state: health, hunger and stamina trade against each other —
// sprinting and fighting burn food, starving drains health.
export function createPlayer(x, y) {
  return {
    x,
    y,
    radius: 16,
    health: 100,
    hunger: 100,
    stamina: 100,
    facingAngle: 0,
    swingUntil: 0,
    swingCooldown: 0,
    hurtFlashUntil: 0,
    walkPhase: 0,
    dead: false,
  };
}

export function updatePlayerNeeds(player, dtSeconds, isSprinting, nearCampfire) {
  player.hunger = Math.max(0, player.hunger - dtSeconds * (isSprinting ? 0.55 : 0.32));
  if (isSprinting && player.stamina > 0) {
    player.stamina = Math.max(0, player.stamina - dtSeconds * 22);
  } else {
    player.stamina = Math.min(100, player.stamina + dtSeconds * 14);
  }
  if (player.hunger <= 0) {
    player.health = Math.max(0, player.health - dtSeconds * 1.6);
  } else if (nearCampfire && player.hunger > 40) {
    player.health = Math.min(100, player.health + dtSeconds * 2.2);
  }
  if (player.health <= 0) player.dead = true;
}

export function eatFood(player, hungerGain, healthGain) {
  player.hunger = Math.min(100, player.hunger + hungerGain);
  player.health = Math.min(100, player.health + healthGain);
}

export function hurtPlayer(player, amount, nowMs) {
  player.health = Math.max(0, player.health - amount);
  player.hurtFlashUntil = nowMs + 200;
  if (player.health <= 0) player.dead = true;
}
