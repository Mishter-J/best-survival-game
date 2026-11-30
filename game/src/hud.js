// HUD: health, hunger and stamina bars, the day clock, the hotbar,
// material counts, the craft panel and event banners — all in the
// vale's wood-and-parchment art style.
import { HOTBAR_ITEMS, ITEM_LABELS, countItem } from './inventory.js';
import { RECIPES, canCraft, recipeCostText } from './crafting.js';
import { clockLabel, phaseLabel } from './daynight.js';

const PANEL_FILL = 'rgba(28,20,12,0.86)';
const PANEL_EDGE = '#8a6a3e';
const PARCHMENT = '#f2e8cf';

function drawBar(ctx, x, y, width, fraction, fillColor, label) {
  ctx.fillStyle = PANEL_FILL;
  ctx.fillRect(x - 4, y - 4, width + 8, 24);
  ctx.strokeStyle = PANEL_EDGE;
  ctx.strokeRect(x - 4, y - 4, width + 8, 24);
  ctx.fillStyle = '#3a2c1c';
  ctx.fillRect(x, y, width, 10);
  ctx.fillStyle = fillColor;
  ctx.fillRect(x, y, width * Math.max(0, Math.min(1, fraction)), 10);
  ctx.fillStyle = PARCHMENT;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y + 22);
}

export function drawHud(ctx, state) {
  const player = state.player;
  drawBar(ctx, 16, 16, 210, player.health / 100, '#c94f3d', `Health ${Math.ceil(player.health)}`);
  drawBar(ctx, 16, 56, 210, player.hunger / 100, '#e0a13e', `Hunger ${Math.ceil(player.hunger)}`);
  drawBar(ctx, 16, 96, 210, player.stamina / 100, '#7fae4c', 'Stamina');
  ctx.fillStyle = PANEL_FILL;
  ctx.fillRect(state.viewWidth - 264, 12, 252, 58);
  ctx.strokeStyle = PANEL_EDGE;
  ctx.strokeRect(state.viewWidth - 264, 12, 252, 58);
  ctx.fillStyle = PARCHMENT;
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(clockLabel(state.clock), state.viewWidth - 22, 36);
  ctx.font = '13px Georgia, serif';
  ctx.fillText(phaseLabel(state.clock), state.viewWidth - 22, 56);
  drawMaterials(ctx, state);
  drawHotbar(ctx, state);
  if (state.craftOpen) drawCraftPanel(ctx, state);
  if (state.bannerUntil > performance.now()) {
    ctx.fillStyle = 'rgba(20,14,8,0.8)';
    ctx.fillRect(state.viewWidth / 2 - 260, 78, 520, 40);
    ctx.strokeStyle = PANEL_EDGE;
    ctx.strokeRect(state.viewWidth / 2 - 260, 78, 520, 40);
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.bannerText, state.viewWidth / 2, 104);
  }
  if (state.promptText) {
    ctx.fillStyle = 'rgba(20,14,8,0.78)';
    ctx.fillRect(state.viewWidth / 2 - 220, state.viewHeight - 150, 440, 32);
    ctx.fillStyle = PARCHMENT;
    ctx.font = '14px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.promptText, state.viewWidth / 2, state.viewHeight - 129);
  }
  if (player.dead) {
    ctx.fillStyle = 'rgba(10,6,6,0.78)';
    ctx.fillRect(0, 0, state.viewWidth, state.viewHeight);
    ctx.fillStyle = '#ffb45e';
    ctx.font = 'bold 42px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('The vale claims another', state.viewWidth / 2, state.viewHeight / 2 - 10);
    ctx.font = '18px Georgia, serif';
    ctx.fillStyle = PARCHMENT;
    ctx.fillText(`You survived to ${clockLabel(state.clock)} — press R to try again`, state.viewWidth / 2, state.viewHeight / 2 + 28);
  }
}

function drawMaterials(ctx, state) {
  const materials = ['wood', 'stone', 'berries', 'fiber', 'flint', 'meat'];
  ctx.fillStyle = PANEL_FILL;
  ctx.fillRect(12, state.viewHeight - 162, 196, 140);
  ctx.strokeStyle = PANEL_EDGE;
  ctx.strokeRect(12, state.viewHeight - 162, 196, 140);
  ctx.fillStyle = PARCHMENT;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Satchel', 22, state.viewHeight - 142);
  ctx.font = '13px Georgia, serif';
  materials.forEach((item, index) => {
    ctx.fillText(`${ITEM_LABELS[item]}: ${countItem(state.inventory, item)}`, 22, state.viewHeight - 120 + index * 17);
  });
}

function drawHotbar(ctx, state) {
  const slot = 62;
  const totalWidth = HOTBAR_ITEMS.length * slot;
  const startX = state.viewWidth / 2 - totalWidth / 2;
  const y = state.viewHeight - slot - 14;
  HOTBAR_ITEMS.forEach((item, index) => {
    const x = startX + index * slot;
    ctx.fillStyle = PANEL_FILL;
    ctx.fillRect(x + 3, y, slot - 6, slot - 6);
    ctx.strokeStyle = index === state.inventory.selected ? '#ffd98a' : PANEL_EDGE;
    ctx.lineWidth = index === state.inventory.selected ? 3 : 1.5;
    ctx.strokeRect(x + 3, y, slot - 6, slot - 6);
    ctx.lineWidth = 1;
    ctx.fillStyle = PARCHMENT;
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(ITEM_LABELS[item], x + slot / 2, y + 22);
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(`x${countItem(state.inventory, item)}`, x + slot / 2, y + 42);
    ctx.font = '10px Georgia, serif';
    ctx.fillText(String(index + 1), x + 12, y + 14);
  });
}

export function craftPanelLayout(state) {
  const width = 330;
  const height = 64 + RECIPES.length * 52;
  return { x: state.viewWidth - width - 12, y: 84, width, height, rowHeight: 52, header: 64 };
}

function drawCraftPanel(ctx, state) {
  const layout = craftPanelLayout(state);
  ctx.fillStyle = PANEL_FILL;
  ctx.fillRect(layout.x, layout.y, layout.width, layout.height);
  ctx.strokeStyle = PANEL_EDGE;
  ctx.strokeRect(layout.x, layout.y, layout.width, layout.height);
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Crafting (C to close, click to craft)', layout.x + 14, layout.y + 28);
  ctx.fillStyle = PARCHMENT;
  ctx.font = '12px Georgia, serif';
  ctx.fillText('Gather by day — craft what answers the night.', layout.x + 14, layout.y + 48);
  RECIPES.forEach((recipe, index) => {
    const rowY = layout.y + layout.header + index * layout.rowHeight;
    const affordable = canCraft(state.inventory, recipe);
    ctx.strokeStyle = affordable ? '#7fae4c' : '#5a4a30';
    ctx.strokeRect(layout.x + 10, rowY, layout.width - 20, layout.rowHeight - 8);
    ctx.fillStyle = affordable ? PARCHMENT : '#9a8a6a';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillText(recipe.label, layout.x + 18, rowY + 19);
    ctx.font = '12px Georgia, serif';
    ctx.fillText(`${recipeCostText(recipe)} — ${recipe.note}`, layout.x + 18, rowY + 36);
  });
}
