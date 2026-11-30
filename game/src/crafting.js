// Crafting: gathered materials become tools, light, walls and food —
// each recipe answers a danger the vale throws at the player.
import { countItem, spendItems, addItem } from './inventory.js';

export const RECIPES = [
  { id: 'axe', label: 'Stone axe', costs: { wood: 2, stone: 2 }, note: 'Chops and fights better' },
  { id: 'spear', label: 'Flint spear', costs: { wood: 3, flint: 2, fiber: 1 }, note: 'Long reach vs hounds' },
  { id: 'torch', label: 'Torch', costs: { wood: 2, fiber: 1 }, note: 'Light that slows the gloom' },
  { id: 'campfire', label: 'Campfire kit', costs: { wood: 4, stone: 3 }, note: 'Warm light, heals nearby' },
  { id: 'wall', label: 'Wall kit', costs: { wood: 5 }, note: 'Blocks creatures' },
  { id: 'stew', label: 'Berry stew', costs: { berries: 3, meat: 1 }, note: 'Big meal, restores health' },
];

export function canCraft(inventory, recipe) {
  return Object.entries(recipe.costs).every(([item, amount]) => countItem(inventory, item) >= amount);
}

export function craftRecipe(inventory, recipe) {
  if (!spendItems(inventory, recipe.costs)) return false;
  addItem(inventory, recipe.id, 1);
  return true;
}

export function recipeCostText(recipe) {
  return Object.entries(recipe.costs)
    .map(([item, amount]) => `${amount} ${item}`)
    .join(' + ');
}
