// 4 Hollow Knight-inspired enemy archetypes:
// 1. 'crawler' — Husk-shell beetle patrolling ledges & spikes (great Pogo stepping stone!)
// 2. 'moth' — Luminescent Hunter Moth with telegraphed swoop dash
// 3. 'shield_guard' — Masked Husk Sentinel blocking frontal attacks (counter with Pogo, Shadow Dash, or Shade Spell)
// 4. 'spore_spitter' — Bioluminescent Fungal Spitter firing parryable glowing spores

let nextEnemyUid = 1;

export class Enemy {
  constructor(def) {
    this.uid = `e_${nextEnemyUid++}`;
    this.type = def.type;
    this.x = def.x;
    this.y = def.y; // bottom Y for ground units, center Y for flyers
    this.spawnX = def.x;
    this.spawnY = def.y;
    this.patrolMin = def.patrolMin ?? def.x - 140;
    this.patrolMax = def.patrolMax ?? def.x + 140;

    this.vx = 0;
    this.vy = 0;
    this.facing = Math.random() < 0.5 ? -1 : 1;
    this.dead = false;
    this.hitFlash = 0;
    this.animTime = Math.random() * 10;
    this.state = 'idle';
    this.stateTimer = 0;
    this.projectiles = [];

    if (this.type === 'crawler') {
      this.w = 38;
      this.h = 30;
      this.hp = 20;
      this.shardReward = 5;
      this.speed = 68;
    } else if (this.type === 'moth') {
      this.w = 36;
      this.h = 34;
      this.hp = 20;
      this.shardReward = 7;
      this.speed = 95;
    } else if (this.type === 'shield_guard') {
      this.w = 42;
      this.h = 54;
      this.hp = 40;
      this.shardReward = 14;
      this.speed = 58;
    } else if (this.type === 'spore_spitter') {
      this.w = 40;
      this.h = 42;
      this.hp = 30;
      this.shardReward = 10;
      this.speed = 0;
      this.stateTimer = 1.1;
    }
  }

  get rect() {
    if (this.type === 'moth') {
      return {
        x: this.x - this.w / 2,
        y: this.y - this.h / 2,
        w: this.w,
        h: this.h,
      };
    }
    return {
      x: this.x - this.w / 2,
      y: this.y - this.h,
      w: this.w,
      h: this.h,
    };
  }

  takeHit(damage, attackDir, attackerX, audio, vfx, ignoreShield = false) {
    if (this.dead) return 'none';

    // Shield Guard blocks frontal horizontal claw strikes unless attacked from behind, above (Pogo!), or with Shade Panther!
    if (this.type === 'shield_guard' && !ignoreShield && (attackDir === 'left' || attackDir === 'right')) {
      const attackerInFront = (attackerX - this.x) * this.facing > 0;
      if (attackerInFront && this.state !== 'recover') {
        this.vx = -this.facing * 90;
        this.state = 'counter_windup';
        this.stateTimer = 0.35;
        return 'blocked';
      }
    }

    this.hp -= damage;
    this.hitFlash = 0.14;

    const push = attackerX < this.x ? 1 : -1;
    if (this.type !== 'spore_spitter') {
      this.vx = push * 185;
      if (this.type === 'moth') this.vy = attackDir === 'down' ? 140 : -90;
    }

    const hitY = this.type === 'moth' ? this.y : this.y - this.h * 0.5;
    vfx.spawnBurst(this.x, hitY, {
      count: this.hp <= 0 ? 20 : 10,
      color: this.type === 'spore_spitter' ? '#7ef7a4' : '#ffffff',
      speedMin: 80,
      speedMax: 290,
      gravity: 340,
      sizeMin: 2,
      sizeMax: 5,
    });

    if (this.hp <= 0) {
      this.dead = true;
      audio.playEnemyHit(true);
      vfx.spawnVoidTrail(this.x, hitY, 14);
      vfx.spawnShockwave(this.x, hitY, 64, '#d8eeff', 0.24);
      vfx.spawnFloatingText(this.x, hitY - 18, `+${this.shardReward} ✦`, '#bfe6ff');
      return 'killed';
    }

    audio.playEnemyHit(false);
    return 'hit';
  }

  update(dt, player, world, audio, vfx) {
    // Update projectiles even if spitter just died
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;

      const pr = { x: p.x - p.r, y: p.y - p.r, w: p.r * 2, h: p.r * 2 };
      if (this._rectsOverlap(pr, player.bodyRect)) {
        player.takeDamage(1, p.x, audio, vfx);
        this.projectiles.splice(i, 1);
        continue;
      }

      let hitWall = false;
      for (const s of world.room.platforms) {
        if (this._rectsOverlap(pr, s)) {
          hitWall = true;
          break;
        }
      }
      if (hitWall || p.life <= 0) {
        vfx.spawnBurst(p.x, p.y, { count: 7, color: '#7ef7a4', speedMin: 30, speedMax: 120 });
        this.projectiles.splice(i, 1);
      }
    }

    if (this.dead) return;

