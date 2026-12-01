import { CONFIG } from './config.js';
import { ITEMS } from './data/items.js';
import { SKILLS } from './data/skills.js';
import { GameLoop } from './engine/GameLoop.js';
import { Input } from './engine/Input.js';
import { Camera } from './engine/Camera.js';
import { updatePlayer } from './entities/Player.js';
import { createFishForPonds } from './entities/Fish.js';
import { createInitialState, createDefaultTentObjects } from './world/WorldState.js';
import { generateGrassDetails, generateWorld } from './world/WorldGenerator.js';
import { getSolidBoxes } from './world/CollisionMap.js';
import {
  addItem,
  createDefaultEquipment,
  createDefaultInventory,
  canStartCraftRecipe,
  canStartCookRecipe,
  canStartSmithRecipe,
  craftRecipe,
  cookRecipe,
  smithRecipe
} from './systems/InventorySystem.js';
import { getBestToolTier, createInitialSkills } from './systems/SkillsSystem.js';
import {
  grantRoundMasteryPoints,
  applyStartingMasteryGear,
  hasUnspentMasteryPoints
} from './systems/MasterySystem.js';
import { findClosestInteractable } from './systems/InteractionSystem.js';
import { startExtraction, cancelExtraction, updateExtraction, updateResourceRegen } from './systems/ExtractionSystem.js';
import { getTentDoorTile, isPlacementValid } from './systems/TentLayoutSystem.js';
import { saveGame, applySaveToState } from './systems/SaveSystem.js';
import {
  registerCharacter,
  loginCharacter,
  syncPlayerToRepo,
  isRemoteRepoEnabled
} from './systems/AccountSystem.js';
import { renderPlainScene } from './graphics/WorldRenderer.js';
import { renderTentScene } from './graphics/InteriorRenderer.js';
import { HudUI } from './ui/HudUI.js';
import { PromptUI } from './ui/PromptUI.js';
import { InventoryUI } from './ui/InventoryUI.js';
import { CraftingUI } from './ui/CraftingUI.js';
import { StoveUI } from './ui/StoveUI.js';
import { AnvilUI } from './ui/AnvilUI.js';
import { SkillsUI } from './ui/SkillsUI.js';
import { RankingUI } from './ui/RankingUI.js';
import { ChatUI } from './ui/ChatUI.js';
import { MasteryUI } from './ui/MasteryUI.js';
import { StartMenuUI } from './ui/StartMenuUI.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const modalOverlay = document.getElementById('modalOverlay');
const optionsCornerEl = document.getElementById('optionsCorner');
const sideTabBtns = Array.from(document.querySelectorAll('#sideTabs .side-tab'));

const state = createInitialState();
const input = new Input();
const camera = new Camera();

