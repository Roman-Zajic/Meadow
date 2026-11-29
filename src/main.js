import { CONFIG } from './config.js';
import { SKILLS } from './data/skills.js';
import { GameLoop } from './engine/GameLoop.js';
import { Input } from './engine/Input.js';
import { Camera } from './engine/Camera.js';
import { isCircleBoxColliding } from './engine/Collision.js';
import { updatePlayer } from './entities/Player.js';
import { createFishForPonds } from './entities/Fish.js';
import { createInitialState } from './world/WorldState.js';
import { generateGrassDetails, generateWorld } from './world/WorldGenerator.js';
import { getSolidBoxes } from './world/CollisionMap.js';
import { addItem, hasItem } from './systems/InventorySystem.js';
import { findClosestInteractable } from './systems/InteractionSystem.js';
import { startExtraction, cancelExtraction, updateExtraction, updateResourceRegen } from './systems/ExtractionSystem.js';
import { getTentDoorTile, isPlacementValid } from './systems/TentLayoutSystem.js';
import { saveGame, loadSavedGame, applySaveToState } from './systems/SaveSystem.js';
import { renderPlainScene } from './graphics/WorldRenderer.js';
import { renderTentScene } from './graphics/InteriorRenderer.js';
import { HudUI } from './ui/HudUI.js';
import { PromptUI } from './ui/PromptUI.js';
import { InventoryUI } from './ui/InventoryUI.js';
import { CraftingUI } from './ui/CraftingUI.js';
import { SkillsUI } from './ui/SkillsUI.js';
import { StartMenuUI } from './ui/StartMenuUI.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const modalOverlay = document.getElementById('modalOverlay');

const state = createInitialState();
const input = new Input();
const camera = new Camera();

let viewW = 0;
let viewH = 0;
let time = 0;
let hudTick = 0;
let isPointerMoving = false;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  viewW = window.innerWidth;
  viewH = window.innerHeight;
  canvas.width = Math.floor(viewW * dpr);
  canvas.height = Math.floor(viewH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

const promptUI = new PromptUI(triggerInteraction);
const skillsUI = new SkillsUI(state);

const inventoryUI = new InventoryUI(
  state,
  (chestSlotIdx) => startPlaceChestMode(chestSlotIdx),
  (chestObj) => pickUpEmptyChest(chestObj),
  (msg) => promptUI.showToast(msg)
);

const craftingUI = new CraftingUI(
  state,
  () => inventoryUI.render(),
  (msg) => promptUI.showToast(msg)
);

const hudUI = new HudUI(
  () => {
    if (!state.started) return;
    saveGame(state);
    const loc = state.location === 'tent' ? 'Tent' : `X: ${Math.floor(state.player.x)}, Y: ${Math.floor(state.player.y)}`;
    promptUI.showToast(`Saved (${loc})`);
  },
  () => toggleArrangeMode()
);

function closeAllModals() {
  modalOverlay.classList.remove('visible');
  inventoryUI.closeContainer();
  craftingUI.close();
  skillsUI.closeModal();
}

function isModalOpen() {
  return modalOverlay.classList.contains('visible');
}

modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay || e.target.dataset.close) closeAllModals();
});

// --- Tent Arrange, Chest Placement & Pick Up ---
function cancelArrangeMode() {
  state.arrange.active = false;
  state.arrange.mode = null;
  state.arrange.movingObj = null;
  state.arrange.chestSlotIdx = -1;
  inventoryUI.render();
}

function toggleArrangeMode() {
  if (!state.started || state.location !== 'tent' || isModalOpen()) return;
  if (state.arrange.active) {
    cancelArrangeMode();
  } else {
    state.player.target = null;
    state.arrange.active = true;
    state.arrange.mode = 'move';
    state.arrange.movingObj = null;
    promptUI.showToast('Tap/click any tent item to move it (Esc to cancel)');
  }
}

