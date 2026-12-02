// Particle effects, luminous afterimages, rain splashes, claw combo arcs, camera & hit-stop
export class VFXManager {
  constructor() {
    this.particles = [];
    this.slashes = [];
    this.shockwaves = [];
    this.afterimages = [];
    this.floatingTexts = [];
    this.ambientParticles = [];

    this.camera = {
      x: 0,
      y: 0,
      targetX: 0,
      targetY: 0,
      shakeTimer: 0,
      shakePower: 0,
      kickX: 0,
      kickY: 0,
    };

    this.hitStopTimer = 0;
    this.screenFlash = 0;
    this.screenFlashColor = '#ffffff';
  }

  triggerHitStop(duration = 0.055) {
    this.hitStopTimer = Math.max(this.hitStopTimer, duration);
  }

  shake(power = 7, duration = 0.18, dirX = 0, dirY = 0) {
    this.camera.shakePower = Math.max(this.camera.shakePower, power);
    this.camera.shakeTimer = Math.max(this.camera.shakeTimer, duration);
    this.camera.kickX = dirX * power * 1.4;
    this.camera.kickY = dirY * power * 1.4;
  }

  flashScreen(alpha = 0.35, color = '#e8f4ff') {
    this.screenFlash = Math.max(this.screenFlash, alpha);
    this.screenFlashColor = color;
  }

  spawnAfterimage(x, y, facing = 1, color = '#8ec8ff', isBoss = false) {
    this.afterimages.push({
      x,
      y,
      facing,
      color,
      isBoss,
      life: 0.24,
      maxLife: 0.24,
    });
  }

  initRoomAmbient(room) {
    this.ambientParticles = [];
    const density = room.hasRain ? 18000 : 25000;
    const count = Math.min(130, Math.floor((room.width * room.height) / density));
    for (let i = 0; i < count; i++) {
      this.ambientParticles.push(this._makeAmbientParticle(room, true));
    }
  }

  _makeAmbientParticle(room, randomY = false) {
    const biome = room.biome;
    if (biome === 'rain' || room.hasRain) {
      return {
        type: 'rain',
        x: Math.random() * (room.width + 200),
        y: randomY ? Math.random() * room.height : -20,
        vx: -105 - Math.random() * 45,
        vy: 720 + Math.random() * 240,
        len: 16 + Math.random() * 16,
        alpha: 0.2 + Math.random() * 0.25,
      };
    }
    if (biome === 'fungal') {
      return {
        type: 'spore',
        x: Math.random() * room.width,
        y: randomY ? Math.random() * room.height : room.height + 10,
        vx: (Math.random() - 0.5) * 18,
        vy: -14 - Math.random() * 22,
        r: 1.8 + Math.random() * 3.2,
        phase: Math.random() * Math.PI * 2,
        color: Math.random() < 0.6 ? '#5ef2d6' : '#8ef7a4',
        alpha: 0.38 + Math.random() * 0.45,
      };
    }
    if (biome === 'sanctum' || biome === 'boss') {
      return {
        type: 'void_mote',
        x: Math.random() * room.width,
        y: randomY ? Math.random() * room.height : room.height + 10,
        vx: (Math.random() - 0.5) * 16,
        vy: -18 - Math.random() * 28,
        r: 2 + Math.random() * 4.5,
        phase: Math.random() * Math.PI * 2,
        color: biome === 'boss' && Math.random() < 0.38 ? '#d86cff' : '#080b14',
        outline: biome === 'boss' ? '#c880ff' : '#738ec7',
        alpha: 0.48 + Math.random() * 0.4,
      };
    }
    const isFirefly = Math.random() < 0.38;
    return {
      type: isFirefly ? 'firefly' : 'ash',
      x: Math.random() * room.width,
      y: Math.random() * room.height,
      vx: (Math.random() - 0.5) * 20,
      vy: (Math.random() - 0.5) * 14 - 4,
      r: isFirefly ? 2.4 + Math.random() * 2.2 : 1.2 + Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2,
      color: isFirefly ? '#dcf6ff' : '#8ca0c4',
      alpha: isFirefly ? 0.72 : 0.26,
    };
  }

