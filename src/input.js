// Unified keyboard, mouse, gamepad, and multi-touch Hollow Knight input manager
export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.justPressedKeys = new Set();
    this.justReleasedKeys = new Set();

    this.mouseDown = new Set();
    this.mouseJustPressed = new Set();

    // Touch state (supports simultaneous multi-touch: D-Pad thumb + multiple right-hand buttons!)
    this.touchState = {
      enabled: false,
      mode: 'auto', // 'auto', 'on', 'off'
      dpadPointerId: null,
      axisX: 0,
      axisY: 0,
      jumpHeld: false,
      focusHeld: false,
      pogoForceDownTimer: 0,
    };

    // Virtual button one-shot triggers
    this.virtualJustPressed = new Set();

    // Action buffer timers (seconds)
    this.buffers = {
      jump: 0,
      attack: 0,
      dash: 0,
      spell: 0,
      interact: 0,
    };

    this.prevGamepadState = {
      jump: false,
      attack: false,
      dash: false,
      focus: false,
      spell: false,
    };

    this.anyInteraction = false;

    this._setupKeyboardAndMouse();
    this._setupTouchControls();
  }

  _haptic(ms = 12) {
    try {
      if (navigator.vibrate) navigator.vibrate(ms);
    } catch (_) {}
  }

  _enableTouchUI() {
    if (this.touchState.mode === 'off') return;
    if (!this.touchState.enabled) {
      this.touchState.enabled = true;
      document.body.classList.add('show-touch-controls');
    }
  }

  toggleTouchUIVisibility() {
    if (document.body.classList.contains('show-touch-controls')) {
      this.touchState.mode = 'off';
      this.touchState.enabled = false;
      document.body.classList.remove('show-touch-controls');
    } else {
      this.touchState.mode = 'on';
      this.touchState.enabled = true;
      document.body.classList.add('show-touch-controls');
    }
    return this.touchState.enabled;
  }

  _setupKeyboardAndMouse() {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) {
        e.preventDefault();
      }
      this.anyInteraction = true;
      if (!this.keys.has(e.code)) {
        this.justPressedKeys.add(e.code);
        this._triggerBuffersForCode(e.code);
      }
      this.keys.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      this.justReleasedKeys.add(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDown.clear();
      this.touchState.axisX = 0;
      this.touchState.axisY = 0;
      this.touchState.jumpHeld = false;
      this.touchState.focusHeld = false;
      this.touchState.dpadPointerId = null;
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') {
        this._enableTouchUI();
        this.anyInteraction = true;
        return;
      }
      e.preventDefault();
      this.anyInteraction = true;
      if (!this.mouseDown.has(e.button)) {
        this.mouseJustPressed.add(e.button);
        if (e.button === 0) this.buffers.attack = 0.14;
        if (e.button === 2) this.buffers.dash = 0.14;
      }
      this.mouseDown.add(e.button);
    });

    this.canvas.addEventListener('pointerup', (e) => {
      this.mouseDown.delete(e.button);
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  _setupTouchControls() {
    if (typeof document === 'undefined' || !document.getElementById) return;

    // Auto-show touch controls on coarse pointer (phones/tablets) or narrow viewports
    const isCoarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const isTouchCapable = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    if (isCoarse || (isTouchCapable && window.innerWidth <= 1180)) {
      this._enableTouchUI();
    }

    window.addEventListener('touchstart', () => {
      this._enableTouchUI();
      this.anyInteraction = true;
    }, { passive: true });

    // 1. Left Runic Compass Virtual D-Pad / Analog Pad
    const dpad = document.getElementById('touch-dpad');
    const knob = document.getElementById('dpad-knob');

    if (dpad && knob) {
      const updateDpadFromPoint = (clientX, clientY) => {
        const rect = dpad.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = clientX - cx;
        const dy = clientY - cy;
        const maxR = rect.width * 0.36;
        const dist = Math.hypot(dx, dy);

        const clampedDist = Math.min(maxR, dist);
        const ang = Math.atan2(dy, dx);
        const kx = dist > 2 ? Math.cos(ang) * clampedDist : 0;
        const ky = dist > 2 ? Math.sin(ang) * clampedDist : 0;
        knob.style.transform = `translate(${kx.toFixed(1)}px, ${ky.toFixed(1)}px)`;

        // Deadzone of 14px for clean intentional directional input
        const deadzone = 14;
        let ax = 0;
        let ay = 0;
        if (dist > deadzone) {
          const normX = dx / dist;
          const normY = dy / dist;
          if (Math.abs(normX) > 0.36) ax = Math.sign(normX);
          if (Math.abs(normY) > 0.42) ay = Math.sign(normY);
        }

        this.touchState.axisX = ax;
        this.touchState.axisY = ay;

        dpad.classList.toggle('dir-left', ax < 0);
        dpad.classList.toggle('dir-right', ax > 0);
        dpad.classList.toggle('dir-up', ay < 0);
        dpad.classList.toggle('dir-down', ay > 0);
      };

      const resetDpad = () => {
        this.touchState.dpadPointerId = null;
        this.touchState.axisX = 0;
        this.touchState.axisY = 0;
        knob.style.transform = 'translate(0px, 0px)';
        dpad.classList.remove('dir-left', 'dir-right', 'dir-up', 'dir-down');
      };

      dpad.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.anyInteraction = true;
        this.touchState.dpadPointerId = e.pointerId;
        try { dpad.setPointerCapture(e.pointerId); } catch (_) {}
        updateDpadFromPoint(e.clientX, e.clientY);
        this._haptic(8);
      });

      dpad.addEventListener('pointermove', (e) => {
        if (e.pointerId !== this.touchState.dpadPointerId) return;
        e.preventDefault();
        updateDpadFromPoint(e.clientX, e.clientY);
      });

      dpad.addEventListener('pointerup', (e) => {
        if (e.pointerId === this.touchState.dpadPointerId) resetDpad();
      });
      dpad.addEventListener('pointercancel', (e) => {
        if (e.pointerId === this.touchState.dpadPointerId) resetDpad();
      });
    }

    // 2. Helper to bind multi-touch action buttons with zero 300ms click delay!
    const bindHoldButton = (id, onDown, onUp) => {
      const el = document.getElementById(id);
      if (!el) return null;
      const activePointers = new Set();

      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.anyInteraction = true;
        try { el.setPointerCapture(e.pointerId); } catch (_) {}
        const wasEmpty = activePointers.size === 0;
        activePointers.add(e.pointerId);
        el.classList.add('is-pressed');
        if (wasEmpty) {
          this._haptic(10);
          onDown();
        }
      });

      const release = (e) => {
        if (!activePointers.has(e.pointerId)) return;
        activePointers.delete(e.pointerId);
        if (activePointers.size === 0) {
          el.classList.remove('is-pressed');
          if (onUp) onUp();
        }
      };

      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);
      return el;
    };

    // Jump (Hold for higher jump!)
    bindHoldButton(
      'btn-jump',
      () => {
        this.touchState.jumpHeld = true;
        this.buffers.jump = 0.14;
        this.virtualJustPressed.add('Space');
      },
      () => {
        this.touchState.jumpHeld = false;
      }
    );

    // Primary Claw Slash
    bindHoldButton('btn-attack', () => {
      this.buffers.attack = 0.14;
      this.virtualJustPressed.add('KeyX');
    });

    // Dedicated Quick-Pogo (Down + Claw Slash in one thumb tap!)
    bindHoldButton('btn-pogo', () => {
      this.touchState.pogoForceDownTimer = 0.14;
      this.buffers.attack = 0.14;
    });

    // Shadow Dash
    bindHoldButton('btn-dash', () => {
      this.buffers.dash = 0.15;
      this.virtualJustPressed.add('KeyC');
    });

    // Soul / Purr Heal (Hold) / Shade Spell or Dive (Tap)
    bindHoldButton(
      'btn-soul',
      () => {
        this.touchState.focusHeld = true;
      },
      () => {
        this.touchState.focusHeld = false;
      }
    );

    // Contextual Interact (Bench / Altar / Charm)
    bindHoldButton('btn-interact', () => {
      this.buffers.interact = 0.16;
      this.virtualJustPressed.add('Interact');
    });

    // 3. Top Gothic Utility Bar Buttons
    const bindUtil = (id, handler) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.anyInteraction = true;
        this._haptic(10);
        handler(el);
      });
    };

    bindUtil('util-map', () => this.virtualJustPressed.add('KeyM'));
    bindUtil('util-pause', () => this.virtualJustPressed.add('Escape'));
    bindUtil('util-sound', () => this.virtualJustPressed.add('KeyN'));
    bindUtil('util-touch', () => this.toggleTouchUIVisibility());
    bindUtil('util-fullscreen', () => this._toggleFullscreen());
  }

  async _toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        const root = document.documentElement;
        if (root.requestFullscreen) await root.requestFullscreen();
        else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen();
        if (screen.orientation && screen.orientation.lock) {
          screen.orientation.lock('landscape').catch(() => {});
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch (_) {}
  }

  // Sync live game state onto stylized DOM touch buttons (Dash unlock, Soul glow, Interact availability!)
  syncTouchHUD( canInteract, hasDash, soulReady, isMuted ) {
    if (typeof document === 'undefined' || !document.getElementById) return;
    const btnInteract = document.getElementById('btn-interact');
    if (btnInteract) btnInteract.classList.toggle('is-available', !!canInteract);

    const btnDash = document.getElementById('btn-dash');
    if (btnDash) btnDash.classList.toggle('is-locked', !hasDash);

    const btnSoul = document.getElementById('btn-soul');
    if (btnSoul) btnSoul.classList.toggle('soul-ready', !!soulReady);

    const soundIcon = document.getElementById('util-sound-icon');
    if (soundIcon) soundIcon.textContent = isMuted ? '✕' : '♪';
  }

  _triggerBuffersForCode(code) {
    if (['KeyZ', 'Space', 'KeyK'].includes(code)) {
      this.buffers.jump = 0.13;
    }
    if (['KeyX', 'KeyJ'].includes(code)) {
      this.buffers.attack = 0.13;
    }
    if (['KeyC', 'KeyL', 'ShiftLeft', 'ShiftRight'].includes(code)) {
      this.buffers.dash = 0.14;
    }
    if (['KeyF', 'KeyQ'].includes(code)) {
      this.buffers.spell = 0.15;
    }
    if (['ArrowUp', 'KeyW', 'KeyR'].includes(code)) {
      this.buffers.interact = 0.15;
    }
  }

  update(dt) {
    for (const k in this.buffers) {
      if (this.buffers[k] > 0) {
        this.buffers[k] = Math.max(0, this.buffers[k] - dt);
      }
    }
    if (this.touchState.pogoForceDownTimer > 0) {
      this.touchState.pogoForceDownTimer = Math.max(0, this.touchState.pogoForceDownTimer - dt);
    }
    this._pollGamepad();
  }

  endFrame() {
    this.justPressedKeys.clear();
    this.justReleasedKeys.clear();
    this.mouseJustPressed.clear();
    this.virtualJustPressed.clear();
  }

  _pollGamepad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = pads && pads[0];
    if (!gp) return;

    const jump = !!(gp.buttons[0]?.pressed);
    const attack = !!(gp.buttons[2]?.pressed);
    const dash = !!(gp.buttons[5]?.pressed || gp.buttons[7]?.pressed);
    const spell = !!(gp.buttons[3]?.pressed || gp.buttons[4]?.pressed);

    if (jump && !this.prevGamepadState.jump) {
      this.buffers.jump = 0.13;
      this.anyInteraction = true;
    }
    if (attack && !this.prevGamepadState.attack) {
      this.buffers.attack = 0.13;
      this.anyInteraction = true;
    }
    if (dash && !this.prevGamepadState.dash) {
      this.buffers.dash = 0.14;
    }
    if (spell && !this.prevGamepadState.spell) {
      this.buffers.spell = 0.15;
    }

    this.prevGamepadState.jump = jump;
    this.prevGamepadState.attack = attack;
    this.prevGamepadState.dash = dash;
    this.prevGamepadState.spell = spell;
  }

  _getGamepadAxes() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = pads && pads[0];
    if (!gp) return { x: 0, y: 0, buttons: [] };
    let x = gp.axes[0] || 0;
    let y = gp.axes[1] || 0;
    if (Math.abs(x) < 0.25) x = 0;
    if (Math.abs(y) < 0.25) y = 0;
    if (gp.buttons[14]?.pressed) x = -1;
    if (gp.buttons[15]?.pressed) x = 1;
    if (gp.buttons[12]?.pressed) y = -1;
    if (gp.buttons[13]?.pressed) y = 1;
    return { x, y, buttons: gp.buttons };
  }

  get axisX() {
    let x = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) x -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) x += 1;
    if (x === 0 && this.touchState.axisX !== 0) x = this.touchState.axisX;
    if (x === 0) {
      const gp = this._getGamepadAxes();
      if (gp.x !== 0) x = Math.sign(gp.x);
    }
    return x;
  }

  get axisY() {
    if (this.touchState.pogoForceDownTimer > 0) return 1;
    let y = 0;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) y -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) y += 1;
    if (y === 0 && this.touchState.axisY !== 0) y = this.touchState.axisY;
    if (y === 0) {
      const gp = this._getGamepadAxes();
      if (gp.y !== 0) y = Math.sign(gp.y);
    }
    return y;
  }

  get jumpHeld() {
    const gp = this._getGamepadAxes();
    return (
      this.touchState.jumpHeld ||
      this.keys.has('KeyZ') ||
      this.keys.has('Space') ||
      this.keys.has('KeyK') ||
      !!(gp.buttons[0]?.pressed)
    );
  }

  get focusHeld() {
    const gp = this._getGamepadAxes();
    return (
      this.touchState.focusHeld ||
      this.keys.has('KeyE') ||
      this.keys.has('KeyV') ||
      this.keys.has('KeyF') ||
      !!(gp.buttons[1]?.pressed)
    );
  }

  consumeBuffer(name) {
    if (this.buffers[name] > 0) {
      this.buffers[name] = 0;
      return true;
    }
    return false;
  }

  justPressed(code) {
    return this.justPressedKeys.has(code) || this.virtualJustPressed.has(code);
  }

  justReleased(code) {
    return this.justReleasedKeys.has(code);
  }

  get mapTogglePressed() {
    return this.justPressed('Tab') || this.justPressed('KeyM');
  }

  get pausePressed() {
    return this.justPressed('Escape') || this.justPressed('KeyP');
  }

  get interactPressed() {
    return (
      this.justPressed('Interact') ||
      this.justPressed('ArrowUp') ||
      this.justPressed('KeyW') ||
      this.justPressed('KeyR') ||
      this.justPressed('Enter')
    );
  }
}