function startPlaceChestMode(slotIdx) {
  if (state.location !== 'tent' || isModalOpen()) return;
  if (state.arrange.active && state.arrange.mode === 'place_chest' && state.arrange.chestSlotIdx === slotIdx) {
    cancelArrangeMode();
    return;
  }
  state.player.target = null;
  state.arrange.active = true;
  state.arrange.mode = 'place_chest';
  state.arrange.movingObj = null;
  state.arrange.chestSlotIdx = slotIdx;
  state.arrange.hoverX = Math.floor(state.player.x);
  state.arrange.hoverY = Math.floor(state.player.y);
  state.arrange.valid = false;
  promptUI.showToast('Tap/click an empty tile to place Chest');
}

function pickUpEmptyChest(chestObj) {
  if (chestObj.type !== 'chest') return;
  if (!chestObj.container.every((s) => s === null)) {
    promptUI.showToast('Empty the chest before picking it up!');
    return;
  }
  if (!addItem(state.inventory, 'chest', 1, false)) {
    promptUI.showToast('Backpack is full!');
    return;
  }
  state.tentObjects = state.tentObjects.filter((o) => o.id !== chestObj.id);
  closeAllModals();
  inventoryUI.render();
  promptUI.showToast('Picked up Chest to Backpack');
}

function getPointerWorldPos(e) {
  const rect = canvas.getBoundingClientRect();
  return camera.screenToWorld(e.clientX - rect.left, e.clientY - rect.top, viewW, viewH);
}

function setMoveTargetFromEvent(e) {
  const pos = getPointerWorldPos(e);
  const maxW = state.location === 'tent' ? state.tentSize.w : CONFIG.GRID_SIZE;
  const maxH = state.location === 'tent' ? state.tentSize.h : CONFIG.GRID_SIZE;

  state.player.target = {
    x: Math.max(0.35, Math.min(maxW - 0.35, pos.x)),
    y: Math.max(0.38, Math.min(maxH - 0.32, pos.y))
  };
  state.player.stuckTime = 0;
  cancelExtraction(state);
}

// Point-and-click / Touch-and-drag movement
canvas.addEventListener('pointerdown', (e) => {
  if (!state.started || isModalOpen() || state.arrange.active) return;
  if (e.pointerType === 'mouse' && e.button !== 0) return;

  isPointerMoving = true;
  setMoveTargetFromEvent(e);
});

canvas.addEventListener('pointermove', (e) => {
  if (state.arrange.active && state.location === 'tent') {
    const pos = getPointerWorldPos(e);
    const gx = Math.floor(pos.x);
    const gy = Math.floor(pos.y);
    state.arrange.hoverX = gx;
    state.arrange.hoverY = gy;

    if (state.arrange.mode === 'move' && state.arrange.movingObj) {
      const obj = state.arrange.movingObj;
      state.arrange.valid = isPlacementValid(state, obj.w, obj.h, gx, gy, obj.id);
    } else if (state.arrange.mode === 'place_chest') {
      state.arrange.valid = isPlacementValid(state, 1, 1, gx, gy, null);
    }
    return;
  }

  if (isPointerMoving && state.started && !isModalOpen()) {
    setMoveTargetFromEvent(e);
  }
});

window.addEventListener('pointerup', () => { isPointerMoving = false; });
window.addEventListener('pointercancel', () => { isPointerMoving = false; });

canvas.addEventListener('contextmenu', (e) => {
  if (state.arrange.active) {
    e.preventDefault();
    cancelArrangeMode();
  }
});

