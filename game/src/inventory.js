// Inventory: a six-slot hotbar plus loose counts for gathered materials.
export const ITEM_LABELS = {
  wood: 'Wood',
  stone: 'Stone',
  berries: 'Berries',
  fiber: 'Fiber',
  flint: 'Flint',
  meat: 'Hare meat',
  axe: 'Stone axe',
  spear: 'Flint spear',
  torch: 'Torch',
  campfire: 'Campfire kit',
  wall: 'Wall kit',
  stew: 'Berry stew',
};

export const HOTBAR_ITEMS = ['axe', 'spear', 'torch', 'campfire', 'wall', 'stew'];

export function createInventory() {
  return { counts: {}, selected: 0 };
}

export function addItem(inventory, item, amount) {
  inventory.counts[item] = (inventory.counts[item] || 0) + amount;
  return inventory.counts[item];
}

export function countItem(inventory, item) {
  return inventory.counts[item] || 0;
}

export function spendItems(inventory, costs) {
  for (const [item, amount] of Object.entries(costs)) {
    if (countItem(inventory, item) < amount) return false;
  }
  for (const [item, amount] of Object.entries(costs)) {
    inventory.counts[item] -= amount;
  }
  return true;
}

export function selectedHotbarItem(inventory) {
  return HOTBAR_ITEMS[inventory.selected];
}

export function selectHotbarSlot(inventory, index) {
  inventory.selected = Math.max(0, Math.min(HOTBAR_ITEMS.length - 1, index));
}

export function heldToolDamage(inventory) {
  const held = selectedHotbarItem(inventory);
  if (held === 'spear' && countItem(inventory, 'spear') > 0) return 16;
  if (held === 'axe' && countItem(inventory, 'axe') > 0) return 10;
  if (held === 'torch' && countItem(inventory, 'torch') > 0) return 7;
  return 5;
}

export function heldTorchLit(inventory) {
  return selectedHotbarItem(inventory) === 'torch' && countItem(inventory, 'torch') > 0;
}
