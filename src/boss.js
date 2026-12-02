// 2-Phase Hollow Knight-style Final Boss:
// "VESPER, KNIGHT OF THE ECLIPSE" (Рыцарь-Филин, Осколок Затмения)
// Upgraded with majestic unfurling Shadow-Owl Greatwings & dash afterimages!

export class OwlKnightBoss {
  constructor(arena) {
    this.arena = arena;
    this.x = arena.spawnX;
    this.y = arena.spawnY;
    this.w = 56;
    this.h = 94;

    this.maxHp = 260;
    this.hp = 260;
    this.phase = 1;

    this.active = false;
    this.defeated = false;
    this.introTimer = 0;

    this.vx = 0;
    this.vy = 0;
    this.facing = -1;
    this.hitFlash = 0;
    this.animTime = 0;
    this.afterimageTimer = 0;

    this.hitsSinceStagger = 0;

    this.state = 'dormant';
    this.stateTimer = 0;
    this.attackQueue = [];

    this.projectiles = [];
    this.pillars = [];
  }

  get rect() {
    return {
      x: this.x - this.w / 2,
      y: this.y - this.h,
      w: this.w,
      h: this.h,
    };
  }

  startEncounter(audio, vfx, ui) {
    if (this.active || this.defeated) return;
    this.active = true;
    this.state = 'intro';
    this.stateTimer = 2.2;
    audio.playBossRoar();
    audio.setBiome('boss1');
    vfx.shake(11, 0.7);
    vfx.spawnShockwave(this.x, this.y - 54, 240, '#e29eff', 0.55);
    ui.showBossBanner('РЫЦАРЬ-ФИЛИН ВЕСПЕР', 'Хранитель Собора Затмения');
  }

  takeHit(damage, attackerX, audio, vfx) {
    if (!this.active || this.defeated || this.state === 'intro' || this.state === 'dying') return;

    this.hp = Math.max(0, this.hp - damage);
    this.hitFlash = 0.12;
    this.hitsSinceStagger += 1;

    vfx.spawnBurst(this.x, this.y - 50, {
      count: 14,
      color: this.phase === 2 ? '#e599ff' : '#ffffff',
      speedMin: 100,
      speedMax: 320,
      gravity: 300,
    });

    if (this.hp <= 0) {
      this.state = 'dying';
      this.stateTimer = 2.6;
      this.vx = 0;
      this.vy = 0;
      this.projectiles = [];
      this.pillars = [];
      audio.playBossRoar();
      vfx.triggerHitStop(0.18);
      vfx.flashScreen(0.6, '#ffffff');
      vfx.shake(15, 1.2);
      return;
    }

    audio.playEnemyHit(false);

    if (this.phase === 1 && this.hp <= this.maxHp * 0.5) {
      this.phase = 2;
      this.state = 'phase2_roar';
      this.stateTimer = 1.65;
      this.vx = 0;
      this.vy = 0;
      this.hitsSinceStagger = 0;
      audio.playBossRoar();
      audio.setBiome('boss2');
      vfx.flashScreen(0.45, '#d875ff');
      vfx.shake(13, 0.85);
      vfx.spawnShockwave(this.x, this.y - 54, 280, '#d875ff', 0.6);
      return;
    }

    if (this.hitsSinceStagger >= 9 && this.state !== 'stagger') {
      this.hitsSinceStagger = 0;
      this.state = 'stagger';
      this.stateTimer = 2.4;
      this.vx = (this.x >= attackerX ? 1 : -1) * 160;
      this.vy = -260;
      audio.playMetallicClang(0.65);
      vfx.spawnShockwave(this.x, this.y - 45, 110, '#ffffff', 0.3);
    } else if (this.state === 'stagger' && damage >= 10) {
      this.stateTimer = Math.min(this.stateTimer, 0.45);
    }
  }