let viewW = 0;
let viewH = 0;
let time = 0;
let hudTick = 0;
let isPointerMoving = false;
let pendingInteract = null;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  viewW = window.innerWidth;
  viewH = window.innerHeight;
  canvas.width = Math.floor(viewW * dpr);
  canvas.height = Math.floor(viewH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function getCameraZoom() {
  const isCompact = viewW <= 680 || viewH <= 500;
  if (!isCompact) return 1;
  if (state.location === 'tent') return 0.82;
  return Math.max(0.45, Math.min(0.65, Math.min(viewW, viewH) / 720));
}

const promptUI = new PromptUI(triggerInteraction);
const skillsUI = new SkillsUI(state);
const rankingUI = new RankingUI(state);
const chatUI = new ChatUI(
  state,
  () => {
    hudUI.setDockCollapsed(false);
    selectSidePanel('chat');
  },
  (msg) => promptUI.showToast(msg)
);

const inventoryUI = new InventoryUI(
  state,
  (slotIdx, itemId) => startPlaceTentItemMode(slotIdx, itemId),
  (obj) => pickUpTentObject(obj),
  (msg) => promptUI.showToast(msg)
);

const craftingUI = new CraftingUI(
  state,
  (recipe) => startCraftTask('craft', recipe),
  () => cancelCraftTask(),
  () => {
    inventoryUI.render();
    skillsUI.renderCorner();
  },
  (msg) => promptUI.showToast(msg)
);

const stoveUI = new StoveUI(
  state,
  (recipe) => startCraftTask('cook', recipe),
  () => cancelCraftTask(),
  () => {
    inventoryUI.render();
    skillsUI.renderCorner();
  },
  (stoveObj) => pickUpTentObject(stoveObj),
  (msg) => promptUI.showToast(msg)
);

const anvilUI = new AnvilUI(
  state,
  (recipe) => startCraftTask('smith', recipe),
  () => cancelCraftTask(),
  () => {
    inventoryUI.render();
    skillsUI.renderCorner();
  },
  (anvilObj) => pickUpTentObject(anvilObj),
  (msg) => promptUI.showToast(msg)
);

const masteryUI = new MasteryUI(
  state,
  () => performEndRound(),
  () => {
    inventoryUI.render();
    skillsUI.renderCorner();
    const payload = saveGame(state);
    syncPlayerToRepo(state, payload).then(() => {
      if (rankingUI.isVisible()) rankingUI.refresh();
    });
  },
  (msg) => promptUI.showToast(msg)
);

function selectSidePanel(panelId) {
  hudUI.setSidePanelCollapsed(false);
  for (const btn of sideTabBtns) {
    btn.classList.toggle('active', btn.dataset.panel === panelId);
  }
  skillsUI.setVisible(panelId === 'skills');
  inventoryUI.setEquipVisible(panelId === 'equipment');
  rankingUI.setVisible(panelId === 'ranking');
  chatUI.setVisible(panelId === 'chat');
  optionsCornerEl.classList.toggle('visible', panelId === 'options');
}

for (const btn of sideTabBtns) {
  btn.addEventListener('click', () => selectSidePanel(btn.dataset.panel));
}

const hudUI = new HudUI(
  async () => {
    if (!state.started) return;
    const payload = saveGame(state);
    const synced = await syncPlayerToRepo(state, payload);
    if (rankingUI.isVisible()) rankingUI.refresh();
    promptUI.showToast(
      synced.ok && isRemoteRepoEnabled() ? 'Saved & Synced!' : 'Saved'
    );
  },
  () => {
    if (!state.started || isModalOpen()) return;
    input.clear();
    state.player.target = null;
    masteryUI.openEndRoundConfirm();
  },
  () => toggleArrangeMode(),
  (collapsed) => chatUI.onDockToggled(collapsed)
);

function closeAllModals() {
  modalOverlay.classList.remove('visible', 'chest-open');
  inventoryUI.closeContainer();
  craftingUI.close();
  stoveUI.close();
  anvilUI.close();
  skillsUI.closeModal();
  masteryUI.close();
}

function isModalOpen() {
  return modalOverlay.classList.contains('visible');
}

modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay || e.target.dataset.close) closeAllModals();
});

// --- Timed Crafting, Cooking & Smithing ---
function isSingleCraftRecipe(recipe) {
  const def = ITEMS[recipe?.output];
  return Boolean(
    def?.toolSkill ||
    (def?.equipSlot && def.equipSlot !== 'bag') ||
    recipe?.output === 'chest' ||
    recipe?.output === 'stove' ||
    recipe?.output === 'anvil'
  );
}

function cancelCraftTask() {
  if (state.craftTask?.active) {
    state.craftTask.active = false;
    state.craftTask.progress = 0;
    state.craftTask.recipe = null;
    state.craftTask.label = '';
    if (craftingUI.isOpen()) craftingUI.render();
    if (stoveUI.isOpen()) stoveUI.render();
    if (anvilUI.isOpen()) anvilUI.render();
  }
}

function startCraftTask(mode, recipe) {
  if (state.craftTask?.active) return;
  const check = mode === 'cook'
    ? canStartCookRecipe(state, recipe)
    : mode === 'smith'
      ? canStartSmithRecipe(state, recipe)
      : canStartCraftRecipe(state, recipe);

  if (!check.ok) {
    if (check.reason === 'full') promptUI.showToast('Backpack is full!');
    return;
  }

  const itemDef = ITEMS[recipe.output];
  const duration = mode === 'cook'
    ? CONFIG.COOKING_SECONDS
    : mode === 'smith'
      ? CONFIG.SMITHING_SECONDS
      : CONFIG.CRAFTING_SECONDS;

  state.craftTask = {
    active: true,
    mode,
    recipe,
    label: itemDef?.name || recipe.output,
    progress: 0,
    duration
  };

  if (craftingUI.isOpen()) craftingUI.render();
  if (stoveUI.isOpen()) stoveUI.render();
  if (anvilUI.isOpen()) anvilUI.render();
}

