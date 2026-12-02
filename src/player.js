// Black Void Cat protagonist — V3 Ultra-Dynamic Controls & Agile Physics:
// - Swift Dash UNLOCKED FROM SECOND 0 (with Dash-Jump momentum boost & animation canceling!)
// - Shade Cloak upgrade in Void Sanctum adds Shadow Gate phasing + full Void invulnerability!
// - Instant turn-snap acceleration, Apex Hang-Time aerial control, fast 3-hit Claw Combo + Pogo + Parry!

import { CHARM_DEFS } from './world.js';

export class VoidCatPlayer {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = 28;
    this.h = 38;

    this.vx = 0;
    this.vy = 0;
    this.facing = 1;

    // Progression & Stats
    this.maxHp = 5;
    this.hp = 5;
    this.soul = 45;
    this.maxSoul = 100;
    this.lunarShards = 0;

    this.abilities = {
      dash: true,       // Swift Feline Dash unlocked immediately from the start!
      wallClaw: false,  // Unlocked at Claw Shrine
      shadowDash: false // Upgraded Shade Cloak in Void Sanctum (phases through Shadow Gates!)
    };

    this.unlockedCharms = new Set(['long_claw']);
    this.equippedCharms = new Set(['long_claw']);

    // Movement feel timers
    this.onGround = false;
    this.coyoteTimer = 0;
    this.wallSlideDir = 0;
    this.wallJumpLockTimer = 0;
    this.wallCoyoteTimer = 0; // grace window to wall-jump right after leaving a wall
    this.lastWallDir = 0;
    this.wallStickTimer = 0;  // brief "sticky" cling so pressing away doesn't instantly drop you

    // Dash & Dash-Jump momentum state
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.canAirDash = true;
    this.isDashing = false;
    this.isShadowDashing = false; // True when dashing WITH Shade Cloak upgrade (phases through Shadow Gates)
    this.dashDir = 1;
    this.dashJumpGraceTimer = 0;
    this.dashMomentumTimer = 0;
    this.dashHitIds = new Set();

    // Void Meteor Dive spell state
    this.isDiving = false;
    this.diveWindupTimer = 0;

    // Combat state
    this.attackCooldown = 0;
    this.comboStep = 0;
    this.activeHitbox = null;
    this.recoilTimer = 0;
    this.recoilVx = 0;

    // Damage & Invulnerability
    this.invulnTimer = 0;
    this.hurtStunTimer = 0;
    this.lastSafePos = { x, y };

    // Focus (Purr Heal) & Shade Spell
    this.isFocusing = false;
    this.focusTimer = 0;
    this.focusKeyHoldTime = 0;
    this.restingOnBench = false;

    this.projectiles = [];

    this.respawnPoint = { roomId: 'rooftop', x: 310, y: 740 };
    this.shadeGhost = null;

    this.animTime = 0;
    this.stepTimer = 0;
    this.squashX = 1;
    this.squashY = 1;
    this.blinkTimer = 3.2;
    this.afterimageTimer = 0;

