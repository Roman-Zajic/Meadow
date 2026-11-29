import { ITEMS, isStackableInInventory, isStackableInContainer, renderItemSvg } from '../data/items.js';
import { addItem } from '../systems/InventorySystem.js';

const TOOL_IDS = new Set(['pickaxe', 'hatchet', 'fishing_rod', 'stone_pickaxe', 'stone_hatchet']);

function isDepositableResource(itemId) {
  const def = ITEMS[itemId];
  if (!def || TOOL_IDS.has(itemId) || itemId === 'chest') return false;
  return Boolean(def.category) || Boolean(def.stackBox);
}

export class InventoryUI {
  constructor(state, onStartPlaceChest, onPickUpChest, onNotify) {
    this.state = state;
    this.onStartPlaceChest = onStartPlaceChest;
    this.onPickUpChest = onPickUpChest;
    this.onNotify = onNotify;

    this.cornerEl = document.getElementById('inventoryCorner');
    this.playerGridEl = document.getElementById('playerInvGrid');
    this.chestGridEl = document.getElementById('chestInvGrid');
    this.containerTitleEl = document.getElementById('containerTitle');
    this.selectedLabelEl = document.getElementById('selectedItemLabel');
    this.depositBtn = document.getElementById('depositBtn');
    this.pickUpBtn = document.getElementById('pickUpCrateBtn');
    this.modalOverlay = document.getElementById('modalOverlay');
    this.chestModal = document.getElementById('chestModal');

    this.activeContainerObj = null;
    this.selected = null;

    this.depositBtn.addEventListener('click', () => this.depositResources());
    this.pickUpBtn.addEventListener('click', () => {
      if (this.activeContainerObj) {
        this.onPickUpChest(this.activeContainerObj);
      }
    });
  }

  isVisible() {
    return this.cornerEl.classList.contains('visible');
  }

  setVisible(visible) {
    this.cornerEl.classList.toggle('visible', visible);
    if (visible) this.render();
  }

  toggleCorner() {
    this.setVisible(!this.isVisible());
    return this.isVisible();
  }

  showCorner() {
    this.setVisible(true);
  }

  openContainer(obj) {
    this.activeContainerObj = obj;
    this.selected = null;
    this.containerTitleEl.textContent = 'Chest (4×4)';
    this.chestModal.style.display = 'block';
    this.modalOverlay.classList.add('visible');
    this.render();
  }

  closeContainer() {
    this.chestModal.style.display = 'none';
    this.activeContainerObj = null;
    this.selected = null;
    this.render();
  }

  isContainerOpen() {
    return this.chestModal.style.display === 'block' && this.modalOverlay.classList.contains('visible');
  }

  depositResources() {
    if (!this.activeContainerObj) return;
    const box = this.activeContainerObj.container;
    let moved = 0;
    let skippedFull = 0;

    for (let i = 0; i < this.state.inventory.length; i++) {
      const slot = this.state.inventory[i];
      if (slot && isDepositableResource(slot.id)) {
        if (addItem(box, slot.id, slot.count, true)) {
          this.state.inventory[i] = null;
          moved += slot.count;
        } else {
          skippedFull++;
        }
      }
    }

    this.render();
    if (moved > 0 && skippedFull > 0) {
      this.onNotify(`Stored ${moved} materials (Chest is full!)`);
    } else if (moved > 0) {
      this.onNotify(`Stored ${moved} materials`);
    } else if (skippedFull > 0) {
      this.onNotify('Chest is full! Craft & place another Chest');
    } else {
      this.onNotify('No materials to deposit');
    }
  }

