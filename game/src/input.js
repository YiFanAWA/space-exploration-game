// Keyboard and mouse: arrows or WASD thrust the ship, holding the mouse
// button thrusts toward the pointer, Space or Enter confirms, P pauses.

import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

export function createInput(canvas, toField) {
  const keys = new Set();
  let mouseDown = false;
  let mouseX = FIELD.width / 2;
  let mouseY = FIELD.height / 2;
  let queued = 0;

  function keyName(event) {
    const k = event.key.toLowerCase();
    if (k === 'arrowup' || k === 'w') return 'up';
    if (k === 'arrowdown' || k === 's') return 'down';
    if (k === 'arrowleft' || k === 'a') return 'left';
    if (k === 'arrowright' || k === 'd') return 'right';
    return '';
  }

  window.addEventListener('keydown', (event) => {
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(event.key.toLowerCase())) {
      event.preventDefault();
    }
    const name = keyName(event);
    if (name) keys.add(name);
    if (event.key === ' ' || event.key === 'Enter') queued |= ACTION_CONFIRM;
    if (event.key.toLowerCase() === 'p') queued |= ACTION_PAUSE;
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(keyName(event));
  });
  window.addEventListener('blur', () => keys.clear());

  function trackPointer(event) {
    const point = toField(event.clientX, event.clientY);
    mouseX = point.x;
    mouseY = point.y;
  }
  canvas.addEventListener('pointerdown', (event) => {
    mouseDown = true;
    trackPointer(event);
    queued |= ACTION_CONFIRM;
  });
  window.addEventListener('pointerup', () => { mouseDown = false; });
  window.addEventListener('pointermove', (event) => {
    if (mouseDown) trackPointer(event);
  });

  /** The thrust vector this frame, from keys or from the held mouse pointer. */
  function vector(ship) {
    let x = 0;
    let y = 0;
    if (keys.has('left')) x -= 1;
    if (keys.has('right')) x += 1;
    if (keys.has('up')) y -= 1;
    if (keys.has('down')) y += 1;
    if (x !== 0 || y !== 0) {
      const len = Math.hypot(x, y);
      return { ax: x / len, ay: y / len };
    }
    if (mouseDown) {
      const dx = mouseX - ship.x;
      const dy = mouseY - ship.y;
      const len = Math.hypot(dx, dy);
      if (len > 24) return { ax: dx / len, ay: dy / len };
    }
    return { ax: 0, ay: 0 };
  }

  function takeActions() {
    const actions = queued;
    queued = 0;
    return actions;
  }

  return { vector, takeActions };
}