canvas.addEventListener('click', (e) => {
  if (!state.arrange.active || state.location !== 'tent') return;
  const pos = getPointerWorldPos(e);
  const gx = Math.floor(pos.x);
  const gy = Math.floor(pos.y);
  state.arrange.hoverX = gx;
  state.arrange.hoverY = gy;

  if (state.arrange.mode === 'place_chest') {
    if (!isPlacementValid(state, 1, 1, gx, gy, null)) {
      promptUI.showToast('Place only on empty tiles (not door or under player)');
      return;
    }
    state.tentObjects.push({
      id: `chest_${Date.now()}`,
      type: 'chest',
      x: gx,
      y: gy,
      w: 1,
      h: 1,
      container: new Array(16).fill(null)
    });
    state.inventory[state.arrange.chestSlotIdx] = null;
    cancelArrangeMode();
    promptUI.showToast('Placed Chest!');
    return;
  }

  if (state.arrange.mode === 'move') {
    if (!state.arrange.movingObj) {
      const clicked = state.tentObjects.find(
        (o) => gx >= o.x && gx < o.x + o.w && gy >= o.y && gy < o.y + o.h
      );
      if (clicked) {
        state.arrange.movingObj = clicked;
        state.arrange.valid = isPlacementValid(state, clicked.w, clicked.h, gx, gy, clicked.id);
      }
    } else {
      const obj = state.arrange.movingObj;
      if (!isPlacementValid(state, obj.w, obj.h, gx, gy, obj.id)) {
        promptUI.showToast('Cannot place here (Doorway & player must stay clear)');
        return;
      }
      obj.x = gx;
      obj.y = gy;
      state.arrange.movingObj = null;
    }
  }
});

// --- Hourly World Regeneration ---
function checkHourlyRegen() {
  const now = Date.now();
  if (now < state.roundEndsAt) return;

  const missed = Math.floor((now - state.roundEndsAt) / CONFIG.ROUND_MS) + 1;
  state.roundEndsAt += missed * CONFIG.ROUND_MS;
  state.world = generateWorld(false);
  state.grassDetails = generateGrassDetails();
  state.fish = createFishForPonds(state.world.ponds);
  cancelExtraction(state);
  state.player.target = null;

  if (state.location === 'tent') {
    state.tentReturnX = state.world.tent.x + 1;
    state.tentReturnY = state.world.tent.y + 2.55;
  } else {
    const boxes = getSolidBoxes('plain', state.world);
    if (isCircleBoxColliding(state.player.x, state.player.y, 0.26, boxes)) {
      state.player.x = state.world.tent.x + 1;
      state.player.y = state.world.tent.y + 2.55;
    }
  }
  promptUI.showToast('New Hour — World Regenerated!');
}

// --- Interactions ---
function triggerInteraction() {
  if (!state.started || isModalOpen() || state.extraction.active || state.arrange.active) return;
  const target = state.highlightedTarget;
  if (!target) return;

  if (target.type === 'tent') {
    const door = getTentDoorTile(state.tentSize);
    state.fadeAlpha = 1;
    state.location = 'tent';
    state.player.x = door.x + 0.5;
    state.player.y = door.y + 0.5;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.target = null;
    camera.follow(state.tentSize.w * 0.5, state.tentSize.h * 0.5, 0, true);
    inventoryUI.render();
  } else if (target.type === 'exit') {
    cancelArrangeMode();
    state.fadeAlpha = 1;
    state.location = 'plain';
    state.player.x = state.world.tent.x + 1.0;
    state.player.y = state.world.tent.y + 2.55;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.target = null;
    camera.follow(state.player.x, state.player.y, 0, true);
    inventoryUI.render();
  } else if (target.type === 'bed') {
    promptUI.showToast('You rested on the bed.');
  } else if (target.type === 'container') {
    input.clear();
    state.player.target = null;
    inventoryUI.openContainer(target.ref);
  } else if (target.type === 'craft') {
    input.clear();
    state.player.target = null;
    craftingUI.open();
  } else if (target.type === 'stone') {
    if (!hasItem(state.inventory, 'pickaxe') && !hasItem(state.inventory, 'stone_pickaxe')) {
      promptUI.showToast('Need a Pickaxe in Backpack!');
      return;
    }
    state.player.target = null;
    startExtraction(state, target);
  } else if (target.type === 'tree') {
    if (!hasItem(state.inventory, 'hatchet') && !hasItem(state.inventory, 'stone_hatchet')) {
      promptUI.showToast('Need a Hatchet in Backpack!');
      return;
    }
    state.player.target = null;
    startExtraction(state, target);
  } else if (target.type === 'pond') {
    if (!hasItem(state.inventory, 'fishing_rod')) {
      promptUI.showToast('Need a Fishing Rod in Backpack!');
      return;
    }
    state.player.target = null;
    startExtraction(state, target);
  }
}