    this.animTime += dt;
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);

    if (this.type === 'crawler') {
      this._updateCrawler(dt);
    } else if (this.type === 'moth') {
      this._updateMoth(dt, player, world, vfx);
    } else if (this.type === 'shield_guard') {
      this._updateShieldGuard(dt, player);
    } else if (this.type === 'spore_spitter') {
      this._updateSporeSpitter(dt, player, vfx);
    }

    // Contact damage to player
    if (!player.isShadowDashing && this._rectsOverlap(this.rect, player.bodyRect)) {
      player.takeDamage(1, this.x, audio, vfx);
    }
  }

  _updateCrawler(dt) {
    // Recover from knockback smoothly into patrol
    const targetVx = this.facing * this.speed;
    this.vx += (targetVx - this.vx) * Math.min(1, dt * 8);
    this.x += this.vx * dt;

    if (this.x <= this.patrolMin) {
      this.x = this.patrolMin;
      this.facing = 1;
    } else if (this.x >= this.patrolMax) {
      this.x = this.patrolMax;
      this.facing = -1;
    }
  }

  _updateMoth(dt, player, world, vfx) {
    const dx = player.x - this.x;
    const dy = (player.y - 20) - this.y;
    const dist = Math.hypot(dx, dy);

    if (this.state === 'idle') {
      // Hover gently near spawn
      const homeDx = this.spawnX - this.x;
      const homeDy = this.spawnY + Math.sin(this.animTime * 3) * 22 - this.y;
      this.vx += (homeDx * 1.4 - this.vx) * dt * 3;
      this.vy += (homeDy * 1.8 - this.vy) * dt * 3;
      if (Math.abs(dx) > 10) this.facing = Math.sign(dx);

      if (dist < 330 && !player.restingOnBench) {
        this.state = 'telegraph';
        this.stateTimer = 0.48;
      }
    } else if (this.state === 'telegraph') {
      this.vx *= 0.88;
      this.vy = -45; // Rears back slightly before swoop!
      this.facing = Math.sign(dx) || 1;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        const ang = Math.atan2(dy, dx);
        this.vx = Math.cos(ang) * 350;
        this.vy = Math.sin(ang) * 350;
        this.state = 'swoop';
        this.stateTimer = 0.55;
        vfx.spawnBurst(this.x, this.y, { count: 6, color: '#bfe8ff', speedMin: 40, speedMax: 120, gravity: 0 });
      }
    } else if (this.state === 'swoop') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = 'cooldown';
        this.stateTimer = 0.9;
      }
    } else if (this.state === 'cooldown') {
      this.vx *= Math.exp(-5 * dt);
      this.vy *= Math.exp(-5 * dt);
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) this.state = 'idle';
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Soft bounce off solid platforms
    const r = this.rect;
    for (const s of world.room.platforms) {
      if (this._rectsOverlap(r, s)) {
        this.x -= this.vx * dt * 1.5;
        this.y -= this.vy * dt * 1.5;
        this.vx *= -0.5;
        this.vy *= -0.5;
        break;
      }
    }
  }

  _updateShieldGuard(dt, player) {
    const dx = player.x - this.x;
    const dy = Math.abs(player.y - this.y);

    if (this.state === 'idle') {
      if (Math.abs(dx) < 260 && dy < 90 && !player.restingOnBench) {
        // Slowly turn toward cat (with slight delay so Pogo / Shadow Dash behind works!)
        if (Math.abs(dx) > 28) {
          this.facing = Math.sign(dx);
        }
        if (Math.abs(dx) < 115) {
          this.state = 'windup';
          this.stateTimer = 0.52;
          this.vx = 0;
          return;
        }
      }

      const targetVx = this.facing * this.speed;
      this.vx += (targetVx - this.vx) * Math.min(1, dt * 7);
      this.x += this.vx * dt;

      if (this.x <= this.patrolMin) {
        this.x = this.patrolMin;
        this.facing = 1;
      } else if (this.x >= this.patrolMax) {
        this.x = this.patrolMax;
        this.facing = -1;
      }
    } else if (this.state === 'windup' || this.state === 'counter_windup') {
      this.vx *= 0.85;
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = 'lunge';
        this.stateTimer = 0.26;
        this.vx = this.facing * 310;
      }
    } else if (this.state === 'lunge') {
      this.x += this.vx * dt;
      this.x = Math.max(this.patrolMin - 30, Math.min(this.patrolMax + 30, this.x));
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = 'recover'; // Shield lowered briefly!
        this.stateTimer = 0.72;
        this.vx = 0;
      }
    } else if (this.state === 'recover') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = 'idle';
      }
    }
  }

  _updateSporeSpitter(dt, player, vfx) {
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    this.facing = dx >= 0 ? 1 : -1;

    this.stateTimer -= dt;
    if (this.stateTimer <= 0 && Math.hypot(dx, dy) < 560 && !player.restingOnBench) {
      this.stateTimer = 2.15;
      // Lob glowing green arcing spore toward cat
      const flightTime = 0.75;
      const vx = Math.max(-340, Math.min(340, dx / flightTime));
      const gravity = 560;
      const vy = (dy - 24 - 0.5 * gravity * flightTime * flightTime) / flightTime;

      this.projectiles.push({
        x: this.x,
        y: this.y - 34,
        vx,
        vy,
        gravity,
        r: 9,
        life: 2.6,
      });

      vfx.spawnBurst(this.x, this.y - 34, {
        count: 8,
        color: '#7ef7a4',
        speedMin: 40,
        speedMax: 120,
        gravity: -40,
      });
    }
  }

  _rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  draw(ctx, cam) {
    // Draw spore projectiles
    for (const p of this.projectiles) {
      const px = p.x - cam.x;
      const py = p.y - cam.y;
      ctx.save();
      ctx.fillStyle = '#9effbc';
      ctx.shadowColor = '#5ef2d6';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(px, py, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (this.dead) return;

    const sx = this.x - cam.x;
    const sy = this.y - cam.y;
    if (sx < -80 || sx > 1360 || sy < -80 || sy > 800) return;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(this.facing, 1);

    const flash = this.hitFlash > 0;

    if (this.type === 'crawler') {
      const leg = Math.sin(this.animTime * 16) * 4;
      // Little chitinous legs
      ctx.strokeStyle = flash ? '#ffffff' : '#090d18';
      ctx.lineWidth = 3;
      [-11, 0, 11].forEach((lx, idx) => {
        ctx.beginPath();
        ctx.moveTo(lx, -8);
        ctx.lineTo(lx + (idx % 2 === 0 ? leg : -leg), 0);
        ctx.stroke();
      });

      // Ridged dark-blue beetle shell + pale mask face
      ctx.fillStyle = flash ? '#ffffff' : '#1b2944';
      ctx.strokeStyle = '#627ea8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -6, 19, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Pale mask head & glowing infected/lunar eyes
      ctx.fillStyle = flash ? '#ffffff' : '#d2dfef';
      ctx.beginPath();
      ctx.ellipse(13, -10, 7, 8, 0.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#8ef5ff';
      ctx.beginPath();
      ctx.arc(15, -10, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.type === 'moth') {
      const flap = Math.sin(this.animTime * (this.state === 'telegraph' ? 42 : 24)) * 14;
      // Translucent glowing moth wings
      ctx.fillStyle = flash ? '#ffffff' : 'rgba(130, 205, 255, 0.45)';
      ctx.strokeStyle = '#c8ecff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(-6, -6 - flap * 0.5, 18, 10 + Math.abs(flap) * 0.3, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Fuzzy dark body + horned mask
      ctx.fillStyle = flash ? '#ffffff' : '#111829';
      ctx.beginPath();
      ctx.ellipse(2, 2, 11, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = this.state === 'telegraph' ? '#ff99c8' : '#ffffff';
      ctx.beginPath();
      ctx.arc(8, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.type === 'shield_guard') {
      const walk = Math.sin(this.animTime * 9) * 3;
      // Cloak & tall bug-knight silhouette
      ctx.fillStyle = flash ? '#ffffff' : '#152038';
      ctx.strokeStyle = '#536c96';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-14, -2);
      ctx.lineTo(-11, -44);
      ctx.lineTo(10, -44);
      ctx.lineTo(14, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Horned Bone Mask
      ctx.fillStyle = flash ? '#ffffff' : '#dce6f5';
      ctx.beginPath();
      ctx.ellipse(2, -45 + walk * 0.3, 10, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#090d18';
      ctx.beginPath();
      ctx.arc(6, -45, 2.5, 0, Math.PI * 2);
      ctx.fill();

      //Nail-Lance spear telegraph
      if (this.state === 'windup' || this.state === 'counter_windup') {
        ctx.strokeStyle = '#ff94b8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-8, -26);
        ctx.lineTo(32, -26);
        ctx.stroke();
      } else if (this.state === 'lunge') {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(0, -26);
        ctx.lineTo(44, -26);
        ctx.stroke();
      }

      // Heavy Bone Shield in front (tilted away if recovering!)
      ctx.save();
      if (this.state === 'recover') {
        ctx.translate(8, -22);
        ctx.rotate(0.75);
      } else {
        ctx.translate(16, -25);
      }
      ctx.fillStyle = flash ? '#ffffff' : '#cfdced';
      ctx.strokeStyle = '#4e648a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-5, -21, 10, 42, 4);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (this.type === 'spore_spitter') {
      const pulse = 1 + Math.sin(this.animTime * 4.5) * 0.06;
      ctx.scale(pulse, 2 - pulse);
      // Stalk
      ctx.fillStyle = flash ? '#ffffff' : '#1b3838';
      ctx.beginPath();
      ctx.roundRect(-11, -28, 22, 28, 6);
      ctx.fill();

      // Glowing bioluminescent mushroom cap
      ctx.fillStyle = flash ? '#ffffff' : '#38c9a8';
      ctx.strokeStyle = '#9effdc';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, -26, 21, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing spots
      ctx.fillStyle = '#caffec';
      ctx.beginPath();
      ctx.arc(-8, -33, 3, 0, Math.PI * 2);
      ctx.arc(5, -36, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
