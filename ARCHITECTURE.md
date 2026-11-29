# Meadow 40x40 — Architecture Guide

## Overview
2.5D angled top-down browser game (fixed camera, no rotation) built with vanilla ES Modules and HTML5 Canvas.

## Folder Responsibilities
- `src/config.js`: Grid dimensions (`40x40`), tile projection (`TILE_W`, `TILE_H`), round length (`1h`), storage key.
- `src/data/`: Pure data definitions (`items.js`, `recipes.js`). Add new items or crafting recipes here.
- `src/engine/`: Core loop (`GameLoop`), keyboard (`Input`), projection (`Camera`), geometry (`Collision`).
- `src/world/`:
  - `WorldState.js`: Single mutable state tree shared across systems/renderers.
  - `WorldGenerator.js`: Procedural placement of 1 tent (2x2), 2 stones (2x2), 2 forests (4x4), 2 ponds (3x3).
  - `CollisionMap.js`: Returns solid AABB boxes for `'plain'` or `'tent'`.
- `src/entities/`: `Player.js` (WASD/Arrows physics & bounds), `Fish.js` (pond animation).
- `src/systems/`:
  - `InventorySystem.js`: 4x4 grid operations (stacking, swapping, crafting checks).
  - `InteractionSystem.js`: Finds closest interactable object within range (`state.highlightedTarget`).
  - `ExtractionSystem.js`: Progress bar timer for mining stone / chopping trees.
  - `SaveSystem.js`: Serializes player coordinates, world layout, round timer, inventory, and chest to `localStorage`.
- `src/graphics/`: Pure Canvas rendering (`WorldRenderer`, `InteriorRenderer`, `PlayerRenderer`). No gameplay logic.
- `src/ui/`: DOM controllers for HUD, bottom-right 4x4 Inventory, Chest modal, Crafting modal, Prompts, Start Menu.

## Shared State Shape (`WorldState.js`)
```js
{
  started: false,
  location: 'plain',         // 'plain' | 'tent'
  roundEndsAt: timestamp,
  tentReturnX: number,
  tentReturnY: number,
  player: { x, y, vx, vy, facingX, facingY, walkCycle, leanX },
  world: { tent, stones, ponds, forests },
  grassDetails: [],
  fish: [],
  inventory: Array(16),      // Each slot: null | { id, count }
  chest: Array(16),
  highlightedTarget: null,   // { type, ref, label, x, y }
  extraction: { active, targetType, targetRef, progress, duration, x, y },
  fadeAlpha: 0
}