    this.tailNodes = Array.from({ length: 7 }, (_, i) => ({ x: x - i * 6, y: y - 14 }));
    this.scarfNodes = Array.from({ length: 6 }, (_, i) => ({ x: x - i * 5, y: y - 22 }));
  }

  hasCharm(id) {
    return this.equippedCharms.has(id);
  }

  get maxCharmSlots() {
    return this.maxHp >= 7 ? 3 : 2;
  }

  toggleCharm(id) {
    if (!this.unlockedCharms.has(id)) return false;
    if (this.equippedCharms.has(id)) {
      this.equippedCharms.delete(id);
      return true;
    }
    if (this.equippedCharms.size < this.maxCharmSlots) {
      this.equippedCharms.add(id);
      return true;
    }
    const first = this.equippedCharms.values().next().value;
    if (first) this.equippedCharms.delete(first);
    this.equippedCharms.add(id);
    return true;
  }

  setPosition(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.isDashing = false;
    this.isShadowDashing = false;
    this.dashTimer = 0;
    this.dashMomentumTimer = 0;
    this.isDiving = false;
    this.lastSafePos = { x, y };
    for (let i = 0; i < this.tailNodes.length; i++) {
      this.tailNodes[i].x = x - this.facing * i * 6;
      this.tailNodes[i].y = y - 14;
    }
    for (let i = 0; i < this.scarfNodes.length; i++) {
      this.scarfNodes[i].x = x - this.facing * i * 5;
      this.scarfNodes[i].y = y - 22;
    }
  }

  addSoul(amount) {
    const cap = this.shadeGhost ? 66 : this.maxSoul;
    this.soul = Math.min(cap, this.soul + amount);
  }

  get bodyRect() {
    return {
      x: this.x - this.w / 2,
      y: this.y - this.h,
      w: this.w,
      h: this.h,
    };
  }

  _triggerDash(moveDir, audio, vfx) {
    this._stopFocus(audio, false);
    const sharp = this.hasCharm('sharp_shadow');
    const hasShade = this.abilities.shadowDash;

    this.dashDir = moveDir !== 0 ? moveDir : this.facing;
    // Dashing while clinging to a wall always launches AWAY from it
    if (this.wallSlideDir !== 0 && !this.onGround) this.dashDir = -this.wallSlideDir;
    this.facing = this.dashDir;
    const dashSpeed = sharp ? 930 : hasShade ? 865 : 835;
    this.vx = this.dashDir * dashSpeed;
    this.vy = 0;
    this.dashTimer = sharp ? 0.185 : 0.165;
    this.dashCooldown = 0.31; // Snappy agile dash cadence!
    this.isDashing = true;
    this.isShadowDashing = hasShade;
    this.recoilTimer = 0; // Dash cancels knockback recoil immediately!
    this.dashJumpGraceTimer = 0.09;
    this.dashHitIds.clear();

    // Shade Cloak gives full 0.26s Void invulnerability; starting Swift Dash gives 0.14s nimble dodge i-frames!
    this.invulnTimer = Math.max(this.invulnTimer, hasShade ? 0.26 : 0.14);
    if (!this.onGround) this.canAirDash = false;

    this.squashX = 1.48;
    this.squashY = 0.64;

    audio.playShadowDash();
    if (hasShade) {
      vfx.spawnVoidTrail(this.x, this.y - 18, 12);
      vfx.spawnShockwave(this.x, this.y - 18, sharp ? 68 : 54, sharp ? '#e599ff' : '#c98cff', 0.2);
    } else {
      vfx.spawnBurst(this.x - this.dashDir * 12, this.y - 18, {
        count: 10,
        color: '#bfe8ff',
        speedMin: 60,
        speedMax: 210,
        gravity: 40,
        sizeMin: 2,
        sizeMax: 4.5,
        lifeMin: 0.14,
        lifeMax: 0.28,
        shape: 'spark',
      });
      vfx.spawnShockwave(this.x, this.y - 18, 46, '#bfe8ff', 0.16);
    }
  }

  update(dt, input, world, audio, vfx, enemies, boss) {
    this.animTime += dt;

    this.squashX += (1 - this.squashX) * Math.min(1, dt * 18);
    this.squashY += (1 - this.squashY) * Math.min(1, dt * 18);

    this.blinkTimer -= dt;
    if (this.blinkTimer < -0.11) {
      this.blinkTimer = 2.4 + Math.random() * 3.5;
    }

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    if (this.wallJumpLockTimer > 0) this.wallJumpLockTimer = Math.max(0, this.wallJumpLockTimer - dt);
    if (this.dashJumpGraceTimer > 0) this.dashJumpGraceTimer = Math.max(0, this.dashJumpGraceTimer - dt);
    if (this.dashMomentumTimer > 0) this.dashMomentumTimer = Math.max(0, this.dashMomentumTimer - dt);
    if (this.wallCoyoteTimer > 0) this.wallCoyoteTimer = Math.max(0, this.wallCoyoteTimer - dt);

    // Resting curled up on a warm bench
    if (this.restingOnBench) {
      if (
        Math.abs(input.axisX) > 0 ||
        input.consumeBuffer('jump') ||
        input.consumeBuffer('dash') ||
        input.consumeBuffer('attack')
      ) {
        this.restingOnBench = false;
        this.vy = -180;
        audio.playMeow('cute');
      } else {
        this.vx = 0;
        this.vy = 0;
        this._updateVerlet(dt);
        this._updateProjectiles(dt, world, audio, vfx, enemies, boss);
        return;
      }
    }

    // Active Void Meteor Dive spell
    if (this.isDiving) {
      this._updateVoidDive(dt, world, audio, vfx, enemies, boss);
      this._updateVerlet(dt);
      this._updateProjectiles(dt, world, audio, vfx, enemies, boss);
      return;
    }

    // Hurt knockback stun
    if (this.hurtStunTimer > 0) {
      this.hurtStunTimer -= dt;
      this._stopFocus(audio, false);
      this.vy += 1550 * dt;
      this._moveAndCollide(dt, world, audio, vfx);
      this._updateVerlet(dt);
      this._updateProjectiles(dt, world, audio, vfx, enemies, boss);
      return;
    }

    const moveDir = input.axisX;

    // Active Swift Dash / Shadow Dash state (with Dash-Jump & Dash-Attack Cancels!)
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      this.dashJumpGraceTimer = 0.09;
      const sharp = this.hasCharm('sharp_shadow');
      const hasShade = this.abilities.shadowDash;
      const dashSpeed = sharp ? 930 : hasShade ? 865 : 835;

      this.vx = this.dashDir * dashSpeed;
      this.vy = 0;

      if (hasShade) {
        vfx.spawnVoidTrail(this.x, this.y - this.h * 0.5, 2);
      }

      this.afterimageTimer -= dt;
      if (this.afterimageTimer <= 0) {
        this.afterimageTimer = 0.028;
        const ghostColor = sharp ? '#e599ff' : hasShade ? '#b88cff' : '#8ed8ff';
        vfx.spawnAfterimage(this.x, this.y, this.facing, ghostColor);
      }

      if (sharp) {
        this._checkSharpShadowHits(audio, vfx, enemies, boss);
      }

      // Dynamic Dash-Jump Cancel! Pressing Jump while dashing on ground launches a high-speed Sprint Leap!
      if ((this.onGround || this.coyoteTimer > 0) && input.consumeBuffer('jump')) {
        this.dashTimer = 0;
        this.isDashing = false;
        this.isShadowDashing = false;
        this.onGround = false;
        this.coyoteTimer = 0;
        this.vx = this.dashDir * 510;
        this.vy = -715;
        this.dashMomentumTimer = 0.26;
        this.squashX = 1.25;
        this.squashY = 1.22;
        audio.playJump(true);
        vfx.spawnAfterimage(this.x, this.y, this.dashDir, '#ffffff');
        vfx.spawnBurst(this.x, this.y, {
          count: 12,
          color: '#bfe8ff',
          speedMin: 80,
          speedMax: 240,
          angleMin: -Math.PI,
          angleMax: 0,
          gravity: 220,
          shape: 'spark',
        });
      } else if (this.dashTimer < 0.075 && this.attackCooldown <= 0 && input.consumeBuffer('attack')) {
        // Dash-Slash cancel in the second half of Dash!
        this.dashTimer = 0;
        this.isDashing = false;
        this.isShadowDashing = false;
        this.vx = this.dashDir * 390;
        this._startClawAttack(input, audio, vfx);
      } else if (this.dashTimer <= 0) {
        this.isDashing = false;
        this.isShadowDashing = false;
        this.vx = this.dashDir * 340;
      }

      this._moveAndCollide(dt, world, audio, vfx);
      this._updateActiveHitbox(dt, world, audio, vfx, enemies, boss);
      this._updateVerlet(dt);
      this._updateProjectiles(dt, world, audio, vfx, enemies, boss);
      return;
    }

    // Dash Trigger BEFORE horizontal clamping so Dash cancels Attack/Recoil instantaneously!
    if (this.abilities.dash && this.dashCooldown <= 0 && this.canAirDash && input.consumeBuffer('dash')) {
      this._triggerDash(moveDir, audio, vfx);
      this._moveAndCollide(dt, world, audio, vfx);
      this._updateActiveHitbox(dt, world, audio, vfx, enemies, boss);
      this._updateVerlet(dt);
      this._updateProjectiles(dt, world, audio, vfx, enemies, boss);
      return;
    }

    // Ultra-Dynamic Horizontal Movement (High speed + Instant turn-snap + Conserved Dash-Jump speed!)
    const baseMaxSpeed = 372;
    const maxSpeed = this.dashMomentumTimer > 0 && moveDir === this.facing ? 500 : baseMaxSpeed;

    if (this.recoilTimer > 0) {
      this.recoilTimer -= dt;
      this.vx = this.recoilVx;
    } else if (this.isFocusing) {
      this.vx *= Math.exp(-22 * dt);
    } else if (
      this.wallSlideDir !== 0 && !this.onGround && moveDir === -this.wallSlideDir && this.wallStickTimer > 0
    ) {
      // Sticky cling: pressing away from the wall gives a short window to input a wall jump
      this.wallStickTimer -= dt;
      this.vx = this.wallSlideDir * 30;
      this.facing = -this.wallSlideDir;
    } else if (this.wallJumpLockTimer <= 0) {
      if (moveDir !== 0) {
        const isReversing = this.vx !== 0 && Math.sign(this.vx) !== moveDir;
        this.facing = moveDir;
        const accel = this.onGround
          ? (isReversing ? 8200 : 4800)
          : (isReversing ? 6200 : 3600);
        this.vx += moveDir * accel * dt;
        if (Math.abs(this.vx) > maxSpeed) {
          this.vx += (moveDir * maxSpeed - this.vx) * Math.min(1, dt * 14);
        }
      } else {
        const decel = this.onGround ? 4800 : 2400;
        if (Math.abs(this.vx) <= decel * dt) {
          this.vx = 0;
        } else {
          this.vx -= Math.sign(this.vx) * decel * dt;
        }
      }
    }

    // Coyote timer
    if (this.onGround) {
      this.coyoteTimer = 0.12;
      this.canAirDash = true;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    // Gravity with Apex Hang-Time (floats slightly at peak of jump for surgical mid-air Pogo & platforming!)
    const nearApex = !this.onGround && Math.abs(this.vy) < 140;
    const gravity = nearApex ? 1080 : this.vy < 0 ? 1860 : 2220;
    this.vy += gravity * dt;
    if (this.vy > 960) this.vy = 960;

    if (this.wallSlideDir !== 0 && !this.onGround) {
      this.lastWallDir = this.wallSlideDir;
      this.wallCoyoteTimer = 0.13;
      this.canAirDash = true; // touching a wall refreshes the air dash
    } else if (this.onGround) {
      this.wallStickTimer = 0.16;
    }
    if (this.wallSlideDir === 0) this.wallStickTimer = 0.16;

    if (this.wallSlideDir !== 0 && !this.onGround && this.vy > 0) {
      // Grip control: hold toward wall = slow grip, hold down = fast slide
      const gripping = moveDir === this.wallSlideDir;
      const fastDrop = input.axisY > 0.5;
      const maxSlide = fastDrop ? 520 : gripping ? 85 : 150;
      if (this.vy > maxSlide) this.vy = fastDrop ? Math.min(this.vy, maxSlide) : Math.max(maxSlide, this.vy - 2600 * dt);
      if (Math.random() < 0.35) {
        vfx.spawnBurst(this.x + this.wallSlideDir * 14, this.y - 24, {
          count: 1,
          color: '#d8eeff',
          speedMin: 20,
          speedMax: 65,
          gravity: 180,
          sizeMin: 1.5,
          sizeMax: 3,
          lifeMin: 0.12,
          lifeMax: 0.25,
        });
      }
    }

    // Jump, Dash-Jump & Wall Jump
    if (input.consumeBuffer('jump')) {
      if (this.coyoteTimer > 0) {
        this._stopFocus(audio, false);
        const isDashJump = this.dashJumpGraceTimer > 0;
        this.vy = -735;
        if (isDashJump) {
          this.vx = this.facing * 495;
          this.dashMomentumTimer = 0.25;
          vfx.spawnAfterimage(this.x, this.y, this.facing, '#9ee8ff');
        }
        this.onGround = false;
        this.coyoteTimer = 0;
        this.squashX = 0.75;
        this.squashY = 1.3;
        audio.playJump(isDashJump);
        vfx.spawnBurst(this.x, this.y, {
          count: isDashJump ? 11 : 7,
          color: '#c4e0ff',
          speedMin: 50,
          speedMax: 165,
          angleMin: -Math.PI,
          angleMax: 0,
          gravity: 220,
          sizeMin: 2,
          sizeMax: 4.2,
          lifeMin: 0.18,
          lifeMax: 0.34,
        });
      } else if (this.abilities.wallClaw && (this.wallSlideDir !== 0 || this.wallCoyoteTimer > 0)) {
        this._stopFocus(audio, false);
        const wallDir = this.wallSlideDir !== 0 ? this.wallSlideDir : this.lastWallDir;
        const kickDir = -wallDir;
        // Holding toward the wall = steep "climb" kick (scale a single wall);
        // neutral/away = long horizontal leap.
        const climbing = moveDir === wallDir;
        this.facing = kickDir;
        this.vx = kickDir * (climbing ? 290 : 430);
        this.vy = climbing ? -740 : -690;
        this.wallJumpLockTimer = climbing ? 0.085 : 0.13;
        this.wallCoyoteTimer = 0;
        this.wallSlideDir = 0;
        this.canAirDash = true;
        this.squashX = 0.75;
        this.squashY = 1.3;
        audio.playJump(true);
        vfx.spawnAfterimage(this.x, this.y, kickDir, '#64f5d8');
        vfx.spawnBurst(this.x - kickDir * 14, this.y - 18, {
          count: 10,
          color: '#88f5e2',
          speedMin: 80,
          speedMax: 220,
          gravity: 240,
          sizeMin: 2,
          sizeMax: 4.5,
          lifeMin: 0.18,
          lifeMax: 0.35,
        });
      } else {
        input.buffers.jump = 0.085;
      }
    }

    if (this.noJumpCutTimer > 0) this.noJumpCutTimer -= dt;
    if (!input.jumpHeld && this.vy < -220 && !(this.noJumpCutTimer > 0)) {
      this.vy *= 0.52;
    }

    // 4-Directional Fast Claw Attack
    if (this.attackCooldown <= 0 && input.consumeBuffer('attack')) {
      this._stopFocus(audio, false);
      this._startClawAttack(input, audio, vfx);
    }

    // Purr Focus, Shade Panther & Void Meteor Dive
    this._handleFocusAndSpell(dt, input, audio, vfx);

    // Move & Collide
    const wasOnGround = this.onGround;
    const prevVy = this.vy;
    this._moveAndCollide(dt, world, audio, vfx);

    if (!wasOnGround && this.onGround && prevVy > 180) {
      this.squashX = 1.24;
      this.squashY = 0.78;
      audio.playLand();
      vfx.spawnBurst(this.x, this.y, {
        count: 6,
        color: world.room.hasPuddles ? '#9ee0ff' : '#9db4d4',
        speedMin: 30,
        speedMax: 115,
        angleMin: -Math.PI,
        angleMax: 0,
        gravity: 250,
        sizeMin: 1.8,
        sizeMax: 3.5,
      });
    }

    if (this.onGround && !this._isNearHazard(world)) {
      this.lastSafePos.x = this.x;
      this.lastSafePos.y = this.y;
    }

    if (this.onGround && Math.abs(this.vx) > 90) {
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        this.stepTimer = 0.18;
        audio.playStep(world.room.hasPuddles);
      }
    }

    this._checkSpikesAndMushrooms(world, audio, vfx);
    this._updateActiveHitbox(dt, world, audio, vfx, enemies, boss);
    this._updateProjectiles(dt, world, audio, vfx, enemies, boss);
    this._updateVerlet(dt);
  }

  _checkSharpShadowHits(audio, vfx, enemies, boss) {
    const r = { x: this.x - 30, y: this.y - this.h - 4, w: 60, h: this.h + 8 };
    for (const enemy of enemies) {
      if (enemy.dead || this.dashHitIds.has(enemy.uid)) continue;
      if (this._rectsOverlap(r, enemy.rect)) {
        this.dashHitIds.add(enemy.uid);
        const res = enemy.takeHit(16, this.dashDir > 0 ? 'right' : 'left', this.x, audio, vfx, true);
        if (res === 'killed') this.lunarShards += enemy.shardReward || 5;
        vfx.spawnSlashArc(enemy.x, enemy.y - 20, this.dashDir > 0 ? 'right' : 'left', true, '#e599ff');
      }
    }
    if (boss && boss.active && !boss.defeated && !this.dashHitIds.has('boss')) {
      if (this._rectsOverlap(r, boss.rect)) {
        this.dashHitIds.add('boss');
        boss.takeHit(16, this.x, audio, vfx);
        vfx.spawnSlashArc(boss.x, boss.y - 45, this.dashDir > 0 ? 'right' : 'left', true, '#e599ff');
      }
    }
  }

  _startVoidDive(audio, vfx) {
    this._stopFocus(audio, false);
    this.soul -= 33;
    this.isDiving = true;
    this.diveWindupTimer = 0.14;
    this.vx = 0;
    this.vy = -120;
    this.invulnTimer = Math.max(this.invulnTimer, 0.85);
    audio.playShadeSpell();
    vfx.spawnShockwave(this.x, this.y - 20, 64, '#d88cff', 0.2);
  }

  _updateVoidDive(dt, world, audio, vfx, enemies, boss) {
    if (this.diveWindupTimer > 0) {
      this.diveWindupTimer -= dt;
      this.vy = -80;
      vfx.spawnVoidTrail(this.x, this.y - 20, 2);
      return;
    }

    this.vx = 0;
    this.vy = 1240;
    vfx.spawnVoidTrail(this.x, this.y - 24, 3);
    vfx.spawnAfterimage(this.x, this.y, this.facing, '#d88cff');

    this._moveAndCollide(dt, world, audio, vfx);

    if (this.onGround) {
      this.isDiving = false;
      this.invulnTimer = Math.max(this.invulnTimer, 0.35);
      this.squashX = 1.45;
      this.squashY = 0.62;

      audio.playDiveImpact();
      vfx.triggerHitStop(0.09);
      vfx.shake(14, 0.34, 0, 1);
      vfx.flashScreen(0.36, '#e8c4ff');
      vfx.spawnShockwave(this.x, this.y - 10, 175, '#ffffff', 0.35);
      vfx.spawnShockwave(this.x, this.y - 10, 130, '#d88cff', 0.28);
      vfx.spawnBurst(this.x, this.y - 8, {
        count: 32,
        color: '#e5a8ff',
        speedMin: 120,
        speedMax: 460,
        angleMin: -Math.PI,
        angleMax: 0,
        gravity: 340,
        sizeMin: 3,
        sizeMax: 6.5,
      });

      const blastRect = { x: this.x - 155, y: this.y - 125, w: 310, h: 135 };
      for (const enemy of enemies) {
        if (enemy.dead) continue;
        if (this._rectsOverlap(blastRect, enemy.rect)) {
          const res = enemy.takeHit(36, 'down', this.x, audio, vfx, true);
          if (res === 'killed') this.lunarShards += enemy.shardReward || 5;
        }
      }
      if (boss && boss.active && !boss.defeated && this._rectsOverlap(blastRect, boss.rect)) {
        boss.takeHit(36, this.x, audio, vfx);
      }
    }
  }

  _handleFocusAndSpell(dt, input, audio, vfx) {
    const healTargetTime = this.hasCharm('purr_charm') ? 0.48 : 0.74;

    if (input.justPressed('KeyQ') && this.soul >= 33) {
      if (!this.onGround && input.axisY > 0) {
        this._startVoidDive(audio, vfx);
      } else {
        this._castShadePanther(audio, vfx);
      }
      return;
    }

    if (input.focusHeld) {
      this.focusKeyHoldTime += dt;

      if (!this.onGround && input.axisY > 0 && this.soul >= 33 && this.focusKeyHoldTime < 0.12) {
        this.focusKeyHoldTime = 0;
        this._startVoidDive(audio, vfx);
        return;
      }

      if (this.onGround && this.soul >= 33 && this.hp < this.maxHp && this.focusKeyHoldTime > 0.14) {
        if (!this.isFocusing) {
          this.isFocusing = true;
          this.focusTimer = 0;
          audio.startPurr();
        }
        this.focusTimer += dt;

        if (Math.random() < 0.65) {
          const ang = Math.random() * Math.PI * 2;
          const dist = 26 + Math.random() * 20;
          vfx.spawnBurst(this.x + Math.cos(ang) * dist, this.y - 18 + Math.sin(ang) * dist * 0.6, {
            count: 1,
            color: this.hasCharm('purr_charm') ? '#ffe49e' : '#ffffff',
            speedMin: 15,
            speedMax: 45,
            angleMin: -Math.PI * 0.7,
            angleMax: -Math.PI * 0.3,
            gravity: -90,
            sizeMin: 2,
            sizeMax: 4.5,
            lifeMin: 0.25,
            lifeMax: 0.5,
          });
        }

        if (this.focusTimer >= healTargetTime) {
          this.soul = Math.max(0, this.soul - 33);
          this.hp = Math.min(this.maxHp, this.hp + 1);
          this.focusTimer = 0;
          this.squashX = 1.3;
          this.squashY = 0.75;
          audio.stopPurr(true);
          vfx.flashScreen(0.28, '#ffffff');
          vfx.spawnShockwave(
            this.x,
            this.y - 20,
            this.hasCharm('purr_charm') ? 145 : 95,
            this.hasCharm('purr_charm') ? '#ffdf8e' : '#ffffff',
            0.32
          );
          vfx.spawnBurst(this.x, this.y - 20, {
            count: 22,
            color: '#ffffff',
            speedMin: 90,
            speedMax: 290,
            gravity: 60,
            sizeMin: 2.5,
            sizeMax: 5.5,
            lifeMin: 0.3,
            lifeMax: 0.65,
          });
          this.isFocusing = false;
        }
      } else if (!this.onGround || this.hp >= this.maxHp || this.soul < 33) {
        this._stopFocus(audio, false);
      }
    } else {
      if (this.focusKeyHoldTime > 0 && this.focusKeyHoldTime < 0.24 && this.soul >= 33) {
        if (!this.onGround && input.axisY > 0) {
          this._startVoidDive(audio, vfx);
        } else {
          this._castShadePanther(audio, vfx);
        }
      }
      this.focusKeyHoldTime = 0;
      this._stopFocus(audio, false);
    }
  }

  _stopFocus(audio, completed = false) {
    if (this.isFocusing) {
      this.isFocusing = false;
      this.focusTimer = 0;
      audio.stopPurr(completed);
    }
  }

  _castShadePanther(audio, vfx) {
    this._stopFocus(audio, false);
    this.soul -= 33;
    this.recoilTimer = 0.08;
    this.recoilVx = -this.facing * 230;
    if (!this.onGround && this.vy > 0) this.vy = 0;

    audio.playShadeSpell();
    vfx.shake(7, 0.16, -this.facing, 0);
    vfx.spawnShockwave(this.x + this.facing * 24, this.y - 20, 72, '#d896ff', 0.22);
    vfx.spawnVoidTrail(this.x + this.facing * 20, this.y - 20, 14);

    this.projectiles.push({
      x: this.x + this.facing * 26,
      y: this.y - 22,
      vx: this.facing * 940,
      w: 88,
      h: 42,
      facing: this.facing,
      damage: 28,
      life: 0.85,
      hitIds: new Set(),
    });
  }

  _startClawAttack(input, audio, vfx) {
    this.attackCooldown = 0.185; // Fast agile feline claw slashes!
    this.comboStep = (this.comboStep + 1) % 3;

    const isLong = this.hasCharm('long_claw');
    const reachScale = isLong ? 1.28 : 1.0;

    const ay = input.axisY;
    let dir = this.facing > 0 ? 'right' : 'left';
    if (ay < 0) {
      dir = 'up';
    } else if (ay > 0 && !this.onGround) {
      dir = 'down';
    }

    const baseW = Math.round(92 * reachScale);
    const baseH = Math.round(58 * reachScale);
    let hx = this.x;
    let hy = this.y - this.h * 0.5;
    let hw = baseW;
    let hh = baseH;

    if (dir === 'right') {
      hx = this.x + 6;
      hy = this.y - this.h - 10;
    } else if (dir === 'left') {
      hx = this.x - 6 - hw;
      hy = this.y - this.h - 10;
    } else if (dir === 'up') {
      hw = Math.round(86 * reachScale);
      hh = Math.round(80 * reachScale);
      hx = this.x - hw / 2;
      hy = this.y - this.h - hh + 6;
    } else if (dir === 'down') {
      hw = Math.round(94 * reachScale);
      hh = Math.round(82 * reachScale);
      hx = this.x - hw / 2;
      hy = this.y - 10;
    }

    this.activeHitbox = {
      dir,
      x: hx,
      y: hy,
      w: hw,
      h: hh,
      timer: 0.11,
      damage: 10,
      pogoTriggered: false,
      hitIds: new Set(),
    };

    const arcX = dir === 'right' ? this.x + 32 : dir === 'left' ? this.x - 32 : this.x;
    const arcY = dir === 'up' ? this.y - 54 : dir === 'down' ? this.y + 8 : this.y - 20;

    audio.playClawSlash(dir, this.comboStep);
    vfx.spawnSlashArc(arcX, arcY, dir, isLong, isLong ? '#9ee8ff' : '#ffffff', this.comboStep);
  }

  _triggerPogoBounce(audio, vfx, impactX, impactY, boost = -640, clang = false) {
    if (this.activeHitbox) this.activeHitbox.pogoTriggered = true;
    this.vy = boost;
    this.canAirDash = true; // Pogo resets air-dash immediately!
    this.squashX = 0.78;
    this.squashY = 1.26;
    if (clang) {
      audio.playMetallicClang(1.05);
    }
    vfx.spawnPogoSparks(impactX, impactY);
    vfx.shake(4.5, 0.1, 0, -1);
  }

  _updateActiveHitbox(dt, world, audio, vfx, enemies, boss) {
    const hb = this.activeHitbox;
    if (!hb) return;

    hb.timer -= dt;
    if (hb.dir === 'right') {
      hb.x = this.x + 6;
      hb.y = this.y - this.h - 10;
    } else if (hb.dir === 'left') {
      hb.x = this.x - 6 - hb.w;
      hb.y = this.y - this.h - 10;
    } else if (hb.dir === 'up') {
      hb.x = this.x - hb.w / 2;
      hb.y = this.y - this.h - hb.h + 6;
    } else if (hb.dir === 'down') {
      hb.x = this.x - hb.w / 2;
      hb.y = this.y - 10;
    }

    const room = world.room;
    const soulGain = this.hasCharm('soul_milk') ? 21 : 14;

    if (hb.dir === 'down' && !hb.pogoTriggered && room.spikes) {
      for (const sp of room.spikes) {
        if (this._rectsOverlap(hb, sp)) {
          this._triggerPogoBounce(audio, vfx, this.x, sp.y, -645, true);
          break;
        }
      }
    }

    if (!hb.hitIds.has('shroom') && room.bouncyMushrooms) {
      for (const m of room.bouncyMushrooms) {
        const mr = { x: m.x - m.r, y: m.y - m.r, w: m.r * 2, h: m.r * 1.4 };
        if (this._rectsOverlap(hb, mr)) {
          hb.hitIds.add('shroom');
          m.squish = 0.35;
          if (hb.dir === 'down') {
            this._triggerPogoBounce(audio, vfx, m.x, m.y - m.r * 0.5, -800, false);
            audio.playJump(true);
          }
          break;
        }
      }
    }

    if (this.shadeGhost && this.shadeGhost.roomId === world.currentRoomId && !hb.hitIds.has('shade')) {
      const sr = { x: this.shadeGhost.x - 22, y: this.shadeGhost.y - 44, w: 44, h: 44 };
      if (this._rectsOverlap(hb, sr)) {
        hb.hitIds.add('shade');
        this.lunarShards += this.shadeGhost.shards;
        const gx = this.shadeGhost.x;
        const gy = this.shadeGhost.y - 20;
        this.shadeGhost = null;
        this.soul = this.maxSoul;
        audio.playRelicUnlock();
        vfx.triggerHitStop(0.08);
        vfx.flashScreen(0.35, '#d8ebff');
        vfx.spawnShockwave(gx, gy, 120, '#ffffff', 0.35);
        vfx.spawnVoidTrail(gx, gy, 24);
        vfx.spawnFloatingText(gx, gy - 20, 'ТЕНЬ ВОЗВРАЩЕНА!', '#ffffff');
        if (hb.dir === 'down') this._triggerPogoBounce(audio, vfx, gx, gy, -635, false);
      }
    }

    for (let i = world.activeProps.length - 1; i >= 0; i--) {
      const prop = world.activeProps[i];
      if (hb.hitIds.has(prop.id)) continue;
      const pr = { x: prop.x - 24, y: prop.y - 48, w: 48, h: 48 };
      if (this._rectsOverlap(hb, pr)) {
        hb.hitIds.add(prop.id);
        prop.hp -= 1;
        prop.hitFlash = 0.15;
        audio.playMetallicClang(1.35);
        vfx.spawnBurst(prop.x, prop.y - 22, {
          count: 12,
          color: prop.type === 'charm' ? '#ffe08c' : prop.type === 'mask_shard' ? '#ffffff' : '#8ce8ff',
          speedMin: 80,
          speedMax: 240,
          shape: 'shard',
        });

        if (prop.hp <= 0) {
          world.collectedItems.add(prop.id);
          world.activeProps.splice(i, 1);
          if (prop.type === 'mask_shard') {
            this.maxHp += 1;
            this.hp = this.maxHp;
            audio.playRelicUnlock();
            vfx.triggerHitStop(0.1);
            vfx.flashScreen(0.4, '#ffffff');
            vfx.spawnShockwave(prop.x, prop.y - 24, 130, '#ffffff', 0.4);
            vfx.spawnFloatingText(prop.x, prop.y - 40, '+1 МАСКА ЖИЗНИ!', '#ffffff');
          } else if (prop.type === 'charm') {
            this.unlockedCharms.add(prop.charmId);
            if (this.equippedCharms.size < this.maxCharmSlots) {
              this.equippedCharms.add(prop.charmId);
            }
            const cDef = CHARM_DEFS.find((c) => c.id === prop.charmId);
            audio.playRelicUnlock();
            vfx.triggerHitStop(0.09);
            vfx.flashScreen(0.35, cDef?.color || '#ffe08c');
            vfx.spawnShockwave(prop.x, prop.y - 24, 130, cDef?.color || '#ffe08c', 0.38);
            vfx.spawnFloatingText(prop.x, prop.y - 42, `АМУЛЕТ: ${cDef?.name || 'НОВЫЙ'}!`, '#ffe9a8');
          } else {
            this.lunarShards += prop.shards || 10;
            vfx.spawnFloatingText(prop.x, prop.y - 30, `+${prop.shards || 10} ✦`, '#9ee8ff');
          }
        }
      }
    }

    if (room.shortcutGates) {
      for (const gate of room.shortcutGates) {
        if (world.collectedItems.has(gate.id)) continue;
        const lr = { x: gate.leverX - 24, y: gate.leverY - 48, w: 48, h: 48 };
        if (this._rectsOverlap(hb, lr)) {
          world.collectedItems.add(gate.id);
          audio.playMetallicClang(0.8);
          vfx.shake(8, 0.25);
          vfx.spawnFloatingText(gate.leverX, gate.leverY - 54, 'КОРОТКИЙ ПУТЬ ОТКРЫТ!', '#ffd88a');
        }
      }
    }

    for (const enemy of enemies) {
      if (enemy.dead) continue;

      if (enemy.projectiles) {
        for (let pIdx = enemy.projectiles.length - 1; pIdx >= 0; pIdx--) {
          const ep = enemy.projectiles[pIdx];
          const epr = { x: ep.x - ep.r, y: ep.y - ep.r, w: ep.r * 2, h: ep.r * 2 };
          if (this._rectsOverlap(hb, epr)) {
            enemy.projectiles.splice(pIdx, 1);
            audio.playMetallicClang(1.3);
            vfx.spawnPogoSparks(ep.x, ep.y);
            if (hb.dir === 'down') this._triggerPogoBounce(audio, vfx, ep.x, ep.y, -620, false);
          }
        }
      }

      if (hb.hitIds.has(enemy.uid)) continue;
      if (this._rectsOverlap(hb, enemy.rect)) {
        hb.hitIds.add(enemy.uid);

        if (enemy.type === 'shield_guard' && enemy.state === 'lunge') {
          this.invulnTimer = Math.max(this.invulnTimer, 0.32);
          this.addSoul(18);
          audio.playMetallicClang(1.45);
          vfx.triggerHitStop(0.085);
          vfx.flashScreen(0.28, '#ffffff');
          vfx.spawnPogoSparks((this.x + enemy.x) * 0.5, enemy.y - 26);
          vfx.spawnFloatingText(this.x, this.y - 52, 'ПАРИРОВАНИЕ!', '#ffffff');
          enemy.state = 'recover';
          enemy.stateTimer = 0.9;
          if (hb.dir === 'down') this._triggerPogoBounce(audio, vfx, enemy.x, enemy.y - enemy.h, -645, false);
          continue;
        }

        const result = enemy.takeHit(hb.damage, hb.dir, this.x, audio, vfx);

        if (result === 'blocked') {
          audio.playMetallicClang(0.92);
          vfx.triggerHitStop(0.045);
          vfx.spawnPogoSparks((this.x + enemy.x) * 0.5, enemy.y - 24);
          if (hb.dir === 'down') {
            this._triggerPogoBounce(audio, vfx, enemy.x, enemy.y - enemy.h, -640, false);
          } else {
            this.recoilTimer = 0.09;
            this.recoilVx = hb.dir === 'right' ? -270 : 270;
          }
        } else {
          this.addSoul(soulGain);
          if (result === 'killed') {
            this.lunarShards += enemy.shardReward || 5;
          }
          vfx.triggerHitStop(result === 'killed' ? 0.06 : 0.038);
          vfx.shake(5.5, 0.12, hb.dir === 'right' ? 1 : hb.dir === 'left' ? -1 : 0, hb.dir === 'down' ? -1 : 0);

          if (hb.dir === 'down') {
            this._triggerPogoBounce(audio, vfx, enemy.x, enemy.y - enemy.h, -645, false);
          } else if (hb.dir === 'left' || hb.dir === 'right') {
            this.recoilTimer = 0.065;
            this.recoilVx = hb.dir === 'right' ? -185 : 185;
          }
        }
      }
    }

    if (boss && boss.active && !boss.defeated) {
      for (let i = boss.projectiles.length - 1; i >= 0; i--) {
        const bp = boss.projectiles[i];
        const bpr = { x: bp.x - 14, y: bp.y - 14, w: 28, h: 28 };
        if (bp.parryable && this._rectsOverlap(hb, bpr)) {
          boss.projectiles.splice(i, 1);
          audio.playMetallicClang(1.25);
          vfx.spawnPogoSparks(bp.x, bp.y);
          if (hb.dir === 'down') this._triggerPogoBounce(audio, vfx, bp.x, bp.y, -635, false);
        }
      }

      if (!hb.hitIds.has('boss') && this._rectsOverlap(hb, boss.rect)) {
        hb.hitIds.add('boss');

        if (boss.state === 'dash') {
          this.invulnTimer = Math.max(this.invulnTimer, 0.3);
          audio.playMetallicClang(1.5);
          vfx.triggerHitStop(0.08);
          vfx.flashScreen(0.25, '#ffffff');
          vfx.spawnPogoSparks((this.x + boss.x) * 0.5, boss.y - 44);
          vfx.spawnFloatingText(this.x, this.y - 54, 'ПАРИРОВАНИЕ!', '#ffffff');
        }

        boss.takeHit(hb.damage, this.x, audio, vfx);
        this.addSoul(this.hasCharm('soul_milk') ? 18 : 12);
        vfx.triggerHitStop(0.042);
        vfx.shake(6, 0.13);

        if (hb.dir === 'down') {
          this._triggerPogoBounce(audio, vfx, boss.x, boss.y - boss.h * 0.8, -650, false);
        } else if (hb.dir === 'left' || hb.dir === 'right') {
          this.recoilTimer = 0.065;
          this.recoilVx = hb.dir === 'right' ? -195 : 195;
        }
      }
    }

    if (hb.timer <= 0) {
      this.activeHitbox = null;
    }
  }

  _updateProjectiles(dt, world, audio, vfx, enemies, boss) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.life -= dt;
      vfx.spawnVoidTrail(p.x - p.facing * 20, p.y, 2);

      const pr = { x: p.x - p.w / 2, y: p.y - p.h / 2, w: p.w, h: p.h };

      for (const enemy of enemies) {
        if (enemy.dead || p.hitIds.has(enemy.uid)) continue;
        if (this._rectsOverlap(pr, enemy.rect)) {
          p.hitIds.add(enemy.uid);
          const res = enemy.takeHit(p.damage, p.facing > 0 ? 'right' : 'left', p.x, audio, vfx, true);
          if (res === 'killed') this.lunarShards += enemy.shardReward || 5;
          vfx.triggerHitStop(0.05);
          vfx.shake(7, 0.15);
        }
      }

      if (boss && boss.active && !boss.defeated && !p.hitIds.has('boss')) {
        if (this._rectsOverlap(pr, boss.rect)) {
          p.hitIds.add('boss');
          boss.takeHit(p.damage, p.x, audio, vfx);
          vfx.triggerHitStop(0.055);
          vfx.shake(8, 0.18);
        }
      }

      if (p.life <= 0 || p.x < -100 || p.x > world.room.width + 100) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  _moveAndCollide(dt, world, audio, vfx) {
    const solids = world.getSolidColliders(this.isShadowDashing);

    this.x += this.vx * dt;
    this.wallSlideDir = 0;

    let rect = this.bodyRect;
    for (const s of solids) {
      if (this._rectsOverlap(rect, s)) {
        // Ledge assist: if only the feet clip a ledge top, pop up onto it instead of stopping
        const footClip = this.y - s.y;
        const ledgeLimit = this.onGround ? 10 : 20;
        if (footClip > 0 && footClip <= ledgeLimit && this.vy >= -260 && this.vx !== 0) {
          const lifted = { x: rect.x, y: s.y - this.h, w: rect.w, h: this.h };
          if (!solids.some((o) => o !== s && this._rectsOverlap(lifted, o))) {
            this.y = s.y;
            if (this.vy > 0) this.vy = 0;
            rect = this.bodyRect;
            continue;
          }
        }
        if (this.vx > 0) {
          this.x = s.x - this.w / 2;
          if (this.abilities.wallClaw && !this.onGround && s.h > 60) this.wallSlideDir = 1;
        } else if (this.vx < 0) {
          this.x = s.x + s.w + this.w / 2;
          if (this.abilities.wallClaw && !this.onGround && s.h > 60) this.wallSlideDir = -1;
        }
        this.vx = 0;
        rect = this.bodyRect;
      }
    }

    if (this.abilities.wallClaw && !this.onGround && this.wallSlideDir === 0) {
      const leftProbe = { x: this.x - this.w / 2 - 3, y: this.y - this.h + 6, w: 3, h: this.h - 12 };
      const rightProbe = { x: this.x + this.w / 2, y: this.y - this.h + 6, w: 3, h: this.h - 12 };
      for (const s of solids) {
        if (s.h <= 60) continue;
        if (this._rectsOverlap(leftProbe, s)) this.wallSlideDir = -1;
        else if (this._rectsOverlap(rightProbe, s)) this.wallSlideDir = 1;
      }
    }

    this.y += this.vy * dt;
    this.onGround = false;
    rect = this.bodyRect;

    for (const s of solids) {
      if (this._rectsOverlap(rect, s)) {
        if (this.vy >= 0) {
          this.y = s.y;
          this.vy = 0;
          this.onGround = true;
        } else if (this.vy < 0) {
          // Corner correction: barely clipping a ceiling edge nudges you around it
          const overlapL = rect.x + rect.w - s.x;
          const overlapR = s.x + s.w - rect.x;
          const nudge = overlapL < overlapR ? -overlapL : overlapR;
          if (Math.abs(nudge) <= 12) {
            const shifted = { x: rect.x + nudge, y: rect.y, w: rect.w, h: rect.h };
            if (!solids.some((o) => this._rectsOverlap(shifted, o))) {
              this.x += nudge;
              rect = this.bodyRect;
              continue;
            }
          }
          this.y = s.y + s.h + this.h;
          this.vy = 0;
        }
        rect = this.bodyRect;
      }
    }

    // Keep ground contact locked when gliding horizontally at vy === 0 (e.g. during ground Dash!)
    if (!this.onGround && this.vy === 0) {
      const footProbe = { x: this.x - this.w / 2 + 2, y: this.y, w: this.w - 4, h: 2 };
      for (const s of solids) {
        if (this._rectsOverlap(footProbe, s)) {
          this.onGround = true;
          break;
        }
      }
    }
  }

  _checkSpikesAndMushrooms(world, audio, vfx) {
    const room = world.room;
    const rect = this.bodyRect;

    if (room.bouncyMushrooms) {
      for (const m of room.bouncyMushrooms) {
        if (m.squish > 0) m.squish = Math.max(0, m.squish - 0.02);
        const dx = Math.abs(this.x - m.x);
        if (dx < m.r + 10 && this.vy > 0 && this.y >= m.y - m.r && this.y <= m.y + 12) {
          this.isDiving = false;
          this.vy = -850;
          this.noJumpCutTimer = 0.32; // mushroom launches are full-height even if Jump isn't held
          this.canAirDash = true;
          m.squish = 0.35;
          this.squashX = 0.78;
          this.squashY = 1.26;
          audio.playJump(true);
          vfx.spawnBurst(m.x, m.y - m.r * 0.5, {
            count: 14,
            color: '#64f5d8',
            speedMin: 60,
            speedMax: 210,
            gravity: 160,
          });
        }
      }
    }

    if (room.spikes && this.invulnTimer <= 0) {
      for (const sp of room.spikes) {
        const fairSpike = { x: sp.x + 6, y: sp.y + 6, w: sp.w - 12, h: sp.h - 6 };
        if (this._rectsOverlap(rect, fairSpike)) {
          this.takeDamage(1, sp.x + sp.w / 2, audio, vfx, true, sp);
          break;
        }
      }
    }
  }

  _isNearHazard(world) {
    const room = world.room;
    if (!room.spikes) return false;
    for (const sp of room.spikes) {
      if (this.x > sp.x - 28 && this.x < sp.x + sp.w + 28 && Math.abs(this.y - sp.y) < 70) {
        return true;
      }
    }
    return false;
  }

  takeDamage(amount, sourceX, audio, vfx, isSpikeHazard = false, spikeObj = null) {
    if (this.invulnTimer > 0 || this.isShadowDashing || this.isDiving) return false;

    this._stopFocus(audio, false);
    this.restingOnBench = false;
    this.isDashing = false;
    this.dashTimer = 0;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = 1.35;
    this.hurtStunTimer = 0.16;

    const pushDir = this.x >= sourceX ? 1 : -1;
    this.vx = pushDir * 320;
    this.vy = -380;

    audio.playMeow('hurt');
    vfx.triggerHitStop(0.1);
    vfx.shake(12, 0.28);
    vfx.flashScreen(0.38, '#ff4d6d');

    vfx.spawnVoidTrail(this.x, this.y - 20, 18);
    vfx.spawnBurst(this.x, this.y - 24, {
      count: 14,
      color: '#ffffff',
      speedMin: 120,
      speedMax: 350,
      shape: 'shard',
    });

    if (isSpikeHazard && this.hp > 0) {
      const sx = spikeObj?.safeX ?? this.lastSafePos.x;
      const sy = spikeObj?.safeY ?? this.lastSafePos.y;
      this.setPosition(sx, sy);
      vfx.flashScreen(0.45, '#05070d');
    }

    return true;
  }

  _updateVerlet(dt) {
    const sway = Math.sin(this.animTime * 5.6) * 5;
    this.tailNodes[0].x = this.x - this.facing * 8;
    this.tailNodes[0].y = this.y - (this.restingOnBench ? 8 : 13);

    for (let i = 1; i < this.tailNodes.length; i++) {
      const prev = this.tailNodes[i - 1];
      const cur = this.tailNodes[i];
      cur.x += (-this.facing * 32) * dt;
      cur.y += (-38 + sway * (i * 0.35)) * dt;

      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      const dist = Math.hypot(dx, dy) || 0.001;
      const segLen = 5.5;
      if (dist > segLen) {
        cur.x = prev.x + (dx / dist) * segLen;
        cur.y = prev.y + (dy / dist) * segLen;
      }
    }

    this.scarfNodes[0].x = this.x - this.facing * 3;
    this.scarfNodes[0].y = this.y - (this.restingOnBench ? 12 : 21);

    for (let i = 1; i < this.scarfNodes.length; i++) {
      const prev = this.scarfNodes[i - 1];
      const cur = this.scarfNodes[i];

      const windX = -this.facing * (42 + Math.abs(this.vx) * 0.32);
      const gravityY = 46 + Math.sin(this.animTime * 9 + i) * 15;
      cur.x += windX * dt;
      cur.y += gravityY * dt;

      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      const dist = Math.hypot(dx, dy) || 0.001;
      const segLen = 5.2;
      if (dist > segLen) {
        cur.x = prev.x + (dx / dist) * segLen;
        cur.y = prev.y + (dy / dist) * segLen;
      }
    }
  }

  _rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  draw(ctx, cam) {
    if (this.shadeGhost) {
      this._drawShadeGhost(ctx, cam);
    }

    for (const p of this.projectiles) {
      this._drawShadePanther(ctx, cam, p);
    }

    if (this.invulnTimer > 0 && !this.isDashing && !this.isDiving && Math.floor(this.invulnTimer * 18) % 2 === 0) {
      ctx.save();
      ctx.globalAlpha = 0.45;
      this._drawCatCharacter(ctx, cam);
      ctx.restore();
      return;
    }

    this._drawCatCharacter(ctx, cam);
  }

  _drawCatCharacter(ctx, cam) {
    const sx = this.x - cam.x;
    const sy = this.y - cam.y;

    ctx.save();

    if (this.isDiving) {
      ctx.translate(sx, sy - 20);
      const g = ctx.createRadialGradient(0, 6, 4, 0, -10, 42);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, '#d88cff');
      g.addColorStop(1, 'rgba(10, 6, 20, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, -6, 28, 48, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#05070e';
      ctx.beginPath();
      ctx.ellipse(0, 2, 13, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    // Sleek Dash Streak (Silver-Azure Wind Cloak at start, Violet-Black Void Smoke once Shade Cloak acquired!)
    if (this.isDashing) {
      const sharp = this.hasCharm('sharp_shadow');
      const hasShade = this.abilities.shadowDash;
      ctx.translate(sx, sy - 18);
      ctx.scale(this.facing, 1);

      ctx.fillStyle = '#050811';
      ctx.strokeStyle = sharp ? '#ffb8ff' : hasShade ? '#c98cff' : '#9ee8ff';
      ctx.lineWidth = sharp ? 3 : 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, sharp ? 42 : 36, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Streaming wind/void lines behind cat
      ctx.strokeStyle = hasShade ? 'rgba(216, 140, 255, 0.7)' : 'rgba(215, 242, 255, 0.8)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-48, -6);
      ctx.lineTo(-14, -6);
      ctx.moveTo(-54, 4);
      ctx.lineTo(-18, 4);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(18, -2, 6.5, 3, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    // 1. Verlet Tail
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < this.tailNodes.length - 1; i++) {
      const a = this.tailNodes[i];
      const b = this.tailNodes[i + 1];
      ctx.strokeStyle = '#060810';
      ctx.lineWidth = Math.max(2.5, 6.8 - i * 0.7);
      ctx.beginPath();
      ctx.moveTo(a.x - cam.x, a.y - cam.y);
      ctx.lineTo(b.x - cam.x, b.y - cam.y);
      ctx.stroke();
    }

    // 2. Flowing Pale Scarf
    ctx.strokeStyle = '#dfe9f8';
    for (let i = 0; i < this.scarfNodes.length - 1; i++) {
      const a = this.scarfNodes[i];
      const b = this.scarfNodes[i + 1];
      ctx.lineWidth = Math.max(2, 7.5 - i * 0.9);
      ctx.beginPath();
      ctx.moveTo(a.x - cam.x, a.y - cam.y);
      ctx.lineTo(b.x - cam.x, b.y - cam.y);
      ctx.stroke();
    }

    ctx.translate(sx, sy);
    ctx.scale(this.facing * this.squashX, this.squashY);

    if (this.restingOnBench) {
      ctx.fillStyle = '#060810';
      ctx.strokeStyle = '#25324d';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, -10, 17, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e6eefc';
      ctx.beginPath();
      ctx.ellipse(4, -12, 8, 4, 0.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#060810';
      ctx.beginPath();
      ctx.arc(9, -15, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(4, -21);
      ctx.lineTo(6, -31);
      ctx.lineTo(11, -22);
      ctx.moveTo(11, -22);
      ctx.lineTo(16, -30);
      ctx.lineTo(17, -19);
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(12, -14, 3, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();

      ctx.restore();
      return;
    }

    const runCycle = Math.abs(this.vx) > 35 && this.onGround ? Math.sin(this.animTime * 23) : 0;
    const breath = Math.sin(this.animTime * 3.5) * 0.8;

    ctx.strokeStyle = '#060810';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(-4, -11);
    ctx.lineTo(-4 + runCycle * 6.5, -1);
    ctx.moveTo(5, -11);
    ctx.lineTo(5 - runCycle * 6.5, -1);
    ctx.stroke();

    ctx.fillStyle = '#060810';
    ctx.beginPath();
    ctx.ellipse(0, -15, 9, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e2ecfc';
    ctx.strokeStyle = '#8aa2c9';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-10, -23);
    ctx.quadraticCurveTo(2, -26, 11, -22);
    ctx.lineTo(12 + runCycle * 2, -12);
    ctx.lineTo(6, -15);
    ctx.lineTo(1, -10);
    ctx.lineTo(-5, -15);
    ctx.lineTo(-12 - runCycle * 2, -11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (this.equippedCharms.size > 0) {
      ctx.fillStyle = this.hasCharm('sharp_shadow')
        ? '#e599ff'
        : this.hasCharm('purr_charm')
        ? '#ffd984'
        : '#9ee8ff';
      ctx.beginPath();
      ctx.arc(6, -21, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    const headTilt = this.isFocusing ? 0.14 : Math.abs(this.vx) > 60 ? 0.09 : 0;
    ctx.save();
    ctx.translate(1, -30 + breath);
    ctx.rotate(headTilt);

    ctx.fillStyle = '#060810';
    ctx.strokeStyle = '#283859';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.ellipse(0, 0, 11.5, 9.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const earDrop = this.activeHitbox ? 3 : this.isFocusing ? 2 : 0;
    ctx.fillStyle = '#060810';
    ctx.beginPath();
    ctx.moveTo(-9, -4);
    ctx.lineTo(-12, -18 + earDrop);
    ctx.lineTo(-2, -8);
    ctx.moveTo(2, -8);
    ctx.lineTo(10, -19 + earDrop);
    ctx.lineTo(10, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1d2842';
    ctx.beginPath();
    ctx.moveTo(4, -7);
    ctx.lineTo(8.5, -15 + earDrop);
    ctx.lineTo(8.5, -5);
    ctx.closePath();
    ctx.fill();

    if (this.isFocusing || this.blinkTimer < 0) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(3, 2.5, 6, 0);
      ctx.moveTo(7.5, -0.5);
      ctx.quadraticCurveTo(9.5, 2, 11, -0.5);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#bfe6ff';
      ctx.shadowBlur = 9;
      ctx.beginPath();
      ctx.ellipse(3.5, -0.5, 3.3, 4.2, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(9.2, -0.8, 2.1, 3.4, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    ctx.restore();

    if (this.isFocusing) {
      const targetT = this.hasCharm('purr_charm') ? 0.48 : 0.74;
      const p = Math.min(1, this.focusTimer / targetT);
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.35 + p * 0.6})`;
      ctx.lineWidth = 2 + p * 2.5;
      ctx.beginPath();
      ctx.arc(0, -20, 28 * (1 - p * 0.35), 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawShadePanther(ctx, cam, p) {
    const sx = p.x - cam.x;
    const sy = p.y - cam.y;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(p.facing, 1);

    const grad = ctx.createRadialGradient(8, 0, 4, 0, 0, 54);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
    grad.addColorStop(0.45, 'rgba(195, 130, 255, 0.68)');
    grad.addColorStop(1, 'rgba(10, 12, 24, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 56, 27, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#05070e';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-42, 4);
    ctx.quadraticCurveTo(-10, -18, 28, -10);
    ctx.lineTo(44, 0);
    ctx.lineTo(26, 12);
    ctx.quadraticCurveTo(-8, 16, -42, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(24, -3, 5, 2.5, -0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawShadeGhost(ctx, cam) {
    const g = this.shadeGhost;
    const sx = g.x - cam.x;
    const sy = g.y - 24 - cam.y + Math.sin(this.animTime * 3.2) * 7;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.fillStyle = 'rgba(5, 7, 14, 0.9)';
    ctx.strokeStyle = 'rgba(180, 210, 255, 0.55)';
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.arc(0, -6, 13, Math.PI, 0);
    ctx.lineTo(13, 12);
    ctx.lineTo(6, 6);
    ctx.lineTo(0, 15);
    ctx.lineTo(-6, 6);
    ctx.lineTo(-13, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-10, -14);
    ctx.lineTo(-12, -26);
    ctx.lineTo(-3, -18);
    ctx.moveTo(3, -18);
    ctx.lineTo(12, -26);
    ctx.lineTo(10, -14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-4.5, -7, 2.6, 0, Math.PI * 2);
    ctx.arc(4.5, -7, 2.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