  _pickNextAttack(player) {
    if (this.attackQueue.length === 0) {
      const pool = this.phase === 1
        ? ['dash_lunge', 'jump_dive', 'feather_fan']
        : ['dash_lunge', 'jump_dive', 'feather_fan', 'eclipse_pillars'];
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      this.attackQueue = pool;
    }

    const next = this.attackQueue.pop();
    this.facing = player.x < this.x ? -1 : 1;

    if (next === 'dash_lunge') {
      this.state = 'dash_prep';
      this.stateTimer = this.phase === 2 ? 0.48 : 0.62;
      this.vx = -this.facing * 90;
    } else if (next === 'jump_dive') {
      this.state = 'jump_arc';
      this.stateTimer = 0.55;
      const targetX = Math.max(this.arena.minX + 90, Math.min(this.arena.maxX - 90, player.x));
      this.vx = (targetX - this.x) / 0.52;
      this.vy = -790;
    } else if (next === 'feather_fan') {
      this.state = 'feather_fan';
      this.stateTimer = 0.95;
      this.firedFeathers = false;
      const farX = player.x < (this.arena.minX + this.arena.maxX) / 2
        ? this.arena.maxX - 200
        : this.arena.minX + 200;
      this.x = farX;
      this.y = this.arena.floorY - 195;
      this.facing = player.x < this.x ? -1 : 1;
    } else if (next === 'eclipse_pillars') {
      this.state = 'eclipse_pillars';
      this.stateTimer = 1.55;
      this.x = (this.arena.minX + this.arena.maxX) * 0.5;
      this.y = this.arena.floorY - 220;
      this._spawnEclipsePillars(player);
    }
  }

  _spawnEclipsePillars(player) {
    this.pillars = [];
    const spacing = 225;
    const offset = player.x % spacing;
    for (let px = this.arena.minX + 70 + offset * 0.3; px < this.arena.maxX - 60; px += spacing) {
      this.pillars.push({
        x: px,
        w: 58,
        timer: 0,
        telegraphDur: 0.72,
        activeDur: 0.52,
      });
    }
  }

  update(dt, player, world, audio, vfx, ui) {
    if (!this.active || this.defeated) return;

    this.animTime += dt;
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);

    this._updateProjectiles(dt, player, audio, vfx);
    this._updatePillars(dt, player, audio, vfx);

    if (this.state === 'intro') {
      this.stateTimer -= dt;
      if (Math.random() < 0.45) {
        vfx.spawnVoidTrail(this.x + (Math.random() - 0.5) * 60, this.y - 50, 2);
      }
      if (this.stateTimer <= 0) {
        this.state = 'idle';
        this.stateTimer = 0.45;
      }
      return;
    }

    if (this.state === 'dying') {
      this.stateTimer -= dt;
      if (Math.random() < 0.7) {
        const rx = this.x + (Math.random() - 0.5) * 70;
        const ry = this.y - 20 - Math.random() * 70;
        vfx.spawnBurst(rx, ry, {
          count: 4,
          color: Math.random() < 0.5 ? '#ffffff' : '#d875ff',
          speedMin: 60,
          speedMax: 260,
          gravity: -60,
        });
      }
      if (this.stateTimer <= 0) {
        this.defeated = true;
        world.bossDefeated = true;
        world.bossGateClosed = false;
        player.lunarShards += 150;
        audio.playRelicUnlock();
        audio.setBiome('victory');
        vfx.flashScreen(0.75, '#ffffff');
        vfx.spawnShockwave(this.x, this.y - 50, 380, '#ffffff', 0.75);
        vfx.spawnBurst(this.x, this.y - 50, {
          count: 55,
          color: '#ffffff',
          speedMin: 120,
          speedMax: 520,
          gravity: 180,
          sizeMin: 3,
          sizeMax: 7,
        });
        ui.triggerVictory();
      }
      return;
    }

    if (this.state === 'phase2_roar') {
      this.stateTimer -= dt;
      vfx.spawnVoidTrail(this.x + (Math.random() - 0.5) * 70, this.y - 50, 3);
      if (this.stateTimer <= 0) {
        this.state = 'idle';
        this.stateTimer = 0.3;
      }
      return;
    }