function updateCraftTask(dt) {
  const task = state.craftTask;
  if (!task?.active || !task.recipe) return;

  task.progress += dt / task.duration;
  if (craftingUI.isOpen()) craftingUI.updateProgress(task);
  if (stoveUI.isOpen()) stoveUI.updateProgress(task);
  if (anvilUI.isOpen()) anvilUI.updateProgress(task);

  if (task.progress < 1) return;

  const mode = task.mode;
  const recipe = task.recipe;
  const res = mode === 'cook'
    ? cookRecipe(state, recipe)
    : mode === 'smith'
      ? smithRecipe(state, recipe)
      : craftRecipe(state, recipe);

  const itemDef = ITEMS[recipe.output];
  const verb = mode === 'cook' ? 'Cooked' : mode === 'smith' ? 'Smithed' : 'Crafted';

  if (res.ok) {
    const levelUps = (res.xpGrants || []).filter((g) => g.levelResult?.leveledUp);
    if (levelUps.length > 0) {
      const payload = saveGame(state);
      syncPlayerToRepo(state, payload).then(() => {
        if (rankingUI.isVisible()) rankingUI.refresh();
      });
      const lvlMsg = levelUps
        .map((g) => `${SKILLS[g.skillId].name} Lv.${g.levelResult.newLevel}`)
        .join(', ');
      promptUI.showToast(`${verb} ${itemDef.name}! Reached ${lvlMsg}!`);
    } else if (res.xpGrants?.length === 1) {
      const g = res.xpGrants[0];
      const countPrefix = res.count > 1 ? `+${res.count} ` : '';
      promptUI.showToast(`${verb} ${countPrefix}${itemDef.name}! (+${g.xp} ${SKILLS[g.skillId].name} XP)`);
    } else if (res.xpGrants?.length > 1) {
      promptUI.showToast(`${verb} ${itemDef.name}! (+${res.xpGrants[0].xp} All Skills XP)`);
    } else {
      promptUI.showToast(`${verb} ${itemDef.name}!`);
    }

    const nextCheck = !isSingleCraftRecipe(recipe) && (
      mode === 'cook'
        ? canStartCookRecipe(state, recipe)
        : mode === 'smith'
          ? canStartSmithRecipe(state, recipe)
          : canStartCraftRecipe(state, recipe)
    );

    if (nextCheck && nextCheck.ok) {
      task.progress = 0;
    } else {
      task.active = false;
      task.progress = 0;
      task.recipe = null;
      task.label = '';
    }
  } else {
    if (res.reason === 'full') promptUI.showToast('Backpack is full!');
    task.active = false;
    task.progress = 0;
    task.recipe = null;
    task.label = '';
  }

  inventoryUI.render();
  skillsUI.renderCorner();
  if (craftingUI.isOpen()) craftingUI.render();
  if (stoveUI.isOpen()) stoveUI.render();
  if (anvilUI.isOpen()) anvilUI.render();
}

// --- Prestige / End Round ---
function performEndRound() {
  cancelArrangeMode();
  cancelExtraction(state);
  cancelCraftTask();
  pendingInteract = null;
  state.player.target = null;

  grantRoundMasteryPoints(state);

  state.location = 'plain';
  state.roundEndsAt = Date.now() + CONFIG.ROUND_MS;
  state.tentLevel = 1;
  state.craftingTableLevel = 1;
  state.stoveLevel = 1;
  state.anvilLevel = 1;
  state.tentSize = { w: 4, h: 4 };
  state.tentObjects = createDefaultTentObjects();
  state.skills = createInitialSkills();
  state.equipment = createDefaultEquipment();
  state.inventory = createDefaultInventory();
  applyStartingMasteryGear(state);

  state.player.x = 20.5;
  state.player.y = 20.5;
  state.player.vx = 0;
  state.player.vy = 0;
  state.tentReturnX = 20.5;
  state.tentReturnY = 20.5;

  state.world = generateWorld(true);
  state.grassDetails = generateGrassDetails();
  state.fish = createFishForPonds(state.world.ponds);
  camera.follow(state.player.x, state.player.y, 0, true);

  hudUI.update(state);
  inventoryUI.render();
  skillsUI.renderCorner();

  const payload = saveGame(state);
  syncPlayerToRepo(state, payload).then(() => {
    if (rankingUI.isVisible()) rankingUI.refresh();
  });

  if (hasUnspentMasteryPoints(state)) {
    masteryUI.open();
  } else {
    closeAllModals();
  }
  promptUI.showToast('New Round Started!');
}