input.onPress('KeyE', triggerInteraction);
input.onPress('KeyB', toggleArrangeMode);
input.onPress('Escape', () => {
  if (state.arrange.active) cancelArrangeMode();
  else if (isModalOpen()) closeAllModals();
});

// --- Start / Continue ---
const saved = loadSavedGame();
new StartMenuUI(
  saved,
  () => {
    state.grassDetails = generateGrassDetails();
    state.world = generateWorld(true);
    state.fish = createFishForPonds(state.world.ponds);
    state.started = true;
    camera.follow(state.player.x, state.player.y, 0, true);
    hudUI.show();
    inventoryUI.showCorner();
    skillsUI.showCorner();
  },
  () => {
    applySaveToState(state, saved);
    state.grassDetails = generateGrassDetails();
    if (!state.world) state.world = generateWorld(false);
    state.fish = createFishForPonds(state.world.ponds);
    checkHourlyRegen();
    state.started = true;
    camera.follow(
      state.location === 'tent' ? state.tentSize.w * 0.5 : state.player.x,
      state.location === 'tent' ? state.tentSize.h * 0.5 : state.player.y,
      0, true
    );
    hudUI.show();
    inventoryUI.showCorner();
    skillsUI.showCorner();
    promptUI.showToast('Loaded Saved Location');
  }
);

// --- Loop ---
function update(dt) {
  time += dt;
  if (state.fadeAlpha > 0) state.fadeAlpha = Math.max(0, state.fadeAlpha - dt * 2.8);
  if (!state.started) return;

  checkHourlyRegen();
  updateResourceRegen(state.world, dt);

  hudTick += dt;
  if (hudTick >= 0.25) {
    hudTick = 0;
    hudUI.update(state);
  }

  if (isModalOpen()) {
    promptUI.updatePrompt(null, true);
    return;
  }

  const maxW = state.location === 'tent' ? state.tentSize.w : CONFIG.GRID_SIZE;
  const maxH = state.location === 'tent' ? state.tentSize.h : CONFIG.GRID_SIZE;
  const maxSpeed = state.location === 'tent' ? 4.2 : 6.0;
  const boxes = getSolidBoxes(state.location, state.world, state.tentObjects);

  const moved = updatePlayer(state.player, input, boxes, maxW, maxH, maxSpeed, dt);
  if (moved) cancelExtraction(state);

  updateExtraction(state, dt, ({ itemDef, skillId, xpGain, levelResult }) => {
    inventoryUI.render();
    skillsUI.renderCorner();

    if (!itemDef) {
      promptUI.showToast('Backpack is full!');
      return;
    }

    if (levelResult.unlockedItems.length > 0) {
      promptUI.showToast(`${SKILLS[skillId].name} Lv.${levelResult.newLevel}! Unlocked ${levelResult.unlockedItems.join(', ')}!`);
    } else if (levelResult.leveledUp) {
      promptUI.showToast(`${SKILLS[skillId].name} reached Level ${levelResult.newLevel}!`);
    } else {
      promptUI.showToast(`+1 ${itemDef.name} (+${xpGain} XP)`);
    }
  });

  const targetCamX = state.location === 'tent' ? state.tentSize.w * 0.5 : state.player.x + state.player.vx * 0.12;
  const targetCamY = state.location === 'tent' ? state.tentSize.h * 0.5 : state.player.y + state.player.vy * 0.12;
  camera.follow(targetCamX, targetCamY, dt);

  const closest = findClosestInteractable(state);
  promptUI.updatePrompt(closest, state.extraction.active || state.arrange.active);
}

function render() {
  if (state.location === 'tent') {
    renderTentScene(ctx, state, camera, viewW, viewH, time);
  } else {
    renderPlainScene(ctx, state, camera, viewW, viewH, time);
  }

  if (state.fadeAlpha > 0) {
    ctx.fillStyle = `rgba(10, 14, 11, ${state.fadeAlpha})`;
    ctx.fillRect(0, 0, viewW, viewH);
  }
}

resize();
window.addEventListener('resize', resize);
state.grassDetails = generateGrassDetails();
state.world = generateWorld(true);
state.fish = createFishForPonds(state.world.ponds);

new GameLoop(update, render).start();