  render() {
    this.renderGrid(this.playerGridEl, this.state.inventory, 'inv');
    if (this.isContainerOpen() && this.activeContainerObj) {
      this.renderGrid(this.chestGridEl, this.activeContainerObj.container, 'box');
      const isEmpty = this.activeContainerObj.container.every((s) => s === null);
      this.pickUpBtn.style.display = isEmpty ? 'block' : 'none';
    } else {
      this.pickUpBtn.style.display = 'none';
    }

    if (this.selected) {
      const arr = this.selected.container === 'inv' ? this.state.inventory : this.activeContainerObj?.container;
      const slot = arr?.[this.selected.index];
      this.selectedLabelEl.textContent = slot ? ITEMS[slot.id].name : '';
    } else if (this.state.arrange.active && this.state.arrange.mode === 'place_chest') {
      this.selectedLabelEl.textContent = 'Placing Chest...';
    } else {
      this.selectedLabelEl.textContent = '';
    }
  }

  renderGrid(el, grid, containerName) {
    el.innerHTML = '';
    grid.forEach((slotData, idx) => {
      const div = document.createElement('div');
      div.className = 'slot';
      if (
        (this.selected && this.selected.container === containerName && this.selected.index === idx) ||
        (containerName === 'inv' && this.state.arrange.active && this.state.arrange.chestSlotIdx === idx)
      ) {
        div.classList.add('selected');
      }
      if (slotData && ITEMS[slotData.id]) {
        div.title = ITEMS[slotData.id].name;
        div.innerHTML = renderItemSvg(slotData.id) +
          (slotData.count > 1 ? `<span class="slot-count">${slotData.count}</span>` : '');
        div.addEventListener('mouseenter', () => {
          if (!this.selected && !this.state.arrange.active) {
            this.selectedLabelEl.textContent = ITEMS[slotData.id].name;
          }
        });
        div.addEventListener('mouseleave', () => {
          if (!this.selected && !this.state.arrange.active) {
            this.selectedLabelEl.textContent = '';
          }
        });
      }
      div.addEventListener('click', () => this.handleSlotClick(containerName, idx));
      el.appendChild(div);
    });
  }

  handleSlotClick(dstContainer, dstIdx) {
    const getArr = (name) => (name === 'inv' ? this.state.inventory : this.activeContainerObj?.container);
    const dstArr = getArr(dstContainer);
    if (!dstArr) return;

    if (
      !this.selected &&
      dstContainer === 'inv' &&
      !this.isContainerOpen() &&
      this.state.location === 'tent' &&
      dstArr[dstIdx]?.id === 'chest'
    ) {
      this.onStartPlaceChest(dstIdx);
      this.render();
      return;
    }

    if (!this.selected) {
      if (dstArr[dstIdx]) this.selected = { container: dstContainer, index: dstIdx };
      this.render();
      return;
    }

    const srcContainer = this.selected.container;
    const srcIdx = this.selected.index;
    const srcArr = getArr(srcContainer);
    if (!srcArr || (srcContainer === dstContainer && srcIdx === dstIdx)) {
      this.selected = null;
      this.render();
      return;
    }

    const srcSlot = srcArr[srcIdx];
    const dstSlot = dstArr[dstIdx];
    if (!srcSlot) {
      this.selected = null;
      this.render();
      return;
    }

    if (dstContainer === 'inv' && srcContainer === 'box') {
      if (!isStackableInInventory(srcSlot.id) && srcSlot.count > 1) {
        if (!dstSlot) {
          dstArr[dstIdx] = { id: srcSlot.id, count: 1 };
          srcSlot.count -= 1;
        } else {
          this.onNotify(`${ITEMS[srcSlot.id].name} cannot stack in Backpack`);
        }
        this.selected = null;
        this.render();
        return;
      }
    }

    if (dstSlot && dstSlot.id === srcSlot.id) {
      const canStackDst = dstContainer === 'inv'
        ? isStackableInInventory(dstSlot.id)
        : isStackableInContainer(dstSlot.id);

      if (canStackDst) {
        dstSlot.count += srcSlot.count;
        srcArr[srcIdx] = null;
        this.selected = null;
        this.render();
        return;
      }
    }

    dstArr[dstIdx] = srcSlot;
    srcArr[srcIdx] = dstSlot;
    this.selected = null;
    this.render();
  }
}