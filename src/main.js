// Main Orchestrator & Fixed-Timestep Game Loop for "Hollow Paw: Nine Lives of the Void"

import { InputManager } from './input.js';
import { SoundEngine } from './audio.js';
import { VFXManager } from './vfx.js';
import { WorldManager, CHARM_DEFS } from './world.js';
import { VoidCatPlayer } from './player.js';
import { Enemy } from './enemies.js';
import { OwlKnightBoss } from './boss.js';
import { WorldRenderer } from './renderer.js';
import { UIManager } from './ui.js';

const VIEW_W = 1280;
const VIEW_H = 720;

class HollowPawGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');

    this.input = new InputManager(this.canvas);
    this.audio = new SoundEngine();
    this.vfx = new VFXManager();
    this.world = new WorldManager();
    this.renderer = new WorldRenderer(VIEW_W, VIEW_H);
    this.ui = new UIManager(VIEW_W, VIEW_H);

    this.player = new VoidCatPlayer(310, 740);
    this.enemies = [];
    this.boss = null;

    this.state = 'TITLE';
    this.transition = null;
    this.deathTimer = 0;

    this._bindCanvasMapCharmClicks();
    this._loadRoomEntities('rooftop', 380, 740, false);
    this._restoreSaveIfPresent();

    window.__hollowPaw = this;

    this.lastTime = performance.now();
    requestAnimationFrame((t) => this._loop(t));
  }

  _bindCanvasMapCharmClicks() {
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.ui.relicModal && this.ui.relicModal.timer > 0.45) {
        this.ui.relicModal = null;
        return;
      }
      if (this.ui.victoryActive && this.ui.victoryTimer > 2.0) {
        this.ui.victoryActive = false;
        return;
      }
      if (this.state !== 'MAP') return;

      const rect = this.canvas.getBoundingClientRect();
      const scaleX = VIEW_W / rect.width;
      const scaleY = VIEW_H / rect.height;
      const cx = (e.clientX - rect.left) * scaleX;
      const cy = (e.clientY - rect.top) * scaleY;

      this.ui.handleMapPointerDown(cx, cy, this.player, this.audio, () => this._saveProgress());
    });
  }

  _saveProgress() {
    try {
      const data = {
        respawnPoint: this.player.respawnPoint,
        maxHp: this.player.maxHp,
        lunarShards: this.player.lunarShards,
        abilities: this.player.abilities,
        unlockedCharms: Array.from(this.player.unlockedCharms),
        equippedCharms: Array.from(this.player.equippedCharms),
        visitedRooms: Array.from(this.world.visitedRooms),
        collectedItems: Array.from(this.world.collectedItems),
        bossDefeated: this.world.bossDefeated,
      };
      localStorage.setItem('hollow_paw_save_v2', JSON.stringify(data));
    } catch (_) {}
  }

  _restoreSaveIfPresent() {
    try {
      const raw = localStorage.getItem('hollow_paw_save_v2') || localStorage.getItem('hollow_paw_save_v1');
      if (!raw) return;
      const data = JSON.parse(raw);
      if (data.maxHp) {
        this.player.maxHp = data.maxHp;
        this.player.hp = data.maxHp;
      }
      if (data.lunarShards !== undefined) this.player.lunarShards = data.lunarShards;
      if (data.abilities) {
        Object.assign(this.player.abilities, data.abilities);
        this.player.abilities.dash = true;
      }
      if (Array.isArray(data.unlockedCharms)) {
        this.player.unlockedCharms = new Set(data.unlockedCharms);
      }
      if (Array.isArray(data.equippedCharms)) {
        this.player.equippedCharms = new Set(data.equippedCharms);
      }
      if (Array.isArray(data.visitedRooms)) {
        data.visitedRooms.forEach((r) => this.world.visitedRooms.add(r));
      }
      if (Array.isArray(data.collectedItems)) {
        data.collectedItems.forEach((id) => this.world.collectedItems.add(id));
      }
      if (data.bossDefeated) this.world.bossDefeated = true;
      if (data.respawnPoint) {
        this.player.respawnPoint = data.respawnPoint;
        this._loadRoomEntities(data.respawnPoint.roomId, data.respawnPoint.x, data.respawnPoint.y, false);
      }
    } catch (_) {}
  }

  _loadRoomEntities(roomId, spawnX, spawnY, showBanner = true) {
    const room = this.world.loadRoom(roomId);
    this.player.setPosition(spawnX, spawnY);
    this.player.projectiles = [];
    this.player.activeHitbox = null;

    this.enemies = (room.enemies || []).map((def) => new Enemy(def));
    this.boss = room.bossArena && !this.world.bossDefeated
      ? new OwlKnightBoss(room.bossArena)
      : null;

    this.vfx.initRoomAmbient(room);
    this.vfx.snapCamera(this.player, room, VIEW_W, VIEW_H);

    const musicBiome = room.biome === 'boss' ? 'sanctum' : room.biome;
    this.audio.setBiome(musicBiome);
    this.audio.setRainActive(!!room.hasRain);

    if (showBanner) {
      this.ui.showAreaBanner(room.name, room.subtitle);
    }
  }

  teleportToRoom(roomId, x, y) {
    this._loadRoomEntities(roomId, x, y, true);
  }

  _loop(now) {
    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    this._update(rawDt);
    this._render();

    this.input.endFrame();
    requestAnimationFrame((t) => this._loop(t));
  }

  _canPlayerInteract() {
    const room = this.world.room;
    if (!room || this.player.restingOnBench) return false;
    if (room.benches) {
      for (const b of room.benches) {
        if (Math.hypot(this.player.x - b.x, this.player.y - b.y) < 72) return true;
      }
    }
    if (room.relics) {
      for (const rel of room.relics) {
        if (!this.world.collectedItems.has(rel.id) && Math.hypot(this.player.x - rel.x, this.player.y - rel.y) < 82) {
          return true;
        }
      }
    }
    return false;
  }

  _update(dt) {
    this.input.update(dt);
    this.renderer.update(dt);
    this.ui.update(dt, this.player);

    if (this.input.justPressed('KeyN')) {
      this.audio.init();
      this.audio.toggleMute();
    }

    // Sync mobile touch button states (contextual Bench/Relic gem, Shadow Dash lock, Soul glow, Mute icon)
    this.input.syncTouchHUD(
      this.state === 'PLAYING' && this._canPlayerInteract(),
      this.player.abilities.shadowDash,
      this.player.soul >= 33,
      this.audio.muted
    );

    if (this.state === 'TITLE') {
      if (this.input.anyInteraction) {
        this.audio.init();
        const r = this.world.room;
        this.audio.setRainActive(!!r.hasRain);
        this.state = 'PLAYING';
        this.audio.playMeow('cute');
        this.ui.showAreaBanner(r.name, r.subtitle);
      }
      return;
    }

    this.audio.update(dt);
    this.audio.setLowHealthMuffle(this.player.hp === 1 && this.state === 'PLAYING', dt);

    if (this.ui.relicModal) {
      if (
        this.ui.relicModal.timer > 0.45 &&
        (this.input.justPressed('Space') ||
          this.input.justPressed('KeyZ') ||
          this.input.justPressed('Enter') ||
          this.input.justPressed('KeyX') ||
          this.input.justPressed('Interact'))
      ) {
        this.ui.relicModal = null;
      }
      return;
    }

    if (this.ui.victoryActive && this.ui.victoryTimer > 2.0) {
      if (this.input.justPressed('KeyC') || this.input.justPressed('Enter') || this.input.justPressed('Space')) {
        this.ui.victoryActive = false;
      }
    }

    if (this.input.pausePressed) {
      this.state = this.state === 'PAUSED' ? 'PLAYING' : 'PAUSED';
      return;
    }
    if (this.input.mapTogglePressed && (this.state === 'PLAYING' || this.state === 'MAP')) {
      this.state = this.state === 'MAP' ? 'PLAYING' : 'MAP';
      return;
    }

    // Keyboard shortcuts 1..4 to toggle Collar Charms while viewing Map & Charms!
    if (this.state === 'MAP') {
      ['Digit1', 'Digit2', 'Digit3', 'Digit4'].forEach((code, idx) => {
        if (this.input.justPressed(code) && CHARM_DEFS[idx]) {
          if (this.player.toggleCharm(CHARM_DEFS[idx].id)) {
            this.audio.playMetallicClang(1.3);
            this._saveProgress();
          }
        }
      });
      return;
    }

    if (this.state !== 'PLAYING') return;

    if (this.vfx.hitStopTimer > 0) {
      this.vfx.hitStopTimer = Math.max(0, this.vfx.hitStopTimer - dt);
      this.vfx.updateCamera(dt, this.player, this.world.room, VIEW_W, VIEW_H);
      return;
    }

    if (this.transition) {
      this._updateTransition(dt);
      return;
    }

    if (this.player.hp <= 0) {
      this._handleDeathSequence(dt);
      return;
    }

    this.player.update(dt, this.input, this.world, this.audio, this.vfx, this.enemies, this.boss);

    for (const enemy of this.enemies) {
      enemy.update(dt, this.player, this.world, this.audio, this.vfx);
    }

    const room = this.world.room;
    if (this.boss && room.bossArena && !this.boss.active && !this.boss.defeated) {
      if (this.player.x >= room.bossArena.triggerX) {
        this.world.bossGateClosed = true;
        this.boss.startEncounter(this.audio, this.vfx, this.ui);
      }
    }
    if (this.boss) {
      this.boss.update(dt, this.player, this.world, this.audio, this.vfx, this.ui);
    }

    this._checkWorldInteractions();

    if (this.player.restingOnBench) {
      this.audio.setBiome('bench');
    } else if (!this.boss || !this.boss.active || this.boss.defeated) {
      const musicBiome = room.biome === 'boss' ? 'sanctum' : room.biome;
      this.audio.setBiome(musicBiome);
    }

    this.vfx.update(dt, room);
    this.vfx.updateCamera(dt, this.player, room, VIEW_W, VIEW_H);
  }

  _checkWorldInteractions() {
    const room = this.world.room;

    this.ui.activeLore = null;
    if (room.loreTablets) {
      for (const tab of room.loreTablets) {
        if (Math.hypot(this.player.x - tab.x, this.player.y - tab.y) < 88) {
          this.ui.activeLore = tab;
          break;
        }
      }
    }

    if (this.input.interactPressed) {
      if (room.benches) {
        for (const b of room.benches) {
          if (Math.hypot(this.player.x - b.x, this.player.y - b.y) < 72) {
            this.player.setPosition(b.x, b.y);
            this.player.restingOnBench = true;
            this.player.hp = this.player.maxHp;
            this.player.soul = this.player.shadeGhost ? 66 : 100;
            this.player.respawnPoint = { roomId: room.id, x: b.x, y: b.y };
            this.enemies = (room.enemies || []).map((def) => new Enemy(def));
            this.audio.playRelicUnlock();
            this.audio.playMeow('cute');
            this.vfx.flashScreen(0.28, '#ffe6b3');
            this.vfx.spawnFloatingText(b.x, b.y - 48, 'ИГРА СОХРАНЕНА • ДЕВЯТЬ ЖИЗНЕЙ ВОССТАНОВЛЕНЫ', '#ffe4a8');
            this._saveProgress();
            return;
          }
        }
      }

      if (room.relics) {
        for (const rel of room.relics) {
          if (!this.world.collectedItems.has(rel.id) && Math.hypot(this.player.x - rel.x, this.player.y - rel.y) < 84) {
            this.world.collectedItems.add(rel.id);
            this.player.abilities[rel.ability] = true;
            this.player.hp = this.player.maxHp;
            this.player.soul = this.player.maxSoul;
            this.audio.playRelicUnlock();
            this.vfx.flashScreen(0.55, rel.color);
            this.vfx.spawnShockwave(rel.x, rel.y - 48, 220, rel.color, 0.55);
            this.ui.showRelicModal(rel);
            this._saveProgress();
            return;
          }
        }
      }
    }

    if (room.transitions && !this.world.bossGateClosed) {
      const pr = this.player.bodyRect;
      for (const tr of room.transitions) {
        if (
          pr.x < tr.x + tr.w &&
          pr.x + pr.w > tr.x &&
          pr.y < tr.y + tr.h &&
          pr.y + pr.h > tr.y
        ) {
          this.transition = {
            phase: 'out',
            timer: 0,
            dur: 0.22,
            targetRoom: tr.targetRoom,
            targetX: tr.targetX,
            targetY: tr.targetY,
          };
          break;
        }
      }
    }
  }

  _updateTransition(dt) {
    const tr = this.transition;
    tr.timer += dt;
    if (tr.phase === 'out' && tr.timer >= tr.dur) {
      this._loadRoomEntities(tr.targetRoom, tr.targetX, tr.targetY, true);
      tr.phase = 'in';
      tr.timer = 0;
    } else if (tr.phase === 'in' && tr.timer >= tr.dur) {
      this.transition = null;
    }
  }

  _handleDeathSequence(dt) {
    if (this.deathTimer === 0) {
      this.audio.playMeow('ghost');
      this.vfx.shake(14, 0.5);
      this.vfx.spawnVoidTrail(this.player.x, this.player.y - 24, 35);
      const dropped = Math.floor(this.player.lunarShards * 0.5);
      this.player.lunarShards -= dropped;
      this.player.shadeGhost = {
        roomId: this.world.currentRoomId,
        x: this.player.lastSafePos.x,
        y: this.player.lastSafePos.y,
        shards: dropped + (this.player.shadeGhost?.shards || 0),
      };
    }

    this.deathTimer += dt;
    this.vfx.update(dt, this.world.room);

    if (this.deathTimer >= 1.35) {
      this.deathTimer = 0;
      const rp = this.player.respawnPoint;
      this.player.hp = this.player.maxHp;
      this.player.soul = 0;
      this._loadRoomEntities(rp.roomId, rp.x, rp.y, true);
      this.player.restingOnBench = true;
    }
  }

  _render() {
    const ctx = this.ctx;
    if (this.state === 'TITLE') {
      this.ui.drawTitleScreen(ctx);
      return;
    }

    const cam = this.vfx.getCameraOffset();

    // 1. Multi-layer Parallax Background + Rose Stained-Glass Windows
    this.renderer.drawBackground(ctx, this.world, cam);

    // 2. Ambient Rain / Spores / Fireflies
    this.vfx.drawAmbient(ctx, cam);

    // 3. World Geometry, Puddles, Spikes, Mushrooms, Benches, Charms & Relics
    this.renderer.drawWorld(ctx, this.world, cam, this.player);

    // 4. Ghost Afterimages, Enemies, Boss & Black Void Cat
    this.vfx.drawAfterimages(ctx, cam);
    for (const enemy of this.enemies) {
      enemy.draw(ctx, cam);
    }
    if (this.boss) {
      this.boss.draw(ctx, cam);
    }
    if (this.player.hp > 0) {
      this.player.draw(ctx, cam);
    }

    // 5. Claw Slashes, Sparks & Void Particles
    this.vfx.drawGameplay(ctx, cam);

    // 6. Foreground 1.26x Parallax Silhouettes!
    this.renderer.drawForegroundSilhouettes(ctx, this.world, cam);

    // 7. Dynamic Soft Lighting, Blooms & Silhouette Vignette
    this.renderer.drawLightingAndVignette(ctx, this.world, cam, this.player, this.boss, this.vfx);

    // 8. Room Transition Curtain / Death Fade
    if (this.transition) {
      const a = this.transition.phase === 'out'
        ? this.transition.timer / this.transition.dur
        : 1 - this.transition.timer / this.transition.dur;
      ctx.fillStyle = `rgba(3, 4, 10, ${Math.max(0, Math.min(1, a))})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    } else if (this.deathTimer > 0) {
      ctx.fillStyle = `rgba(3, 4, 10, ${Math.min(1, this.deathTimer / 1.1)})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    // 9. Gothic HUD, Map & Charm Loadout, Pause & Victory Overlays
    this.ui.drawHUD(ctx, this.player, this.boss);
    this.ui.drawVictoryBanner(ctx, this.player);

    if (this.state === 'MAP') {
      this.ui.drawMapOverlay(ctx, this.world, this.player);
    } else if (this.state === 'PAUSED') {
      this.ui.drawPauseMenu(ctx);
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new HollowPawGame();
});