  spawnSlashArc(x, y, dir, isLong = false, color = '#ffffff', comboStep = 0) {
    this.slashes.push({
      x,
      y,
      dir,
      color,
      comboStep,
      timer: 0,
      duration: 0.135,
      scale: isLong ? 1.28 : 1.0,
    });
  }

  spawnShockwave(x, y, maxRadius = 110, color = '#e8f4ff', duration = 0.28) {
    this.shockwaves.push({
      x,
      y,
      maxRadius,
      color,
      timer: 0,
      duration,
    });
  }

  spawnBurst(x, y, opts = {}) {
    const {
      count = 12,
      color = '#ffffff',
      speedMin = 60,
      speedMax = 280,
      angleMin = 0,
      angleMax = Math.PI * 2,
      gravity = 380,
      sizeMin = 2,
      sizeMax = 5.5,
      lifeMin = 0.22,
      lifeMax = 0.55,
      glow = false,
      shape = 'circle',
    } = opts;

    for (let i = 0; i < count; i++) {
      const ang = angleMin + Math.random() * (angleMax - angleMin);
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      const life = lifeMin + Math.random() * (lifeMax - lifeMin);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        gravity,
        size: sizeMin + Math.random() * (sizeMax - sizeMin),
        color,
        life,
        maxLife: life,
        glow,
        shape,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 12,
      });
    }
  }

  spawnPogoSparks(x, y) {
    this.spawnShockwave(x, y, 62, '#ffffff', 0.18);
    this.spawnBurst(x, y, {
      count: 18,
      color: '#fff6d6',
      speedMin: 150,
      speedMax: 410,
      angleMin: -Math.PI * 0.92,
      angleMax: -Math.PI * 0.08,
      gravity: 520,
      sizeMin: 2,
      sizeMax: 4.8,
      lifeMin: 0.16,
      lifeMax: 0.38,
      glow: true,
      shape: 'spark',
    });
  }

  spawnVoidTrail(x, y, count = 4) {
    this.spawnBurst(x, y, {
      count,
      color: '#06080f',
      speedMin: 15,
      speedMax: 95,
      gravity: -50,
      sizeMin: 4,
      sizeMax: 10,
      lifeMin: 0.22,
      lifeMax: 0.45,
      shape: 'void',
    });
  }

  spawnFloatingText(x, y, text, color = '#eef6ff') {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 1.4,
      maxLife: 1.4,
    });
  }

  snapCamera(player, room, viewW, viewH) {
    this.camera.x = Math.max(0, Math.min(room.width - viewW, player.x - viewW / 2));
    this.camera.y = Math.max(0, Math.min(room.height - viewH, player.y - viewH / 2));
    this.camera.targetX = this.camera.x;
    this.camera.targetY = this.camera.y;
  }

  updateCamera(dt, player, room, viewW, viewH) {
    const lookAheadX = player.facing * 78 + player.vx * 0.08;
    const lookAheadY = player.vy > 280 ? 54 : -22;

    const desiredX = player.x + lookAheadX - viewW / 2;
    const desiredY = player.y + lookAheadY - viewH / 2;

    const clampedX = room.width <= viewW
      ? (room.width - viewW) / 2
      : Math.max(0, Math.min(room.width - viewW, desiredX));
    const clampedY = room.height <= viewH
      ? (room.height - viewH) / 2
      : Math.max(0, Math.min(room.height - viewH, desiredY));

    const smooth = 1 - Math.exp(-11.5 * dt);
    this.camera.x += (clampedX - this.camera.x) * smooth;
    this.camera.y += (clampedY - this.camera.y) * smooth;

    this.camera.kickX *= Math.exp(-16 * dt);
    this.camera.kickY *= Math.exp(-16 * dt);

    if (this.camera.shakeTimer > 0) {
      this.camera.shakeTimer = Math.max(0, this.camera.shakeTimer - dt);
      if (this.camera.shakeTimer === 0) this.camera.shakePower = 0;
    }
  }

  getCameraOffset() {
    let sx = this.camera.kickX;
    let sy = this.camera.kickY;
    if (this.camera.shakeTimer > 0) {
      const p = this.camera.shakePower * Math.min(1, this.camera.shakeTimer * 6);
      sx += (Math.random() * 2 - 1) * p;
      sy += (Math.random() * 2 - 1) * p;
    }
    return {
      x: Math.round(this.camera.x + sx),
      y: Math.round(this.camera.y + sy),
    };
  }

  update(dt, room) {
    if (this.screenFlash > 0) {
      this.screenFlash = Math.max(0, this.screenFlash - dt * 2.2);
    }

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].timer += dt;
      if (this.slashes[i].timer >= this.slashes[i].duration) this.slashes.splice(i, 1);
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      this.shockwaves[i].timer += dt;
      if (this.shockwaves[i].timer >= this.shockwaves[i].duration) this.shockwaves.splice(i, 1);
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 26 * dt;
      ft.life -= dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
    }

    if (room) {
      for (let i = 0; i < this.ambientParticles.length; i++) {
        const a = this.ambientParticles[i];
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        if (a.phase !== undefined) {
          a.phase += dt * 2.2;
          a.x += Math.sin(a.phase) * 12 * dt;
        }
        if (a.type === 'rain') {
          if (a.y > room.height - 165) {
            // Occasional crisp raindrop splash on wet stone floor!
            if (Math.random() < 0.22 && this.particles.length < 180) {
              this.particles.push({
                x: a.x,
                y: room.height - 180,
                vx: (Math.random() - 0.5) * 70,
                vy: -60 - Math.random() * 55,
                gravity: 360,
                size: 1.6,
                color: '#bfe6ff',
                life: 0.16,
                maxLife: 0.16,
                glow: false,
                shape: 'spark',
                rot: 0,
                vrot: 0,
              });
            }
            a.x = Math.random() * (room.width + 220);
            a.y = -20;
          }
        } else {
          if (a.x < -30) a.x = room.width + 25;
          if (a.x > room.width + 30) a.x = -25;
          if (a.y < -30) a.y = room.height + 25;
          if (a.y > room.height + 30) a.y = -25;
        }
      }
    }
  }

  drawAmbient(ctx, cam) {
    ctx.save();
    for (const a of this.ambientParticles) {
      const sx = a.x - cam.x;
      const sy = a.y - cam.y;
      if (sx < -40 || sx > 1320 || sy < -40 || sy > 760) continue;

      if (a.type === 'rain') {
        ctx.strokeStyle = `rgba(180, 220, 255, ${a.alpha})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + a.vx * 0.022, sy + a.len);
        ctx.stroke();
      } else if (a.type === 'void_mote') {
        ctx.globalAlpha = a.alpha * (0.65 + 0.35 * Math.sin(a.phase));
        ctx.fillStyle = a.color;
        ctx.strokeStyle = a.outline;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(sx, sy, a.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        const pulse = 0.55 + 0.45 * Math.sin(a.phase || 0);
        ctx.globalAlpha = a.alpha * pulse;
        ctx.fillStyle = a.color;
        ctx.beginPath();
        ctx.arc(sx, sy, a.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawAfterimages(ctx, cam) {
    if (this.afterimages.length === 0) return;
    ctx.save();
    for (const ai of this.afterimages) {
      const t = ai.life / ai.maxLife;
      const sx = ai.x - cam.x;
      const sy = ai.y - cam.y;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.scale(ai.facing, 1);
      ctx.globalAlpha = t * 0.38;
      ctx.fillStyle = ai.color;

      if (ai.isBoss) {
        ctx.beginPath();
        ctx.ellipse(0, -45, 22, 42, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Sleek Void-Cat silhouette ghost!
        ctx.beginPath();
        ctx.ellipse(0, -16, 10, 12, 0, 0, Math.PI * 2);
        ctx.arc(1, -30, 10, 0, Math.PI * 2);
        ctx.moveTo(-8, -34);
        ctx.lineTo(-11, -47);
        ctx.lineTo(-2, -37);
        ctx.moveTo(2, -37);
        ctx.lineTo(9, -48);
        ctx.lineTo(9, -34);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  drawGameplay(ctx, cam) {
    ctx.save();

    // Shockwaves
    for (const sw of this.shockwaves) {
      const t = sw.timer / sw.duration;
      const r = sw.maxRadius * (1 - Math.pow(1 - t, 3));
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = (1 - t) * 0.88;
      ctx.lineWidth = Math.max(1.5, (1 - t) * 5.5);
      ctx.beginPath();
      ctx.arc(sw.x - cam.x, sw.y - cam.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Hollow Knight-style triple feline claw crescent slash with combo tilt & bloom!
    for (const s of this.slashes) {
      const t = s.timer / s.duration;
      const alpha = Math.sin((1 - t) * Math.PI * 0.5);
      ctx.save();
      ctx.translate(s.x - cam.x, s.y - cam.y);
      let rot = 0;
      if (s.dir === 'left') rot = Math.PI;
      else if (s.dir === 'up') rot = -Math.PI / 2;
      else if (s.dir === 'down') rot = Math.PI / 2;

      // Subtle alternating diagonal tilt on horizontal combo slashes
      if (s.dir === 'left' || s.dir === 'right') {
        const tilt = s.comboStep === 1 ? -0.14 : s.comboStep === 2 ? 0.14 : 0;
        rot += tilt;
      }

      ctx.rotate(rot);
      ctx.scale(s.scale, s.scale);

      const sweep = 0.82 + t * 0.35;
      [-12, 0, 12].forEach((offsetY, idx) => {
        ctx.save();
        ctx.translate(0, offsetY * (1 - t * 0.4));
        ctx.globalAlpha = alpha * (idx === 1 ? 0.98 : 0.65);

        ctx.fillStyle = idx === 1 ? '#ffffff' : s.color;
        ctx.shadowColor = s.color;
        ctx.shadowBlur = idx === 1 ? 12 : 0;
        ctx.beginPath();
        const rx = idx === 1 ? 68 : 55;
        const ry = idx === 1 ? 35 : 26;
        ctx.ellipse(10 + t * 14, 0, rx, ry, 0, -sweep * 1.15, sweep * 1.15);
        ctx.ellipse(2 + t * 10, 0, rx * 0.78, ry * 0.72, 0, sweep * 1.1, -sweep * 1.1, true);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      });

      ctx.restore();
    }

    // Particles
    for (const p of this.particles) {
      const t = Math.max(0, p.life / p.maxLife);
      const sx = p.x - cam.x;
      const sy = p.y - cam.y;
      ctx.globalAlpha = t;

      if (p.shape === 'void') {
        ctx.fillStyle = '#05070d';
        ctx.strokeStyle = 'rgba(165, 195, 245, 0.5)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(sx, sy, p.size * t, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (p.shape === 'spark') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.2, p.size * 0.65 * t);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - p.vx * 0.032, sy - p.vy * 0.032);
        ctx.stroke();
      } else if (p.shape === 'shard') {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        const r = p.size * (0.4 + 0.6 * t);
        ctx.moveTo(0, -r * 1.4);
        ctx.lineTo(r, 0);
        ctx.lineTo(0, r * 1.4);
        ctx.lineTo(-r, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(sx, sy, p.size * t, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.font = '600 16px Georgia, serif';
    ctx.textAlign = 'center';
    for (const ft of this.floatingTexts) {
      ctx.globalAlpha = Math.min(1, ft.life / 0.4);
      ctx.fillStyle = ft.color;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
      ctx.shadowBlur = 6;
      ctx.fillText(ft.text, ft.x - cam.x, ft.y - cam.y);
      ctx.shadowBlur = 0;
    }

    ctx.restore();
  }
}