// --- Tent Arrange, Placement & Pick Up ---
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
    pendingInteract = null;
    state.arrange.active = true;
    state.arrange.mode = 'move';
    state.arrange.movingObj = null;
    promptUI.showToast('Tap/click any tent item to move it (Esc to cancel)');
  }
}

function startPlaceTentItemMode(slotIdx, itemId) {
  if (state.location !== 'tent' || isModalOpen()) return;
  const targetMode = itemId === 'stove' ? 'place_stove' : itemId === 'anvil' ? 'place_anvil' : 'place_chest';
  const itemName = ITEMS[itemId]?.name || 'Item';

  if (state.arrange.active && state.arrange.mode === targetMode && state.arrange.chestSlotIdx === slotIdx) {
    cancelArrangeMode();
    return;
  }
  state.player.target = null;
  pendingInteract = null;
  state.arrange.active = true;
  state.arrange.mode = targetMode;
  state.arrange.movingObj = null;
  state.arrange.chestSlotIdx = slotIdx;
  state.arrange.hoverX = Math.floor(state.player.x);
  state.arrange.hoverY = Math.floor(state.player.y);
  state.arrange.valid = false;
  promptUI.showToast(`Tap/click an empty tile to place ${itemName}`);
}

function pickUpTentObject(obj) {
  if (!obj) return;
  if (obj.type === 'chest') {
    if (!obj.container.every((s) => s === null)) {
      promptUI.showToast('Empty the chest before taking it!');
      return;
    }
    if (!addItem(state.inventory, 'chest', 1, false)) {
      promptUI.showToast('Backpack is full!');
      return;
    }
    state.tentObjects = state.tentObjects.filter((o) => o.id !== obj.id);
    closeAllModals();
    inventoryUI.render();
    promptUI.showToast('Took Chest to Inventory');
  } else if (obj.type === 'stove' || obj.type === 'anvil') {
    const label = ITEMS[obj.type]?.name || obj.type;
    if (!addItem(state.inventory, obj.type, 1, false)) {
      promptUI.showToast('Backpack is full!');
      return;
    }
    state.tentObjects = state.tentObjects.filter((o) => o.id !== obj.id);
    closeAllModals();
    inventoryUI.render();
    promptUI.showToast(`Took ${label} to Inventory`);
  }
}

function getPointerWorldPos(e) {
  const rect = canvas.getBoundingClientRect();
  const zoom = getCameraZoom();
  return camera.screenToWorld(
    (e.clientX - rect.left) / zoom,
    (e.clientY - rect.top) / zoom,
    viewW / zoom,
    viewH / zoom
  );
}

