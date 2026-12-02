// Unified keyboard, mouse, gamepad, and dynamic multi-touch Hollow Knight input manager
// Upgraded with Dynamic Floating-Origin Joystick + Arcade Thumb-Roll across right-hand buttons!

export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.justPressedKeys = new Set();
    this.justReleasedKeys = new Set();

    this.mouseDown = new Set();
    this.mouseJustPressed = new Set();

    // Dynamic Touch State
    this.touchState = {
      enabled: false,
      mode: 'auto',
      dpadPointerId: null,
      originX: 0,
      originY: 0,
      axisX: 0,
      axisY: 0,
      jumpHeld: false,
      focusHeld: false,
      pogoForceDownTimer: 0,
    };

    // Map of active right-hand pointerId -> currently hovered/pressed button id (enables smooth thumb-rolling!)
    this.activeActionPointers = new Map();

    this.virtualJustPressed = new Set();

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

  _haptic(ms = 9) {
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
      this.activeActionPointers.clear();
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
        if (e.button === 0) this.buffers.attack = 0.15;
        if (e.button === 2) this.buffers.dash = 0.15;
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

    const isCoarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const isTouchCapable = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    if (isCoarse || (isTouchCapable && window.innerWidth <= 1180)) {
      this._enableTouchUI();
    }

    window.addEventListener('touchstart', () => {
      this._enableTouchUI();
      this.anyInteraction = true;
    }, { passive: true });

    // 1. Dynamic Floating-Origin Runic Joystick!
    // Wherever your thumb touches down on the pad becomes the responsive anchor (clamped gently near center),
    // and if you drag far left then reverse slightly right, the anchor follows your thumb so reversing direction is INSTANT!
    const dpad = document.getElementById('touch-dpad');
    const knob = document.getElementById('dpad-knob');

    if (dpad && knob) {
      const updateDpadFromPoint = (clientX, clientY, isInitialTouch = false) => {
        const rect = dpad.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        if (isInitialTouch) {
          // Anchor near initial touch so micro-flicks respond immediately, unless user tapped the outer rim intentionally!
          const tapDistFromCenter = Math.hypot(clientX - centerX, clientY - centerY);
          if (tapDistFromCenter > rect.width * 0.24) {
            // Tapped straight onto an outer arrow — respond immediately in that direction!
            this.touchState.originX = centerX;
            this.touchState.originY = centerY;
          } else {
            this.touchState.originX = clientX;
            this.touchState.originY = clientY;
          }
        } else {
          // Dynamic leashing: pull origin along behind thumb if thumb stretches beyond maxR so reversing direction takes < 8px!
          const leashR = rect.width * 0.32;
          const curDx = clientX - this.touchState.originX;
          const curDy = clientY - this.touchState.originY;
          const curDist = Math.hypot(curDx, curDy);
          if (curDist > leashR) {
            this.touchState.originX = clientX - (curDx / curDist) * leashR;
            this.touchState.originY = clientY - (curDy / curDist) * leashR;
          }
        }

        const dx = clientX - this.touchState.originX;
        const dy = clientY - this.touchState.originY;
        const dist = Math.hypot(dx, dy);

        // Visual knob relative to dpad center
        const visDx = clientX - centerX;
        const visDy = clientY - centerY;
        const visDist = Math.hypot(visDx, visDy);
        const maxVisR = rect.width * 0.38;
        const visAng = Math.atan2(visDy, visDx);
        const clampedVis = Math.min(maxVisR, visDist);
        const kx = visDist > 1 ? Math.cos(visAng) * clampedVis : 0;
        const ky = visDist > 1 ? Math.sin(visAng) * clampedVis : 0;
        knob.style.transform = `translate(${kx.toFixed(1)}px, ${ky.toFixed(1)}px)`;

        // Ultra-snappy 6.5px deadzone!
        const deadzone = 6.5;
        let ax = 0;
        let ay = 0;
        if (dist > deadzone) {
          const normX = dx / dist;
          const normY = dy / dist;
          if (Math.abs(normX) > 0.32) ax = Math.sign(normX);
          if (Math.abs(normY) > 0.4) ay = Math.sign(normY);
        }

        const changed = ax !== this.touchState.axisX || ay !== this.touchState.axisY;
        this.touchState.axisX = ax;
        this.touchState.axisY = ay;
        if (changed && (ax !== 0 || ay !== 0)) this._haptic(5);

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
        updateDpadFromPoint(e.clientX, e.clientY, true);
        this._haptic(8);
      });

      dpad.addEventListener('pointermove', (e) => {
        if (e.pointerId !== this.touchState.dpadPointerId) return;
        e.preventDefault();
        updateDpadFromPoint(e.clientX, e.clientY, false);
      });

      dpad.addEventListener('pointerup', (e) => {
        if (e.pointerId === this.touchState.dpadPointerId) resetDpad();
      });
      dpad.addEventListener('pointercancel', (e) => {
        if (e.pointerId === this.touchState.dpadPointerId) resetDpad();
      });
    }

    // 2. Right-Hand Action Buttons with Multi-Touch + Arcade Thumb-Roll!
    const buttonConfigs = {
      'btn-jump': {
        onDown: () => {
          this.touchState.jumpHeld = true;
          this.buffers.jump = 0.15;
          this.virtualJustPressed.add('Space');
        },
        onUp: () => {
          this.touchState.jumpHeld = false;
        },
      },
      'btn-attack': {
        onDown: () => {
          this.buffers.attack = 0.15;
          this.virtualJustPressed.add('KeyX');
        },
      },
      'btn-pogo': {
        onDown: () => {
          this.touchState.pogoForceDownTimer = 0.16;
          this.buffers.attack = 0.15;
        },
      },
      'btn-dash': {
        onDown: () => {
          this.buffers.dash = 0.16;
          this.virtualJustPressed.add('KeyC');
        },
      },
      'btn-soul': {
        onDown: () => {
          this.touchState.focusHeld = true;
        },
        onUp: () => {
          this.touchState.focusHeld = false;
        },
      },
      'btn-interact': {
        onDown: () => {
          this.buffers.interact = 0.16;
          this.virtualJustPressed.add('Interact');
        },
      },
    };

    const countPointersOnBtn = (btnId) => {
      let c = 0;
      for (const id of this.activeActionPointers.values()) {
        if (id === btnId) c++;
      }
      return c;
    };

    const activateBtnForPointer = (pointerId, btnId) => {
      const prevBtnId = this.activeActionPointers.get(pointerId);
      if (prevBtnId === btnId) return;

      if (prevBtnId) {
        this.activeActionPointers.delete(pointerId);
        if (countPointersOnBtn(prevBtnId) === 0) {
          const prevEl = document.getElementById(prevBtnId);
          if (prevEl) prevEl.classList.remove('is-pressed');
          buttonConfigs[prevBtnId]?.onUp?.();
        }
      }

      if (btnId && buttonConfigs[btnId]) {
        const wasZero = countPointersOnBtn(btnId) === 0;
        this.activeActionPointers.set(pointerId, btnId);
        const el = document.getElementById(btnId);
        if (el) el.classList.add('is-pressed');
        if (wasZero) {
          this._haptic(9);
          buttonConfigs[btnId].onDown();
        }
      }
    };

    Object.keys(buttonConfigs).forEach((btnId) => {
      const el = document.getElementById(btnId);
      if (!el) return;

      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.anyInteraction = true;
        activateBtnForPointer(e.pointerId, btnId);
      });
    });

    // Global pointermove & pointerup for smooth thumb-rolling between Jump / Claw / Pogo / Dash!
    if (window.addEventListener) {
      window.addEventListener('pointermove', (e) => {
        if (!this.activeActionPointers.has(e.pointerId)) return;
        if (!document.elementFromPoint) return;
        const hit = document.elementFromPoint(e.clientX, e.clientY);
        const btnEl = hit && hit.closest ? hit.closest('.hk-btn') : null;
        if (btnEl && buttonConfigs[btnEl.id]) {
          activateBtnForPointer(e.pointerId, btnEl.id);
        }
      });

      const releaseActionPointer = (e) => {
        if (this.activeActionPointers.has(e.pointerId)) {
          activateBtnForPointer(e.pointerId, null);
        }
      };
      window.addEventListener('pointerup', releaseActionPointer);
      window.addEventListener('pointercancel', releaseActionPointer);
    }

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

  syncTouchHUD(canInteract, hasShadeCloakUpgrade, soulReady, isMuted) {
    if (typeof document === 'undefined' || !document.getElementById) return;
    const btnInteract = document.getElementById('btn-interact');
    if (btnInteract) btnInteract.classList.toggle('is-available', !!canInteract);

    const btnDash = document.getElementById('btn-dash');
    if (btnDash) {
      btnDash.classList.remove('is-locked');
      btnDash.classList.toggle('is-upgraded', !!hasShadeCloakUpgrade);
    }

    const btnSoul = document.getElementById('btn-soul');
    if (btnSoul) btnSoul.classList.toggle('soul-ready', !!soulReady);

    const soundIcon = document.getElementById('util-sound-icon');
    if (soundIcon) soundIcon.textContent = isMuted ? '✕' : '♪';
  }

  _triggerBuffersForCode(code) {
    if (['KeyZ', 'Space', 'KeyK'].includes(code)) {
      this.buffers.jump = 0.14;
    }
    if (['KeyX', 'KeyJ'].includes(code)) {
      this.buffers.attack = 0.14;
    }
    if (['KeyC', 'KeyL', 'ShiftLeft', 'ShiftRight'].includes(code)) {
      this.buffers.dash = 0.15;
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
      this.buffers.jump = 0.14;
      this.anyInteraction = true;
    }
    if (attack && !this.prevGamepadState.attack) {
      this.buffers.attack = 0.14;
      this.anyInteraction = true;
    }
    if (dash && !this.prevGamepadState.dash) {
      this.buffers.dash = 0.15;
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
    if (Math.abs(x) < 0.22) x = 0;
    if (Math.abs(y) < 0.22) y = 0;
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
