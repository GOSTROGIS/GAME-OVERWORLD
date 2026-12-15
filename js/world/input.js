// Controller-ready input abstraction (docs/controller.md).
// Every device writes into one action state; gameplay reads actions,
// never raw keys/buttons. Portable: the only browser assumptions are
// the optional attach* helpers at the bottom.
//
// Actions: move {x: strafe, y: forward} in [-1,1], look {x,y} delta
// (radians-ish, accumulated per frame), sprint, jump, fly (toggle
// edge), rise/sink (fly), interact (edge), pause (edge).
// Gamepad: standard mapping — left stick move, right stick look,
// LT sprint, A/Cross jump, Y/Triangle fly, X/Square interact,
// LB/RB sink/rise, Start/Options pause. Xbox and PlayStation glyph
// sets are named so prompts can switch on device change.

export const GLYPHS = {
  xbox: { jump: 'A', fly: 'Y', interact: 'X', pause: '☰', sprint: 'LT' },
  playstation: { jump: '✕', fly: '△', interact: '□', pause: 'Options', sprint: 'L2' },
  keyboard: { jump: 'Space', fly: 'F', interact: 'E', pause: 'Esc', sprint: 'Shift' },
  touch: { jump: 'Jump', fly: 'Fly', interact: 'Use', pause: 'II', sprint: 'Run' },
};

export function padKind(id = '') {
  const s = id.toLowerCase();
  if (/playstation|dualshock|dualsense|054c|wireless controller/.test(s)) return 'playstation';
  if (/xbox|xinput|045e/.test(s)) return 'xbox';
  return 'xbox'; // standard mapping layout is Xbox-shaped by default
}

const deadzone = (v, dz = 0.16) =>
  Math.abs(v) < dz ? 0 : (v - Math.sign(v) * dz) / (1 - dz);

export class Input {
  constructor() {
    this.move = { x: 0, y: 0 };
    this.look = { x: 0, y: 0 };
    this.sprint = false; this.jump = false;
    this.rise = false; this.sink = false;
    this._edges = { fly: false, interact: false, pause: false };
    this.device = 'keyboard';       // last device that produced input
    this.keys = new Set();
    this.touchMove = { x: 0, y: 0 };
    this.touchSprint = false;
    this.lookSensitivity = 1;
    this.invertY = false;
  }
  get glyphs() { return GLYPHS[this.device] || GLYPHS.keyboard; }
  // Edge actions are consumed once, by whoever asks first.
  consume(name) {
    const v = !!this._edges[name];
    this._edges[name] = false;
    return v;
  }
  press(name) { this._edges[name] = true; }

  // Poll continuous state. Call once per frame before gameplay.
  poll(getGamepads = () =>
    (typeof navigator !== 'undefined' && navigator.getGamepads)
      ? navigator.getGamepads() : []) {
    let mx = 0, my = 0;
    const k = this.keys;
    if (k.has('KeyW') || k.has('ArrowUp')) my += 1;
    if (k.has('KeyS') || k.has('ArrowDown')) my -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) mx += 1;
    if (k.has('KeyA') || k.has('ArrowLeft')) mx -= 1;
    this.sprint = k.has('ShiftLeft') || k.has('ShiftRight') || this.touchSprint;
    this.jump = k.has('Space');
    this.rise = k.has('KeyR') || k.has('Space');
    this.sink = k.has('KeyC') || k.has('ControlLeft');
    if (mx || my) this.device = 'keyboard';
    mx += this.touchMove.x; my += this.touchMove.y;

    let pad = null;
    for (const p of getGamepads() || []) if (p && p.connected) { pad = p; break; }
    if (pad) {
      const ax = pad.axes || [], bt = pad.buttons || [];
      const btn = i => !!(bt[i] && (bt[i].pressed || bt[i].value > 0.4));
      const lx = deadzone(ax[0] || 0), ly = deadzone(ax[1] || 0);
      const rx = deadzone(ax[2] || 0, 0.14), ry = deadzone(ax[3] || 0, 0.14);
      if (lx || ly || rx || ry || bt.some(b => b && b.pressed))
        this.device = padKind(pad.id);
      mx += lx; my -= ly;
      this.look.x += rx * 0.045 * this.lookSensitivity;
      this.look.y += ry * 0.045 * this.lookSensitivity * (this.invertY ? -1 : 1);
      if (btn(6)) this.sprint = true;            // LT / L2
      if (btn(0)) { this.jump = true; this.rise = true; }
      if (btn(4)) this.sink = true;              // LB / L1
      if (btn(5)) this.rise = true;              // RB / R1
      this._padEdges(btn, 3, 'fly');             // Y / Triangle
      this._padEdges(btn, 2, 'interact');        // X / Square
      this._padEdges(btn, 9, 'pause');           // Start / Options
    }
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    this.move.x = mx; this.move.y = my;
    return this;
  }
  _padEdges(btn, index, name) {
    const down = btn(index), was = this['_pad_' + name];
    if (down && !was) this.press(name);
    this['_pad_' + name] = down;
  }
  takeLook() {
    const l = { ...this.look };
    this.look.x = 0; this.look.y = 0;
    return l;
  }

  // ---- browser attachment (optional, guarded) ----
  attachKeyboard(target = window) {
    target.addEventListener('keydown', e => {
      if (e.repeat) return;
      this.keys.add(e.code); this.device = 'keyboard';
      if (e.code === 'KeyF') this.press('fly');
      if (e.code === 'KeyE') this.press('interact');
      if (e.code === 'Escape' || e.code === 'KeyP') this.press('pause');
      if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    });
    target.addEventListener('keyup', e => this.keys.delete(e.code));
    target.addEventListener('blur', () => this.keys.clear());
  }
  attachMouseLook(el) {
    let dragging = false, lx = 0, ly = 0;
    el.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse') { dragging = true; lx = e.clientX; ly = e.clientY; }
    });
    addEventListener('pointerup', () => dragging = false);
    addEventListener('pointermove', e => {
      const locked = document.pointerLockElement === el;
      if (!locked && !dragging) return;
      const dx = locked ? e.movementX : e.clientX - lx;
      const dy = locked ? e.movementY : e.clientY - ly;
      lx = e.clientX; ly = e.clientY;
      this.device = 'keyboard';
      this.look.x += dx * 0.0026 * this.lookSensitivity;
      this.look.y += dy * 0.0026 * this.lookSensitivity * (this.invertY ? -1 : 1);
    });
  }
}