function findClickedTarget(sx, sy, sceneW, sceneH) {
  if (state.location === 'tent') {
    const hits = [];

    for (const obj of state.tentObjects) {
      const tl = camera.worldToScreen(obj.x, obj.y, 0, sceneW, sceneH);
      const br = camera.worldToScreen(obj.x + obj.w, obj.y + obj.h, 0, sceneW, sceneH);
      if (sx >= tl.x && sx <= br.x && sy >= tl.y - 16 && sy <= br.y + 4) {
        const cx = obj.x + obj.w * 0.5;
        const cy = obj.y + obj.h * 0.5;
        if (obj.type === 'bed') {
          hits.push({ type: 'bed', ref: obj, label: 'Rest on Bed (E)', x: cx, y: cy, range: 1.35, sortY: obj.y + obj.h });
        } else if (obj.type === 'chest') {
          hits.push({ type: 'container', ref: obj, label: 'Open Chest (E)', x: cx, y: cy, range: 1.25, sortY: obj.y + obj.h });
        } else if (obj.type === 'craft') {
          hits.push({ type: 'craft', ref: obj, label: 'Crafting Table (E)', x: cx, y: cy, range: 1.25, sortY: obj.y + obj.h });
        } else if (obj.type === 'stove') {
          hits.push({ type: 'stove', ref: obj, label: 'Use Stove (E)', x: cx, y: cy, range: 1.25, sortY: obj.y + obj.h });
        } else if (obj.type === 'anvil') {
          hits.push({ type: 'anvil', ref: obj, label: 'Use Anvil (E)', x: cx, y: cy, range: 1.25, sortY: obj.y + obj.h });
        }
      }
    }

    const door = getTentDoorTile(state.tentSize);
    const doorTL = camera.worldToScreen(door.x, door.y, 0, sceneW, sceneH);
    if (
      sx >= doorTL.x &&
      sx <= doorTL.x + CONFIG.TILE_W &&
      sy >= doorTL.y &&
      sy <= doorTL.y + CONFIG.TILE_H + 8
    ) {
      hits.push({
        type: 'exit',
        ref: door,
        label: 'Exit Tent (E)',
        x: door.x + 0.5,
        y: door.y + 0.65,
        range: 0.95,
        sortY: door.y + 1
      });
    }

    if (hits.length === 0) return null;
    hits.sort((a, b) => b.sortY - a.sortY);
    return hits[0];
  }

  if (state.location !== 'plain' || !state.world) return null;

  const hits = [];

  for (const patch of state.world.stones) {
    for (const rock of patch.rocks) {
      if (rock.remaining <= 0) continue;
      const base = camera.worldToScreen(rock.x, rock.y, 0, sceneW, sceneH);
      const sc = rock.scale || 1;
      if (Math.abs(sx - base.x) <= 22 * sc && sy >= base.y - 24 * sc && sy <= base.y + 10 * sc) {
        hits.push({
          type: 'stone',
          ref: rock,
          label: `Mine Stone (E) [${rock.remaining}]`,
          x: rock.x,
          y: rock.y,
          range: 1.25,
          sortY: rock.y
        });
      }
    }
  }

  for (const forest of state.world.forests) {
    for (const tree of forest.trees) {
      if (tree.remaining <= 0) continue;
      const base = camera.worldToScreen(tree.x, tree.y, 0, sceneW, sceneH);
      const sc = tree.scale || 1;
      if (Math.abs(sx - base.x) <= 22 * sc && sy >= base.y - 54 * sc && sy <= base.y + 8 * sc) {
        hits.push({
          type: 'tree',
          ref: tree,
          label: `Chop Tree (E) [${tree.remaining}]`,
          x: tree.x,
          y: tree.y,
          range: 1.2,
          sortY: tree.y
        });
      }
    }
  }

  for (const pond of state.world.ponds) {
    for (const spot of pond.spots) {
      if (spot.remaining <= 0) continue;
      const pos = camera.worldToScreen(spot.x, spot.y, 0, sceneW, sceneH);
      if (Math.hypot(sx - pos.x, (sy - pos.y) * 1.4) <= 24) {
        hits.push({
          type: 'pond',
          ref: spot,
          label: `Fish (E) [${spot.remaining}]`,
          x: spot.x,
          y: spot.y,
          range: 1.35,
          sortY: spot.y
        });
      }
    }
  }

  const t = state.world.tent;
  const tl = camera.worldToScreen(t.x, t.y, 0, sceneW, sceneH);
  const br = camera.worldToScreen(t.x + 2, t.y + 2, 0, sceneW, sceneH);
  if (sx >= tl.x && sx <= br.x && sy >= tl.y - 26 && sy <= br.y) {
    hits.push({
      type: 'tent',
      ref: t,
      label: 'Enter Tent (E)',
      x: t.x + 1.0,
      y: t.y + 2.15,
      range: 1.15,
      sortY: t.y + 1.9
    });
  }

  if (hits.length === 0) return null;
  hits.sort((a, b) => b.sortY - a.sortY);
  return hits[0];
}

function isPendingValid(pending) {
  if (!pending) return false;
  if (['exit', 'bed', 'container', 'craft', 'stove', 'anvil'].includes(pending.type)) {
    return state.location === 'tent';
  }
  if (pending.type === 'tent') return state.location === 'plain';
  return state.location === 'plain' && pending.ref && pending.ref.remaining > 0;
}

function setMoveTargetFromEvent(e) {
  const pos = getPointerWorldPos(e);
  const maxW = state.location === 'tent' ? state.tentSize.w : CONFIG.GRID_SIZE;
  const maxH = state.location === 'tent' ? state.tentSize.h : CONFIG.GRID_SIZE;

  pendingInteract = null;
  state.player.target = {
    x: Math.max(0.35, Math.min(maxW - 0.35, pos.x)),
    y: Math.max(0.38, Math.min(maxH - 0.32, pos.y))
  };
  state.player.stuckTime = 0;
  cancelExtraction(state);
  cancelCraftTask();
}

