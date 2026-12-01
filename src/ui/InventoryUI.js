import { ITEMS, isStackableInInventory, isStackableInContainer, renderItemSvg } from '../data/items.js';
import {
  addItem,
  canEquipInSlot,
  equipFromInventory,
  unequipToInventory
} from '../systems/InventorySystem.js';

const PAPERDOLL_CELLS = [
  null,        { key: 'head', label: 'Head' },      null,
  { key: 'rightHand', label: 'R.Hand' }, { key: 'body', label: 'Body' }, { key: 'leftHand', label: 'L.Hand' },
  null,        { key: 'legs', label: 'Legs' },      null
];

const BAG_SLOTS = [
  { key: 'bag1', label: 'Bag 1' },
  { key: 'bag2', label: 'Bag 2' },
  { key: 'bag3', label: 'Bag 3' }
];

function isDepositableResource(itemId) {
  const def = ITEMS[itemId];
  if (!def || def.toolSkill || def.equipSlot || itemId === 'chest' || itemId === 'stove' || itemId === 'anvil') return false;
  return Boolean(def.category) || Boolean(def.stackBox);
}

export class InventoryUI {
  constructor(state, onStartPlaceItem, onPickUpChest, onNotify) {
    this.state = state;
    this.onStartPlaceItem = onStartPlaceItem;
    this.onPickUpChest = onPickUpChest;
    this.onNotify = onNotify;

    this.cornerEl = document.getElementById('inventoryCorner');
    this.equipCornerEl = document.getElementById('equipmentCorner');
    this.playerGridEl = document.getElementById('playerInvGrid');
    this.equipGridEl = document.getElementById('equipGrid');
    this.equipBagsGridEl = document.getElementById('equipBagsGrid');
    this.chestGridEl = document.getElementById('chestInvGrid');
    this.containerTitleEl = document.getElementById('containerTitle');
    this.selectedLabelEl = document.getElementById('selectedItemLabel');
    this.equipSlotLabelEl = document.getElementById('equipSlotLabel');
    this.equipActionBtn = document.getElementById('equipActionBtn');
    this.unequipActionBtn = document.getElementById('unequipActionBtn');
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

    this.equipActionBtn.addEventListener('click', () => {
      if (this.selected?.container === 'inv') {
        this.quickEquip(this.selected.index);
      }
    });

    this.unequipActionBtn.addEventListener('click', () => {
      if (this.selected?.container === 'equip') {
        this.quickUnequip(this.selected.index);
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

  isEquipVisible() {
    return this.equipCornerEl.classList.contains('visible');
  }

  setEquipVisible(visible) {
    this.equipCornerEl.classList.toggle('visible', visible);
    if (visible) this.render();
  }

  toggleEquipCorner() {
    this.setEquipVisible(!this.isEquipVisible());
    return this.isEquipVisible();
  }

  openContainer(obj) {
    this.activeContainerObj = obj;
    this.selected = null;
    this.containerTitleEl.textContent = 'Chest (4×4)';
    this.chestModal.style.display = 'block';
    this.modalOverlay.classList.add('visible', 'chest-open');
    this.render();
  }

  closeContainer() {
    this.chestModal.style.display = 'none';
    this.modalOverlay.classList.remove('chest-open');
    this.activeContainerObj = null;
    this.selected = null;
    this.render();
  }

  isContainerOpen() {
    return this.chestModal.style.display === 'block' && this.modalOverlay.classList.contains('visible');
  }

  quickEquip(invIdx) {
    const slot = this.state.inventory[invIdx];
    if (!slot) return;
    const res = equipFromInventory(this.state, invIdx);
    this.selected = null;
    if (!res.ok) {
      if (res.reason === 'space') this.onNotify('Not enough space to swap backpacks!');
      else this.onNotify('Cannot equip this item!');
    }
    this.render();
  }

  quickUnequip(equipKey) {
    const res = unequipToInventory(this.state, equipKey);
    this.selected = null;
    if (!res.ok) {
      if (res.reason === 'last_bag') this.onNotify('Cannot unequip your last backpack!');
      else if (res.reason === 'space' || res.reason === 'full') this.onNotify('Not enough backpack space!');
    }
    this.render();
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
    this.renderEquipment();

    if (this.isContainerOpen() && this.activeContainerObj) {
      this.renderGrid(this.chestGridEl, this.activeContainerObj.container, 'box');
      const isEmpty = this.activeContainerObj.container.every((s) => s === null);
      this.pickUpBtn.style.display = isEmpty ? 'block' : 'none';
    } else {
      this.pickUpBtn.style.display = 'none';
    }

    this.equipActionBtn.style.display = 'none';
    this.unequipActionBtn.style.display = 'none';
    this.equipSlotLabelEl.textContent = '';

    if (this.selected?.container === 'inv') {
      const slot = this.state.inventory[this.selected.index];
      const def = slot ? ITEMS[slot.id] : null;
      this.selectedLabelEl.textContent = def ? def.name : '';
      if (def && (def.equipSlot || def.toolSkill)) {
        this.equipActionBtn.style.display = 'inline-block';
      }
    } else if (this.selected?.container === 'box') {
      const slot = this.activeContainerObj?.container?.[this.selected.index];
      this.selectedLabelEl.textContent = slot ? ITEMS[slot.id].name : '';
    } else if (this.selected?.container === 'equip') {
      const slot = this.state.equipment?.[this.selected.index];
      this.selectedLabelEl.textContent = '';
      this.equipSlotLabelEl.textContent = slot ? ITEMS[slot.id].name : '';
      if (slot) this.unequipActionBtn.style.display = 'inline-block';
    } else if (this.state.arrange.active && this.state.arrange.mode === 'place_chest') {
      this.selectedLabelEl.textContent = 'Placing Chest...';
    } else if (this.state.arrange.active && this.state.arrange.mode === 'place_stove') {
      this.selectedLabelEl.textContent = 'Placing Stove...';
    } else if (this.state.arrange.active && this.state.arrange.mode === 'place_anvil') {
      this.selectedLabelEl.textContent = 'Placing Anvil...';
    } else {
      this.selectedLabelEl.textContent = '';
    }
  }

  renderEquipmentSlot(slotInfo) {
    const div = document.createElement('div');
    div.className = 'equip-slot';
    const item = this.state.equipment?.[slotInfo.key];

    if (this.selected?.container === 'equip' && this.selected.index === slotInfo.key) {
      div.classList.add('selected');
    }

    if (item && ITEMS[item.id]) {
      div.title = `${slotInfo.label}: ${ITEMS[item.id].name}`;
      div.innerHTML = renderItemSvg(item.id);
      div.addEventListener('mouseenter', () => {
        if (!this.selected) this.equipSlotLabelEl.textContent = ITEMS[item.id].name;
      });
      div.addEventListener('mouseleave', () => {
        if (!this.selected) this.equipSlotLabelEl.textContent = '';
      });
    } else {
      div.title = slotInfo.label;
      div.innerHTML = `<span class="equip-placeholder">${slotInfo.label}</span>`;
    }

    div.addEventListener('click', () => this.handleEquipClick(slotInfo.key));
    div.addEventListener('dblclick', () => {
      if (this.state.equipment?.[slotInfo.key]) this.quickUnequip(slotInfo.key);
    });
    return div;
  }

  renderEquipment() {
    this.equipGridEl.innerHTML = '';
    for (const cell of PAPERDOLL_CELLS) {
      if (!cell) {
        const spacer = document.createElement('div');
        spacer.className = 'equip-spacer';
        this.equipGridEl.appendChild(spacer);
      } else {
        this.equipGridEl.appendChild(this.renderEquipmentSlot(cell));
      }
    }

    this.equipBagsGridEl.innerHTML = '';
    for (const bagSlot of BAG_SLOTS) {
      this.equipBagsGridEl.appendChild(this.renderEquipmentSlot(bagSlot));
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
      if (containerName === 'inv') {
        div.addEventListener('dblclick', () => {
          const item = this.state.inventory[idx];
          const def = item ? ITEMS[item.id] : null;
          if (def && (def.equipSlot || def.toolSkill)) {
            this.quickEquip(idx);
          }
        });
      }
      el.appendChild(div);
    });
  }

  handleEquipClick(equipKey) {
    const eqItem = this.state.equipment?.[equipKey];

    if (!this.selected) {
      if (eqItem) this.selected = { container: 'equip', index: equipKey };
      this.render();
      return;
    }

    const { container: srcContainer, index: srcIdx } = this.selected;

    if (srcContainer === 'equip') {
      if (srcIdx === equipKey) {
        this.selected = null;
        this.render();
        return;
      }
      const srcItem = this.state.equipment[srcIdx];
      if (!srcItem) {
        this.selected = null;
        this.render();
        return;
      }
      const canSwap = canEquipInSlot(srcItem.id, equipKey) &&
        (!eqItem || canEquipInSlot(eqItem.id, srcIdx));
      if (canSwap) {
        this.state.equipment[equipKey] = srcItem;
        this.state.equipment[srcIdx] = eqItem || null;
      } else {
        this.onNotify('Incompatible equipment slots');
      }
      this.selected = null;
      this.render();
      return;
    }

    if (srcContainer === 'inv') {
      const res = equipFromInventory(this.state, srcIdx, equipKey);
      if (!res.ok) {
        if (res.reason === 'mismatch') this.onNotify('Item does not fit in that slot');
        else if (res.reason === 'space') this.onNotify('Not enough space to swap backpacks!');
        else this.onNotify('Cannot equip this item');
      }
      this.selected = null;
      this.render();
      return;
    }

    this.selected = null;
    this.render();
  }

  handleSlotClick(dstContainer, dstIdx) {
    if (this.selected?.container === 'equip') {
      const srcEquipKey = this.selected.index;
      if (dstContainer === 'inv') {
        const dstSlot = this.state.inventory[dstIdx];
        if (!dstSlot) {
          const res = unequipToInventory(this.state, srcEquipKey, dstIdx);
          if (!res.ok) {
            if (res.reason === 'last_bag') this.onNotify('Cannot unequip your last backpack!');
            else if (res.reason === 'space' || res.reason === 'full') this.onNotify('Not enough backpack space!');
          }
        } else {
          const res = equipFromInventory(this.state, dstIdx, srcEquipKey);
          if (!res.ok) {
            if (res.reason === 'mismatch') this.onNotify('Item does not fit in that slot');
            else if (res.reason === 'space') this.onNotify('Not enough space to swap backpacks!');
          }
        }
      }
      this.selected = null;
      this.render();
      return;
    }

    const getArr = (name) => (name === 'inv' ? this.state.inventory : this.activeContainerObj?.container);
    const dstArr = getArr(dstContainer);
    if (!dstArr) return;

    if (
      !this.selected &&
      dstContainer === 'inv' &&
      !this.isContainerOpen() &&
      this.state.location === 'tent' &&
      (dstArr[dstIdx]?.id === 'chest' || dstArr[dstIdx]?.id === 'stove' || dstArr[dstIdx]?.id === 'anvil')
    ) {
      this.onStartPlaceItem(dstIdx, dstArr[dstIdx].id);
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