    if (this.state === 'stagger') {
      this.vy += 1700 * dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      if (this.y >= this.arena.floorY) {
        this.y = this.arena.floorY;
        this.vy = 0;
        this.vx *= Math.exp(-10 * dt);
      }
      this.x = Math.max(this.arena.minX + 45, Math.min(this.arena.maxX - 45, this.x));
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = 'idle';
        this.stateTimer = 0.35;
      }
    } else if (this.state === 'idle') {
      this.vy += 1800 * dt;
      this.y = Math.min(this.arena.floorY, this.y + this.vy * dt);
      if (this.y >= this.arena.floorY) this.vy = 0;
      this.vx *= Math.exp(-10 * dt);
      this.x += this.vx * dt;
      this.facing = player.x < this.x ? -1 : 1;

      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this._pickNextAttack(player);
      }
    } else if (this.state === 'dash_prep') {
      this.x += this.vx * dt;
      this.vx *= 0.9;
      this.x = Math.max(this.arena.minX + 45, Math.min(this.arena.maxX - 45, this.x));
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = 'dash';
        this.stateTimer = 0.42;
        this.vx = this.facing * (this.phase === 2 ? 890 : 750);
        audio.playShadowDash();
        vfx.spawnShockwave(this.x, this.y - 44, 80, '#e599ff', 0.22);
      }
    } else if (this.state === 'dash') {
      this.x += this.vx * dt;
      this.afterimageTimer -= dt;
      if (this.afterimageTimer <= 0) {
        this.afterimageTimer = 0.038;
        vfx.spawnAfterimage(this.x, this.y, this.facing, '#d875ff', true);
      }
      vfx.spawnVoidTrail(this.x - this.facing * 24, this.y - 42, 3);
      if (this.x <= this.arena.minX + 45 || this.x >= this.arena.maxX - 45) {
        this.x = Math.max(this.arena.minX + 45, Math.min(this.arena.maxX - 45, this.x));
        this.vx = 0;
      }
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = 'idle';
        this.stateTimer = this.phase === 2 ? 0.52 : 0.78;
      }
    } else if (this.state === 'jump_arc') {
      this.vy += 1750 * dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.x = Math.max(this.arena.minX + 55, Math.min(this.arena.maxX - 55, this.x));
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = 'dive_slam';
        this.vx = 0;
        this.vy = 1150;
        audio.playClawSlash('down');
      }
    } else if (this.state === 'dive_slam') {
      this.y += this.vy * dt;
      vfx.spawnAfterimage(this.x, this.y, this.facing, '#b86bff', true);
      vfx.spawnVoidTrail(this.x, this.y - 60, 3);
      if (this.y >= this.arena.floorY) {
        this.y = this.arena.floorY;
        this.vy = 0;
        audio.playDiveImpact();
        vfx.shake(12, 0.3, 0, 1);
        vfx.spawnShockwave(this.x, this.y - 10, 145, '#e599ff', 0.32);

        const waveSpeed = this.phase === 2 ? 520 : 410;
        [-1, 1].forEach((dir) => {
          this.projectiles.push({
            kind: 'wave',
            x: this.x + dir * 24,
            y: this.arena.floorY,
            vx: dir * waveSpeed,
            vy: 0,
            w: 32,
            h: 44,
            parryable: false,
            life: 2.5,
          });
        });

        this.state = 'idle';
        this.stateTimer = this.phase === 2 ? 0.62 : 0.88;
      }
    } else if (this.state === 'feather_fan') {
      this.stateTimer -= dt;
      if (!this.firedFeathers && this.stateTimer <= 0.5) {
        this.firedFeathers = true;
        audio.playClawSlash('side');
        vfx.spawnShockwave(this.x, this.y - 45, 90, '#ffffff', 0.25);

        const baseAng = Math.atan2((player.y - 22) - (this.y - 45), player.x - this.x);
        const count = this.phase === 2 ? 5 : 4;
        const spread = 0.19;
        for (let i = 0; i < count; i++) {
          const ang = baseAng + (i - (count - 1) / 2) * spread;
          const spd = this.phase === 2 ? 510 : 420;
          this.projectiles.push({
            kind: 'feather',
            x: this.x,
            y: this.y - 45,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            ang,
            parryable: true,
            life: 3.0,
          });
        }
      }

      if (this.stateTimer <= 0) {
        this.state = 'idle';
        this.vy = 100;
        this.stateTimer = 0.65;
      }
    } else if (this.state === 'eclipse_pillars') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = 'idle';
        this.vy = 120;
        this.stateTimer = 0.7;
      }
    }

    if (this.state !== 'stagger' && !player.isShadowDashing && this._rectsOverlap(this.rect, player.bodyRect)) {
      player.takeDamage(1, this.x, audio, vfx);
    }
  }

  _updateProjectiles(dt, player, audio, vfx) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;

      const hitRect = p.kind === 'wave'
        ? { x: p.x - p.w / 2, y: p.y - p.h, w: p.w, h: p.h }
        : { x: p.x - 10, y: p.y - 10, w: 20, h: 20 };

      if (!player.isShadowDashing && this._rectsOverlap(hitRect, player.bodyRect)) {
        player.takeDamage(1, p.x, audio, vfx);
        if (p.kind === 'feather') {
          this.projectiles.splice(i, 1);
          continue;
        }
      }

      if (
        p.life <= 0 ||
        p.x < this.arena.minX + 10 ||
        p.x > this.arena.maxX - 10 ||
        p.y > this.arena.floorY + 20
      ) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  _updatePillars(dt, player, audio, vfx) {
    for (let i = this.pillars.length - 1; i >= 0; i--) {
      const col = this.pillars[i];
      col.timer += dt;

      if (!col.erupted && col.timer >= col.telegraphDur) {
        col.erupted = true;
        audio.playShadowDash();
        vfx.shake(8, 0.2);
      }

      if (col.timer >= col.telegraphDur && col.timer < col.telegraphDur + col.activeDur) {
        const r = { x: col.x - col.w / 2, y: 60, w: col.w, h: this.arena.floorY - 60 };
        if (!player.isShadowDashing && this._rectsOverlap(r, player.bodyRect)) {
          player.takeDamage(1, col.x, audio, vfx);
        }
      }

      if (col.timer >= col.telegraphDur + col.activeDur) {
        this.pillars.splice(i, 1);
      }
    }
  }

  _rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  draw(ctx, cam) {
    if (!this.active || this.defeated) return;

    // 1. Phase 2 Eclipse Pillars
    for (const col of this.pillars) {
      const cx = col.x - cam.x;
      const fy = this.arena.floorY - cam.y;

      if (col.timer < col.telegraphDur) {
        const p = col.timer / col.telegraphDur;
        ctx.save();
        ctx.fillStyle = `rgba(216, 117, 255, ${0.15 + p * 0.35})`;
        ctx.fillRect(cx - col.w * 0.5 * p, 60 - cam.y, col.w * p, this.arena.floorY - 60);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - col.w * 0.5, fy - 5, col.w, 5);
        ctx.restore();
      } else {
        const rem = 1 - (col.timer - col.telegraphDur) / col.activeDur;
        ctx.save();
        const grad = ctx.createLinearGradient(cx - col.w / 2, 0, cx + col.w / 2, 0);
        grad.addColorStop(0, 'rgba(180, 70, 255, 0)');
        grad.addColorStop(0.25, `rgba(216, 117, 255, ${0.85 * rem})`);
        grad.addColorStop(0.5, `rgba(255, 255, 255, ${0.98 * rem})`);
        grad.addColorStop(0.75, `rgba(216, 117, 255, ${0.85 * rem})`);
        grad.addColorStop(1, 'rgba(180, 70, 255, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(cx - col.w * 0.65, 60 - cam.y, col.w * 1.3, this.arena.floorY - 60);
        ctx.restore();
      }
    }

    // 2. Projectiles
    for (const p of this.projectiles) {
      const px = p.x - cam.x;
      const py = p.y - cam.y;
      ctx.save();
      ctx.translate(px, py);
      if (p.kind === 'wave') {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#d875ff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-18, 0);
        ctx.quadraticCurveTo(0, -52, Math.sign(p.vx) * 20, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.rotate(p.ang);
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#d875ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-18, 0);
        ctx.quadraticCurveTo(0, -7, 20, 0);
        ctx.quadraticCurveTo(0, 7, -18, 0);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Owl-Knight Vesper
    const sx = this.x - cam.x;
    const sy = this.y - cam.y;
    const flash = this.hitFlash > 0;
    const isStaggered = this.state === 'stagger';
    const kneedrop = isStaggered ? 22 : 0;
    const showWings =
      this.y < this.arena.floorY - 12 ||
      this.state === 'phase2_roar' ||
      this.state === 'intro' ||
      this.state === 'feather_fan' ||
      this.state === 'eclipse_pillars';

    ctx.save();
    ctx.translate(sx, sy + kneedrop);
    ctx.scale(this.facing, 1);

    if (this.phase === 2) {
      ctx.save();
      ctx.strokeStyle = 'rgba(216, 117, 255, 0.65)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -56, 46 + Math.sin(this.animTime * 6) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Majestic Unfurled Shadow-Owl Greatwings!
    if (showWings) {
      const flap = Math.sin(this.animTime * 14) * 16;
      ctx.save();
      ctx.fillStyle = this.phase === 2 ? 'rgba(54, 20, 88, 0.88)' : 'rgba(24, 38, 68, 0.88)';
      ctx.strokeStyle = this.phase === 2 ? '#df8cff' : '#8cb8f2';
      ctx.lineWidth = 2;

      [-1, 1].forEach((side) => {
        ctx.beginPath();
        ctx.moveTo(0, -58);
        ctx.quadraticCurveTo(side * 58, -98 - flap, side * 98, -68 - flap * 0.6);
        ctx.lineTo(side * 76, -48);
        ctx.lineTo(side * 86, -34);
        ctx.lineTo(side * 54, -36);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();
    }

    // Feathered Greatcloak
    const capeSway = Math.sin(this.animTime * 6) * 6;
    ctx.fillStyle = flash ? '#ffffff' : this.phase === 2 ? '#1a1030' : '#121b30';
    ctx.strokeStyle = this.phase === 2 ? '#b86bff' : '#6580ab';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-26 - capeSway, -4);
    ctx.quadraticCurveTo(-28, -58, -12, -78);
    ctx.lineTo(14, -78);
    ctx.quadraticCurveTo(26, -52, 22 + capeSway * 0.5, -4);
    ctx.lineTo(12, -14);
    ctx.lineTo(2, -3);
    ctx.lineTo(-8, -14);
    ctx.lineTo(-18, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Great Silver Feather-Lance
    ctx.save();
    let spearRot = 0.12;
    if (this.state === 'dash_prep') spearRot = -0.18;
    else if (this.state === 'dash') spearRot = 0;
    else if (this.state === 'dive_slam') spearRot = Math.PI / 2;
    else if (isStaggered) spearRot = 0.85;
    ctx.translate(4, -44);
    ctx.rotate(spearRot);
    ctx.fillStyle = flash ? '#ffffff' : '#e6f0ff';
    ctx.strokeStyle = this.phase === 2 ? '#d875ff' : '#7ea2d4';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-36, -3);
    ctx.lineTo(58, 0);
    ctx.lineTo(-36, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Pale Owl Mask & Crown Horns
    ctx.save();
    ctx.translate(2, -82);
    if (isStaggered) ctx.rotate(0.32);

    ctx.fillStyle = flash ? '#ffffff' : '#e4eefc';
    ctx.strokeStyle = '#5c759e';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 16, 0, 0, Math.PI * 2);
    ctx.moveTo(-12, -8);
    ctx.lineTo(-22, -26);
    ctx.lineTo(-4, -14);
    ctx.moveTo(4, -14);
    ctx.lineTo(20, -27);
    ctx.lineTo(13, -7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = this.phase === 2 ? '#e278ff' : '#9ee8ff';
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.ellipse(5, -1, 4.2, 5.5, -0.15, 0, Math.PI * 2);
    ctx.ellipse(12, -1.5, 2.4, 4.5, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.restore();
    ctx.restore();
  }
}