// Point-and-click / Touch-and-drag movement & click-to-interact
canvas.addEventListener('pointerdown', (e) => {
  if (!state.started || isModalOpen() || state.arrange.active) return;
  if (e.pointerType === 'mouse' && e.button !== 0) return;

  const rect = canvas.getBoundingClientRect();
  const zoom = getCameraZoom();
  const sx = (e.clientX - rect.left) / zoom;
  const sy = (e.clientY - rect.top) / zoom;
  const clickedTarget = findClickedTarget(sx, sy, viewW / zoom, viewH / zoom);

  if (clickedTarget) {
    isPointerMoving = false;
    if (state.extraction.active && state.extraction.targetRef === clickedTarget.ref) {
      return;
    }

    const dist = Math.hypot(state.player.x - clickedTarget.x, state.player.y - clickedTarget.y);
    if (dist <= clickedTarget.range) {
      state.player.target = null;
      pendingInteract = null;
      cancelExtraction(state);
      cancelCraftTask();
      state.highlightedTarget = clickedTarget;
      triggerInteraction();
    } else {
      cancelExtraction(state);
      cancelCraftTask();
      pendingInteract = clickedTarget;
      state.player.target = { x: clickedTarget.x, y: clickedTarget.y };
      state.player.stuckTime = 0;
    }
    return;
  }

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
    } else if (
      state.arrange.mode === 'place_chest' ||
      state.arrange.mode === 'place_stove' ||
      state.arrange.mode === 'place_anvil'
    ) {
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

  if (
    state.arrange.mode === 'place_chest' ||
    state.arrange.mode === 'place_stove' ||
    state.arrange.mode === 'place_anvil'
  ) {
    if (!isPlacementValid(state, 1, 1, gx, gy, null)) {
      promptUI.showToast('Place only on empty tiles (not door or under player)');
      return;
    }
    const objType = state.arrange.mode === 'place_stove'
      ? 'stove'
      : state.arrange.mode === 'place_anvil'
        ? 'anvil'
        : 'chest';
    const obj = {
      id: `${objType}_${Date.now()}`,
      type: objType,
      x: gx,
      y: gy,
      w: 1,
      h: 1
    };
    if (objType === 'chest') obj.container = new Array(16).fill(null);

    state.tentObjects.push(obj);
    state.inventory[state.arrange.chestSlotIdx] = null;
    cancelArrangeMode();
    promptUI.showToast(`Placed ${ITEMS[objType].name}!`);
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
    cancelCraftTask();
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
    input.clear();
    state.player.target = null;
    masteryUI.open();
  } else if (target.type === 'container') {
    input.clear();
    state.player.target = null;
    inventoryUI.openContainer(target.ref);
  } else if (target.type === 'craft') {
    input.clear();
    state.player.target = null;
    craftingUI.open();
  } else if (target.type === 'stove') {
    input.clear();
    state.player.target = null;
    stoveUI.open(target.ref);
  } else if (target.type === 'anvil') {
    input.clear();
    state.player.target = null;
    anvilUI.open(target.ref);
  } else if (target.type === 'stone') {
    if (getBestToolTier(state, 'mining') < 1) {
      promptUI.showToast('Equip a Pickaxe to mine!');
      return;
    }
    state.player.target = null;
    startExtraction(state, target);
  } else if (target.type === 'tree') {
    if (getBestToolTier(state, 'woodcutting') < 1) {
      promptUI.showToast('Equip a Hatchet to chop!');
      return;
    }
    state.player.target = null;
    startExtraction(state, target);
  } else if (target.type === 'pond') {
    if (getBestToolTier(state, 'fishing') < 1) {
      promptUI.showToast('Equip a Fishing Rod to fish!');
      return;
    }
    state.player.target = null;
    startExtraction(state, target);
  }
}

input.onPress('KeyE', () => {
  if (!state.started) return;
  if (inventoryUI.isContainerOpen()) {
    inventoryUI.depositResources();
    return;
  }
  triggerInteraction();
});
input.onPress('KeyB', toggleArrangeMode);
input.onPress('Escape', () => {
  if (state.arrange.active) cancelArrangeMode();
  else if (isModalOpen()) closeAllModals();
});

function enterWorldAfterAuth() {
  state.grassDetails = generateGrassDetails();
  if (!state.world) state.world = generateWorld(true);
  state.fish = createFishForPonds(state.world.ponds);
  state.started = true;
  camera.follow(
    state.location === 'tent' ? state.tentSize.w * 0.5 : state.player.x,
    state.location === 'tent' ? state.tentSize.h * 0.5 : state.player.y,
    0, true
  );
  hudUI.show();
  hudUI.update(state);
  inventoryUI.setVisible(true);
  selectSidePanel('skills');
  chatUI.start();
}

// --- Character Login / Create ---
new StartMenuUI(
  async (name, password) => {
    const res = await loginCharacter(name, password);
    if (!res.ok) return res;

    state.account = {
      key: res.account.key,
      name: res.account.name,
      passHash: res.account.passHash
    };

    if (res.account.saveData) {
      applySaveToState(state, res.account.saveData);
    } else if (res.account.skills) {
      state.skills = res.account.skills;
    }

    enterWorldAfterAuth();
    promptUI.showToast(`Welcome back, ${state.account.name}!`);
    return { ok: true };
  },
  async (name, password) => {
    const res = await registerCharacter(name, password);
    if (!res.ok) return res;

    state.account = {
      key: res.account.key,
      name: res.account.name,
      passHash: res.account.passHash
    };

    enterWorldAfterAuth();
    const payload = saveGame(state);
    await syncPlayerToRepo(state, payload);
    promptUI.showToast(`Created ${state.account.name}!`);
    return { ok: true };
  }
);

// --- Loop ---
function update(dt) {
  time += dt;
  if (state.fadeAlpha > 0) state.fadeAlpha = Math.max(0, state.fadeAlpha - dt * 2.8);
  if (!state.started) return;

  updateResourceRegen(state.world, dt);
  updateCraftTask(dt);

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
  if (moved) {
    cancelExtraction(state);
    cancelCraftTask();
  }

  if (pendingInteract) {
    if (!isPendingValid(pendingInteract)) {
      pendingInteract = null;
    } else {
      const dist = Math.hypot(state.player.x - pendingInteract.x, state.player.y - pendingInteract.y);
      if (dist <= pendingInteract.range) {
        const target = pendingInteract;
        pendingInteract = null;
        state.player.target = null;
        state.highlightedTarget = target;
        triggerInteraction();
      } else if (!state.player.target) {
        pendingInteract = null;
      }
    }
  }

  updateExtraction(state, dt, ({ itemDef, count, skillId, xpGain, levelResult }) => {
    inventoryUI.render();
    skillsUI.renderCorner();

    if (!itemDef) {
      promptUI.showToast('Backpack is full!');
      return;
    }

    if (levelResult.leveledUp) {
      const payload = saveGame(state);
      syncPlayerToRepo(state, payload).then(() => {
        if (rankingUI.isVisible()) rankingUI.refresh();
      });
    }

    if (levelResult.unlockedItems.length > 0) {
      promptUI.showToast(`${SKILLS[skillId].name} Lv.${levelResult.newLevel}! Unlocked ${levelResult.unlockedItems.join(', ')}!`);
    } else if (levelResult.leveledUp) {
      promptUI.showToast(`${SKILLS[skillId].name} reached Level ${levelResult.newLevel}!`);
    } else {
      promptUI.showToast(`+${count || 1} ${itemDef.name} (+${xpGain} XP)`);
    }
  });

  const targetCamX = state.location === 'tent' ? state.tentSize.w * 0.5 : state.player.x + state.player.vx * 0.12;
  const targetCamY = state.location === 'tent' ? state.tentSize.h * 0.5 : state.player.y + state.player.vy * 0.12;
  camera.follow(targetCamX, targetCamY, dt);

  const closest = findClosestInteractable(state);
  promptUI.updatePrompt(closest, state.extraction.active || state.craftTask.active || state.arrange.active);
}

function render() {
  const zoom = getCameraZoom();
  const sceneW = viewW / zoom;
  const sceneH = viewH / zoom;

  ctx.save();
  ctx.scale(zoom, zoom);
  if (state.location === 'tent') {
    renderTentScene(ctx, state, camera, sceneW, sceneH, time);
  } else {
    renderPlainScene(ctx, state, camera, sceneW, sceneH, time);
  }
  ctx.restore();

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