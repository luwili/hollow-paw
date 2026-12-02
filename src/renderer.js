// Multi-layer Hollow Knight-style renderer:
// 1. Atmospheric gradient + Gothic Rose Stained-Glass Windows & Volumetric God-Rays
// 2. Organic carved stone platforms, shimmering rain puddles, royal banners, lanterns, benches, charms & relics
// 3. Foreground 1.26x Parallax Silhouettes passing before the camera
// 4. Additive / Screen soft radial lighting & bloom pass + vignette

import { CHARM_DEFS } from './world.js';

export class WorldRenderer {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.time = 0;

    this.lightCanvas = document.createElement('canvas');
    this.lightCanvas.width = width / 2;
    this.lightCanvas.height = height / 2;
    this.lightCtx = this.lightCanvas.getContext('2d');
  }

  update(dt) {
    this.time += dt;
  }

  _getBiomePalette(biome) {
    if (biome === 'fungal') {
      return {
        skyTop: '#06141c',
        skyBot: '#0d292f',
        farArch: '#0d232b',
        midPillar: '#12313a',
        stoneFill: '#0a171f',
        stoneInner: '#112530',
        stoneRim: '#3c888d',
        ambientDarkness: 'rgba(3, 10, 14, 0.53)',
      };
    }
    if (biome === 'sanctum') {
      return {
        skyTop: '#060510',
        skyBot: '#150f2b',
        farArch: '#141029',
        midPillar: '#1d163b',
        stoneFill: '#090814',
        stoneInner: '#131029',
        stoneRim: '#68569e',
        ambientDarkness: 'rgba(4, 3, 12, 0.58)',
      };
    }
    if (biome === 'boss') {
      return {
        skyTop: '#0c0617',
        skyBot: '#221138',
        farArch: '#1c0f2e',
        midPillar: '#2a1742',
        stoneFill: '#0b0714',
        stoneInner: '#180f2b',
        stoneRim: '#8856b8',
        ambientDarkness: 'rgba(7, 3, 14, 0.48)',
      };
    }
    return {
      skyTop: '#060a14',
      skyBot: '#111f38',
      farArch: '#0d172b',
      midPillar: '#152542',
      stoneFill: '#080e1a',
      stoneInner: '#101b30',
      stoneRim: '#466491',
      ambientDarkness: 'rgba(4, 7, 15, 0.51)',
    };
  }

  drawBackground(ctx, world, cam) {
    const room = world.room;
    const pal = this._getBiomePalette(room.biome);

    const bgGrad = ctx.createLinearGradient(0, 0, 0, this.height);
    bgGrad.addColorStop(0, pal.skyTop);
    bgGrad.addColorStop(1, pal.skyBot);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Distant Pale Moon / Eclipse Sun
    if (room.id === 'rooftop' || room.id === 'cathedral' || room.id === 'rain_spire') {
      const moonX = 920 - cam.x * 0.05;
      const moonY = 175 - cam.y * 0.04;
      ctx.save();
      const moonGrad = ctx.createRadialGradient(moonX, moonY, 10, moonX, moonY, 195);
      if (room.id === 'cathedral') {
        moonGrad.addColorStop(0, 'rgba(240, 180, 255, 0.48)');
        moonGrad.addColorStop(0.45, 'rgba(170, 80, 240, 0.18)');
        moonGrad.addColorStop(1, 'rgba(20, 8, 35, 0)');
      } else {
        moonGrad.addColorStop(0, 'rgba(225, 242, 255, 0.4)');
        moonGrad.addColorStop(0.45, 'rgba(125, 180, 245, 0.14)');
        moonGrad.addColorStop(1, 'rgba(10, 18, 36, 0)');
      }
      ctx.fillStyle = moonGrad;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 195, 0, Math.PI * 2);
      ctx.fill();

      if (room.id === 'cathedral') {
        ctx.fillStyle = '#0c0617';
        ctx.strokeStyle = 'rgba(240, 185, 255, 0.78)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(moonX, moonY, 48, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Parallax Stained-Glass Gothic Rose Windows + Slanted Volumetric Light Rays!
    if (room.hasRoseWindow) {
      ctx.save();
      const winSpacing = 760;
      const startW = Math.floor((cam.x * 0.14) / winSpacing);
      for (let i = startW; i < startW + 3; i++) {
        const wx = 420 + i * winSpacing - cam.x * 0.14;
        const wy = 240 - cam.y * 0.08;
        const glowColor = room.biome === 'boss' || room.biome === 'sanctum'
          ? 'rgba(195, 120, 255, 0.09)'
          : 'rgba(145, 200, 255, 0.08)';
        const strokeCol = room.biome === 'boss' || room.biome === 'sanctum'
          ? 'rgba(185, 125, 245, 0.22)'
          : 'rgba(135, 185, 240, 0.2)';

        // Slanted cathedral light beam
        const rayGrad = ctx.createLinearGradient(wx, wy, wx - 160, wy + 520);
        rayGrad.addColorStop(0, glowColor);
        rayGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(wx - 78, wy);
        ctx.lineTo(wx + 78, wy);
        ctx.lineTo(wx - 60, wy + 540);
        ctx.lineTo(wx - 250, wy + 540);
        ctx.closePath();
        ctx.fill();

        // Ornate Gothic Rose Window Wheel
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(wx, wy, 78, 0, Math.PI * 2);
        ctx.arc(wx, wy, 48, 0, Math.PI * 2);
        for (let p = 0; p < 8; p++) {
          const a = (p * Math.PI) / 4;
          ctx.moveTo(wx, wy);
          ctx.lineTo(wx + Math.cos(a) * 78, wy + Math.sin(a) * 78);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // Parallax Layer 1 (0.18x): Giant Gothic Arches / Giant Cavern Shrooms
    ctx.save();
    ctx.fillStyle = pal.farArch;
    const archSpacing = 320;
    const startArch = Math.floor((cam.x * 0.18) / archSpacing) - 1;
    for (let i = startArch; i < startArch + 7; i++) {
      const ax = i * archSpacing - cam.x * 0.18;
      if (room.biome === 'fungal') {
        ctx.fillRect(ax + 115, 220, 34, 520);
        ctx.beginPath();
        ctx.ellipse(ax + 132, 225, 115, 42, 0, Math.PI, 0);
        ctx.fill();
      } else {
        ctx.fillRect(ax, 80, 44, 680);
        ctx.beginPath();
        ctx.moveTo(ax + 22, 220);
        ctx.quadraticCurveTo(ax + archSpacing * 0.5, 60, ax + archSpacing + 22, 220);
        ctx.lineTo(ax + archSpacing + 22, 160);
        ctx.quadraticCurveTo(ax + archSpacing * 0.5, 10, ax + 22, 160);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();

    // Parallax Layer 2 (0.38x): Misty Pillars
    ctx.save();
    ctx.fillStyle = pal.midPillar;
    const pilSpacing = 440;
    const startPil = Math.floor((cam.x * 0.38) / pilSpacing) - 1;
    for (let i = startPil; i < startPil + 6; i++) {
      const px = i * pilSpacing - cam.x * 0.38;
      ctx.fillRect(px + 60, 0, 58, this.height);
      ctx.fillRect(px + 48, 190, 82, 14);
      ctx.fillRect(px + 48, 490, 82, 14);
    }

    const mist = ctx.createLinearGradient(0, this.height * 0.45, 0, this.height);
    mist.addColorStop(0, 'rgba(15, 28, 52, 0)');
    mist.addColorStop(1, room.biome === 'fungal' ? 'rgba(28, 95, 95, 0.24)' : 'rgba(24, 42, 78, 0.25)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.restore();
  }

  drawWorld(ctx, world, cam, player) {
    const room = world.room;
    const pal = this._getBiomePalette(room.biome);

    ctx.save();

    // 1. Background decorations (chains, royal banners, stalactites, puddles, grass, mini mushrooms)
    for (const d of world.decorations) {
      const dx = d.x - cam.x;
      const dy = d.y - cam.y;
      if (dx < -300 || dx > this.width + 300 || dy < -200 || dy > this.height + 200) continue;

      if (d.kind === 'chain') {
        const sway = Math.sin(this.time * 1.6 + d.swayPhase) * 4;
        ctx.strokeStyle = '#283959';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(dx, dy);
        ctx.quadraticCurveTo(dx + sway, dy + d.len * 0.5, dx + sway * 1.5, dy + d.len);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (d.kind === 'banner') {
        const sway = Math.sin(this.time * 2.1 + d.swayPhase) * 7;
        ctx.fillStyle = room.biome === 'boss' || room.biome === 'sanctum' ? '#2c1745' : '#182848';
        ctx.strokeStyle = room.biome === 'boss' ? '#9e62d8' : '#4d6ea3';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(dx - 16, dy);
        ctx.lineTo(dx + 16, dy);
        ctx.lineTo(dx + 14 + sway, dy + d.len * 0.72);
        ctx.lineTo(dx + sway * 1.1, dy + d.len * 0.58);
        ctx.lineTo(dx - 14 + sway, dy + d.len * 0.72);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (d.kind === 'stalactite') {
        ctx.fillStyle = pal.stoneFill;
        ctx.beginPath();
        ctx.moveTo(dx - 11, dy);
        ctx.lineTo(dx + 11, dy);
        ctx.lineTo(dx, dy + d.len * 0.55);
        ctx.closePath();
        ctx.fill();
      } else if (d.kind === 'grass') {
        const wind = Math.sin(this.time * 3 + d.x * 0.05) * 2.5;
        ctx.strokeStyle = pal.stoneRim;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(dx, dy);
        ctx.quadraticCurveTo(dx + d.lean * 0.5, dy - d.h * 0.6, dx + d.lean + wind, dy - d.h);
        ctx.stroke();
      } else if (d.kind === 'mini_shroom') {
        ctx.strokeStyle = '#2b6668';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(dx, dy);
        ctx.lineTo(dx, dy - d.h);
        ctx.stroke();
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.arc(dx, dy - d.h, 6.5, Math.PI, 0);
        ctx.fill();
      } else if (d.kind === 'gothic_post') {
        ctx.strokeStyle = '#32486e';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(dx, dy);
        ctx.lineTo(dx, dy - d.h);
        ctx.moveTo(dx - 4, dy - d.h + 6);
        ctx.lineTo(dx, dy - d.h - 4);
        ctx.lineTo(dx + 4, dy - d.h + 6);
        ctx.stroke();
      }
    }

    // 2. Spikes
    if (room.spikes) {
      for (const sp of room.spikes) {
        const sx = sp.x - cam.x;
        const sy = sp.y - cam.y;
        const toothW = 16;
        const count = Math.floor(sp.w / toothW);
        ctx.fillStyle = '#1b263b';
        ctx.strokeStyle = '#a9c4eb';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const tx = sx + i * toothW;
          if (sp.dir === 'down') {
            ctx.moveTo(tx, sy);
            ctx.lineTo(tx + toothW * 0.5, sy + sp.h);
            ctx.lineTo(tx + toothW, sy);
          } else {
            ctx.moveTo(tx, sy + sp.h);
            ctx.lineTo(tx + toothW * 0.5, sy);
            ctx.lineTo(tx + toothW, sy + sp.h);
          }
        }
        ctx.fill();
        ctx.stroke();
      }
    }

    // 3. Solid Platforms with carved stone blocks & mossy/beveled upper rims
    for (const p of room.platforms) {
      const px = p.x - cam.x;
      const py = p.y - cam.y;
      if (px + p.w < -20 || px > this.width + 20 || py + p.h < -20 || py > this.height + 20) continue;

      ctx.fillStyle = pal.stoneFill;
      ctx.fillRect(px, py, p.w, p.h);

      // Subtle carved ashlar stone block joints along top edge
      if (p.y > 55 && p.w >= 90) {
        ctx.fillStyle = pal.stoneInner;
        const blockW = 48;
        const blocks = Math.floor((p.w - 8) / blockW);
        for (let b = 0; b < blocks; b++) {
          ctx.fillRect(px + 5 + b * blockW, py + 4, blockW - 4, Math.min(14, p.h - 8));
        }
      }

      ctx.strokeStyle = pal.stoneRim;
      ctx.lineWidth = 2.4;
      ctx.strokeRect(px + 1, py + 1, p.w - 2, p.h - 2);

      if (p.y > 55) {
        ctx.fillStyle = pal.stoneRim;
        ctx.globalAlpha = 0.42;
        ctx.fillRect(px + 2, py + 2, p.w - 4, 5);
        ctx.globalAlpha = 1;
      }
    }

    // 3b. Shimmering Rain Puddles on top of stone floors!
    for (const d of world.decorations) {
      if (d.kind !== 'puddle') continue;
      const px = d.x - cam.x;
      const py = d.y - cam.y;
      if (px + d.w < -20 || px > this.width + 20) continue;

      const pg = ctx.createLinearGradient(px, py, px + d.w, py);
      pg.addColorStop(0, 'rgba(130, 195, 255, 0)');
      pg.addColorStop(0.25, 'rgba(155, 215, 255, 0.36)');
      pg.addColorStop(0.75, 'rgba(155, 215, 255, 0.36)');
      pg.addColorStop(1, 'rgba(130, 195, 255, 0)');
      ctx.fillStyle = pg;
      ctx.fillRect(px, py - 2, d.w, 4);

      // Animated expanding raindrop ripple rings!
      for (let r = 0; r < 3; r++) {
        const phase = (this.time * 1.4 + r * 0.33 + d.x * 0.01) % 1;
        const rx = px + d.w * (0.22 + r * 0.28);
        ctx.strokeStyle = `rgba(215, 240, 255, ${(1 - phase) * 0.55})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(rx, py, 4 + phase * 22, 1.2 + phase * 3.2, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 4. Bouncy Bioluminescent Mushrooms
    if (room.bouncyMushrooms) {
      for (const m of room.bouncyMushrooms) {
        const mx = m.x - cam.x;
        const my = m.y - cam.y;
        const sq = m.squish || 0;
        ctx.save();
        ctx.translate(mx, my);
        ctx.scale(1 + sq * 0.45, 1 - sq * 0.35);

        ctx.fillStyle = '#183b40';
        ctx.fillRect(-10, -14, 20, 22);

        ctx.fillStyle = '#2de0c4';
        ctx.strokeStyle = '#b8fff0';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, -12, m.r, m.r * 0.62, 0, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // 5. Shadow Gates
    if (room.shadowGates) {
      for (const sg of room.shadowGates) {
        const gx = sg.x - cam.x;
        const gy = sg.y - cam.y;

        ctx.save();
        const grad = ctx.createLinearGradient(gx - 8, 0, gx + sg.w + 8, 0);
        grad.addColorStop(0, 'rgba(180, 110, 255, 0)');
        grad.addColorStop(0.25, 'rgba(160, 90, 245, 0.55)');
        grad.addColorStop(0.5, '#030408');
        grad.addColorStop(0.75, 'rgba(160, 90, 245, 0.55)');
        grad.addColorStop(1, 'rgba(180, 110, 255, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(gx - 8, gy, sg.w + 16, sg.h);

        ctx.fillStyle = '#030408';
        ctx.fillRect(gx + 4, gy, sg.w - 8, sg.h);

        ctx.fillStyle = '#c98cff';
        for (let i = 0; i < 6; i++) {
          const wy = gy + ((this.time * 80 + i * 34) % sg.h);
          const wx = gx + sg.w * 0.5 + Math.sin(this.time * 5 + i) * 6;
          ctx.beginPath();
          ctx.arc(wx, wy, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // 6. Shortcut Gates & Boss Gate
    if (room.shortcutGates) {
      for (const gate of room.shortcutGates) {
        const opened = world.collectedItems.has(gate.id);
        if (!opened) {
          const gx = gate.x - cam.x;
          const gy = gate.y - cam.y;
          ctx.fillStyle = '#182236';
          ctx.strokeStyle = '#6f89b5';
          ctx.lineWidth = 2;
          ctx.fillRect(gx, gy, gate.w, gate.h);
          ctx.strokeRect(gx, gy, gate.w, gate.h);
        }
        const lx = gate.leverX - cam.x;
        const ly = gate.leverY - cam.y;
        ctx.strokeStyle = '#b8d0f0';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx + (opened ? 16 : -16), ly - 32);
        ctx.stroke();
      }
    }

    if (world.bossGateClosed && room.bossArena) {
      const ba = room.bossArena;
      const gx = ba.gateX - cam.x;
      const gy = ba.gateY - cam.y;
      ctx.fillStyle = '#120b21';
      ctx.strokeStyle = '#c98cff';
      ctx.lineWidth = 3;
      ctx.fillRect(gx, gy, ba.gateW, ba.gateH);
      ctx.strokeRect(gx, gy, ba.gateW, ba.gateH);
    }

    // 7. Street Lanterns
    if (room.lanterns) {
      for (const l of room.lanterns) {
        const lx = l.x - cam.x;
        const ly = l.y - cam.y;
        ctx.strokeStyle = '#24334d';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx, ly - l.height);
        ctx.quadraticCurveTo(lx, ly - l.height - 14, lx + 14, ly - l.height - 10);
        ctx.stroke();

        ctx.fillStyle = l.color;
        ctx.beginPath();
        ctx.arc(lx + 14, ly - l.height - 4, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(lx + 14 + Math.sin(this.time * 5 + l.x) * 2, ly - l.height - 4, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 8. Lore Tablets
    if (room.loreTablets) {
      for (const tab of room.loreTablets) {
        const tx = tab.x - cam.x;
        const ty = tab.y - cam.y;
        ctx.fillStyle = '#18243b';
        ctx.strokeStyle = '#8eb4e6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(tx - 20, ty);
        ctx.lineTo(tx - 16, ty - 52);
        ctx.quadraticCurveTo(tx, ty - 68, tx + 16, ty - 52);
        ctx.lineTo(tx + 20, ty);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(200, 235, 255, 0.65)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(tx - 8, ty - 42);
        ctx.lineTo(tx + 8, ty - 42);
        ctx.moveTo(tx - 10, ty - 32);
        ctx.lineTo(tx + 10, ty - 32);
        ctx.moveTo(tx - 6, ty - 22);
        ctx.lineTo(tx + 6, ty - 22);
        ctx.stroke();
      }
    }

    // 9. Warm Cozy Benches
    if (room.benches) {
      for (const b of room.benches) {
        const bx = b.x - cam.x;
        const by = b.y - cam.y;

        ctx.fillStyle = '#172133';
        ctx.strokeStyle = '#8fa9cf';
        ctx.lineWidth = 2;
        ctx.fillRect(bx - 34, by - 28, 68, 14);
        ctx.strokeRect(bx - 34, by - 28, 68, 14);

        ctx.fillStyle = '#6b3b5b';
        ctx.strokeStyle = '#ffcf7d';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(bx, by - 14, 22, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#172133';
        ctx.fillRect(bx - 30, by - 14, 6, 14);
        ctx.fillRect(bx + 24, by - 14, 6, 14);

        if (!player.restingOnBench && Math.hypot(player.x - b.x, player.y - b.y) < 72) {
          ctx.fillStyle = '#fff3d6';
          ctx.font = '600 14px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.fillText('✦ Отдых (↑ / W / Кнопка Отдыха)', bx, by - 58 + Math.sin(this.time * 4) * 3);
        }
      }
    }

    // 10. Ability Relic Pedestals
    if (room.relics) {
      for (const rel of room.relics) {
        const rx = rel.x - cam.x;
        const ry = rel.y - cam.y;
        const taken = world.collectedItems.has(rel.id);

        ctx.fillStyle = '#131d30';
        ctx.strokeStyle = '#6d8bb8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(rx - 28, ry);
        ctx.lineTo(rx - 20, ry - 32);
        ctx.lineTo(rx + 20, ry - 32);
        ctx.lineTo(rx + 28, ry);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        if (!taken) {
          const bob = Math.sin(this.time * 3.5) * 6;
          ctx.save();
          ctx.translate(rx, ry - 58 + bob);
          ctx.fillStyle = '#ffffff';
          ctx.shadowColor = rel.color;
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.arc(0, 0, 14, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = rel.color;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, 22 + Math.sin(this.time * 6) * 3, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          if (Math.hypot(player.x - rel.x, player.y - rel.y) < 82) {
            ctx.fillStyle = '#ffffff';
            ctx.font = '600 15px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.fillText('✦ Поглотить Дар (↑ / W / Кнопка Дара)', rx, ry - 98);
          }
        }
      }
    }

    // 11. Breakable Props, Mask Shards & Collectible Collar Charms!
    for (const prop of world.activeProps) {
      const px = prop.x - cam.x;
      const py = prop.y - cam.y;
      if (prop.hitFlash > 0) prop.hitFlash = Math.max(0, prop.hitFlash - 0.016);

      ctx.save();
      ctx.translate(px, py);
      if (prop.type === 'mask_shard') {
        const bob = Math.sin(this.time * 3.2) * 5;
        ctx.translate(0, -24 + bob);
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#bfe8ff';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.moveTo(-9, -6);
        ctx.lineTo(-11, -18);
        ctx.lineTo(-2, -10);
        ctx.moveTo(2, -10);
        ctx.lineTo(11, -18);
        ctx.lineTo(9, -6);
        ctx.fill();
      } else if (prop.type === 'charm') {
        const cDef = CHARM_DEFS.find((c) => c.id === prop.charmId);
        const bob = Math.sin(this.time * 3.8 + 1) * 5;
        ctx.translate(0, -24 + bob);
        ctx.fillStyle = cDef?.color || '#ffe08c';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.shadowColor = cDef?.color || '#ffe08c';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = cDef?.color || '#ffe08c';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, 17 + Math.sin(this.time * 5) * 2, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = prop.hitFlash > 0 ? '#ffffff' : '#58c8f2';
        ctx.strokeStyle = '#d4f6ff';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.lineTo(-18, -24);
        ctx.lineTo(-6, -34);
        ctx.lineTo(0, -14);
        ctx.lineTo(6, -40);
        ctx.lineTo(16, -22);
        ctx.lineTo(12, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  // Hollow Knight signature 1.26x foreground silhouette depth layer!
  drawForegroundSilhouettes(ctx, world, cam) {
    if (!world.foregroundSilhouettes || world.foregroundSilhouettes.length === 0) return;
    ctx.save();
    ctx.fillStyle = 'rgba(2, 4, 10, 0.88)';
    for (const fg of world.foregroundSilhouettes) {
      const fx = fg.x - cam.x * 1.26;
      if (fx < -120 || fx > this.width + 120) continue;

      if (fg.top) {
        ctx.beginPath();
        ctx.moveTo(fx - 26, 0);
        ctx.lineTo(fx + 26, 0);
        ctx.lineTo(fx + Math.sin(this.time * 1.4 + fg.x) * 6, fg.h);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(fx - 34, this.height);
        ctx.lineTo(fx + 34, this.height);
        ctx.lineTo(fx + 8, this.height - fg.h);
        ctx.lineTo(fx, this.height - fg.h - 22);
        ctx.lineTo(fx - 8, this.height - fg.h);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawLightingAndVignette(ctx, world, cam, player, boss, vfx) {
    const room = world.room;
    const pal = this._getBiomePalette(room.biome);
    const lctx = this.lightCtx;
    const lw = this.lightCanvas.width;
    const lh = this.lightCanvas.height;

    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, lw, lh);
    lctx.fillStyle = pal.ambientDarkness;
    lctx.fillRect(0, 0, lw, lh);

    lctx.globalCompositeOperation = 'destination-out';

    const punchLight = (wx, wy, radius) => {
      const sx = (wx - cam.x) * 0.5;
      const sy = (wy - cam.y) * 0.5;
      const r = radius * 0.5;
      if (sx + r < 0 || sx - r > lw || sy + r < 0 || sy - r > lh) return;
      const g = lctx.createRadialGradient(sx, sy, r * 0.08, sx, sy, r);
      g.addColorStop(0, 'rgba(0, 0, 0, 0.96)');
      g.addColorStop(0.55, 'rgba(0, 0, 0, 0.52)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(sx, sy, r, 0, Math.PI * 2);
      lctx.fill();
    };

    const playerLightRadius = 235 + (player.soul / 100) * 70 + (player.isFocusing ? 55 : 0);
    punchLight(player.x, player.y - 20, playerLightRadius);

    if (room.lanterns) {
      for (const l of room.lanterns) punchLight(l.x + 14, l.y - l.height - 4, 240);
    }
    if (room.bouncyMushrooms) {
      for (const m of room.bouncyMushrooms) punchLight(m.x, m.y - 14, 155);
    }
    if (room.relics) {
      for (const rel of room.relics) {
        if (!world.collectedItems.has(rel.id)) punchLight(rel.x, rel.y - 55, 250);
      }
    }
    for (const prop of world.activeProps) {
      punchLight(prop.x, prop.y - 20, 135);
    }
    if (boss && boss.active && !boss.defeated) {
      punchLight(boss.x, boss.y - 50, 275);
    }

    ctx.save();
    ctx.drawImage(this.lightCanvas, 0, 0, this.width, this.height);

    ctx.globalCompositeOperation = 'lighter';
    const addBloom = (wx, wy, radius, rgba) => {
      const sx = wx - cam.x;
      const sy = wy - cam.y;
      if (sx + radius < 0 || sx - radius > this.width || sy + radius < 0 || sy - radius > this.height) return;
      const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, radius);
      g.addColorStop(0, rgba);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, radius, 0, Math.PI * 2);
      ctx.fill();
    };

    addBloom(player.x, player.y - 22, 115, 'rgba(185, 220, 255, 0.12)');

    if (room.lanterns) {
      for (const l of room.lanterns) {
        const rgba = l.color === '#ffcf7d'
          ? 'rgba(255, 195, 105, 0.23)'
          : l.color === '#5ef2d6'
          ? 'rgba(80, 245, 210, 0.21)'
          : l.color === '#d875ff' || l.color === '#c98cff'
          ? 'rgba(205, 115, 255, 0.23)'
          : 'rgba(140, 205, 255, 0.19)';
        addBloom(l.x + 14, l.y - l.height - 4, 160, rgba);
      }
    }

    ctx.restore();

    // Foreground Silhouette Vignette
    ctx.save();
    const vig = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.5,
      this.height * 0.36,
      this.width * 0.5,
      this.height * 0.5,
      this.width * 0.66
    );
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    if (player.hp === 1) {
      const pulse = 0.55 + 0.2 * Math.sin(this.time * 6.5);
      vig.addColorStop(0.78, `rgba(28, 5, 20, ${pulse * 0.58})`);
      vig.addColorStop(1, 'rgba(5, 2, 10, 0.88)');
    } else {
      vig.addColorStop(0.8, 'rgba(2, 4, 10, 0.34)');
      vig.addColorStop(1, 'rgba(1, 2, 6, 0.8)');
    }
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.width, this.height);

    if (vfx.screenFlash > 0) {
      ctx.globalAlpha = vfx.screenFlash;
      ctx.fillStyle = vfx.screenFlashColor;
      ctx.fillRect(0, 0, this.width, this.height);
    }
    ctx.restore();
  }
}
