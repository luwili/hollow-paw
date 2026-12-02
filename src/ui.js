// Gothic Hollow Knight-inspired UI & HUD:
// - Feline Soul Vessel with sloshing liquid moon-milk
// - Cat-Eared Health Masks, Lunar Shards & Equipped Collar Charm Medallions
// - Interactive Map + Touch/Click Collar Charm Loadout Screen!

import { ROOM_DEFS, CHARM_DEFS } from './world.js';

export class UIManager {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.time = 0;

    this.areaBanner = null;
    this.bossBanner = null;
    this.relicModal = null;
    this.activeLore = null;

    this.displayedSoul = 45;
    this.victoryActive = false;
    this.victoryTimer = 0;

    // Clickable/tappable hit-boxes for Collar Charms on the Map/Charms screen
    this.charmHitRects = [];
  }

  showAreaBanner(title, subtitle) {
    this.areaBanner = { title, subtitle, timer: 0, duration: 3.4 };
  }

  showBossBanner(title, subtitle) {
    this.bossBanner = { title, subtitle, timer: 0, duration: 3.2 };
  }

  showRelicModal(relic) {
    this.relicModal = {
      title: relic.title,
      desc: relic.desc,
      color: relic.color,
      timer: 0,
    };
  }

  triggerVictory() {
    this.victoryActive = true;
    this.victoryTimer = 0;
  }

  update(dt, player) {
    this.time += dt;
    this.displayedSoul += (player.soul - this.displayedSoul) * Math.min(1, dt * 10);

    if (this.areaBanner) {
      this.areaBanner.timer += dt;
      if (this.areaBanner.timer >= this.areaBanner.duration) this.areaBanner = null;
    }
    if (this.bossBanner) {
      this.bossBanner.timer += dt;
      if (this.bossBanner.timer >= this.bossBanner.duration) this.bossBanner = null;
    }
    if (this.relicModal) {
      this.relicModal.timer += dt;
    }
    if (this.victoryActive) {
      this.victoryTimer += dt;
    }
  }

  // Handle touch/click on Charm cards inside the Map & Charms screen!
  handleMapPointerDown(canvasX, canvasY, player, audio, onChanged) {
    for (const item of this.charmHitRects) {
      if (
        canvasX >= item.x &&
        canvasX <= item.x + item.w &&
        canvasY >= item.y &&
        canvasY <= item.y + item.h
      ) {
        if (player.toggleCharm(item.id)) {
          audio.playMetallicClang(1.3);
          if (onChanged) onChanged();
        }
        return true;
      }
    }
    return false;
  }

  drawHUD(ctx, player, boss) {
    ctx.save();

    // 1. Feline Soul Vessel
    const vx = 68;
    const vy = 66;
    const vr = 34;

    ctx.fillStyle = '#090d17';
    ctx.strokeStyle = player.shadeGhost ? '#6e7c96' : '#dce8fa';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(vx - 28, vy - 18);
    ctx.lineTo(vx - 32, vy - 44);
    ctx.lineTo(vx - 11, vy - 31);
    ctx.moveTo(vx + 11, vy - 31);
    ctx.lineTo(vx + 32, vy - 44);
    ctx.lineTo(vx + 28, vy - 18);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(vx, vy, vr, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(vx, vy, vr - 3, 0, Math.PI * 2);
    ctx.clip();

    const fillRatio = Math.max(0, Math.min(1, this.displayedSoul / 100));
    const liquidTop = vy + vr - fillRatio * (vr * 2);

    ctx.fillStyle = this.displayedSoul >= 33 ? '#ffffff' : '#8cb2db';
    ctx.beginPath();
    ctx.moveTo(vx - vr, vy + vr);
    for (let x = -vr; x <= vr; x += 4) {
      const wave = Math.sin(this.time * 5.5 + x * 0.14) * (fillRatio > 0.03 ? 3 : 0);
      ctx.lineTo(vx + x, liquidTop + wave);
    }
    ctx.lineTo(vx + vr, vy + vr);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = this.displayedSoul >= 33 ? '#ffffff' : '#94abc9';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(vx, vy, vr, 0, Math.PI * 2);
    ctx.stroke();

    if (player.shadeGhost) {
      ctx.strokeStyle = '#1b2336';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(vx - 14, vy - 26);
      ctx.lineTo(vx - 2, vy - 8);
      ctx.lineTo(vx - 10, vy + 8);
      ctx.stroke();
    }

    // 2. Cat-Mask Health Icons
    for (let i = 0; i < player.maxHp; i++) {
      const mx = 128 + i * 38;
      const my = 50;
      const full = i < player.hp;
      this._drawCatMaskIcon(ctx, mx, my, full, player.hp === 1 && full);
    }

    // 3. Lunar Shards + Equipped Charm Medallions + Ability Badges
    ctx.fillStyle = '#cbe4ff';
    ctx.font = '600 17px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`✦ ${player.lunarShards}`, 124, 92);

    let badgeX = 205;
    for (const cDef of CHARM_DEFS) {
      if (player.hasCharm(cDef.id)) {
        ctx.save();
        ctx.fillStyle = '#0a1020';
        ctx.strokeStyle = cDef.color;
        ctx.lineWidth = 2;
        ctx.shadowColor = cDef.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(badgeX + 10, 86, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        badgeX += 26;
      }
    }

    badgeX += 6;
    if (player.abilities.wallClaw) {
      this._drawAbilityBadge(ctx, badgeX, 90, 'Когти Стен', '#64f5d8');
      badgeX += 110;
    }
    if (player.abilities.shadowDash) {
      this._drawAbilityBadge(ctx, badgeX, 90, 'Покров Тени', '#d88cff');
    } else {
      this._drawAbilityBadge(ctx, badgeX, 90, 'Рывок Ветра', '#9ed8ff');
    }

    // 4. Boss Health Bar
    if (boss && boss.active && !boss.defeated && boss.state !== 'intro') {
      const bw = 480;
      const bh = 11;
      const bx = (this.width - bw) / 2;
      const by = 62;

      ctx.fillStyle = 'rgba(8, 10, 20, 0.84)';
      ctx.strokeStyle = '#c5d8f7';
      ctx.lineWidth = 2;
      ctx.fillRect(bx - 4, by - 4, bw + 8, bh + 8);
      ctx.strokeRect(bx - 4, by - 4, bw + 8, bh + 8);

      const ratio = Math.max(0, boss.hp / boss.maxHp);
      const barGrad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      if (boss.phase === 2) {
        barGrad.addColorStop(0, '#a64dff');
        barGrad.addColorStop(1, '#ffd6ff');
      } else {
        barGrad.addColorStop(0, '#7eb8ff');
        barGrad.addColorStop(1, '#ffffff');
      }
      ctx.fillStyle = barGrad;
      ctx.fillRect(bx, by, bw * ratio, bh);

      ctx.fillStyle = '#e8f0ff';
      ctx.font = '600 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('РЫЦАРЬ-ФИЛИН ВЕСПЕР', this.width / 2, by - 10);
    }

    // 5. Lore Tablet Floating Panel (placed near upper-center so mobile controls never cover it!)
    if (this.activeLore) {
      this._drawLorePopup(ctx, this.activeLore);
    }

    if (this.areaBanner) {
      this._drawCalligraphicBanner(ctx, this.areaBanner, false);
    }
    if (this.bossBanner) {
      this._drawCalligraphicBanner(ctx, this.bossBanner, true);
    }

    if (this.relicModal) {
      this._drawRelicModal(ctx, this.relicModal);
    }

    ctx.restore();
  }

  _drawCatMaskIcon(ctx, x, y, full, pulseDanger) {
    ctx.save();
    const s = pulseDanger ? 1 + Math.sin(this.time * 10) * 0.12 : 1;
    ctx.translate(x, y);
    ctx.scale(s, s);

    ctx.fillStyle = full ? '#ffffff' : 'rgba(20, 28, 46, 0.75)';
    ctx.strokeStyle = full ? '#bdd6f7' : '#53688c';
    ctx.lineWidth = 1.8;

    if (full) {
      ctx.shadowColor = pulseDanger ? '#ff6b8b' : '#bfe4ff';
      ctx.shadowBlur = 9;
    }

    ctx.beginPath();
    ctx.ellipse(0, 2, 11, 10, 0, 0, Math.PI * 2);
    ctx.moveTo(-9, -4);
    ctx.lineTo(-11, -15);
    ctx.lineTo(-2, -7);
    ctx.moveTo(2, -7);
    ctx.lineTo(11, -15);
    ctx.lineTo(9, -4);
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.fillStyle = full ? '#080c16' : '#2a3854';
    ctx.beginPath();
    ctx.ellipse(-4, 2, 2.4, 3.4, 0.1, 0, Math.PI * 2);
    ctx.ellipse(4, 2, 2.4, 3.4, -0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawAbilityBadge(ctx, x, y, text, color) {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 15, 28, 0.75)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(x, y - 14, 102, 20, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = '600 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, x + 51, y);
    ctx.restore();
  }

  _drawCalligraphicBanner(ctx, b, isBoss) {
    const t = b.timer / b.duration;
    let alpha = 1;
    if (t < 0.18) alpha = t / 0.18;
    else if (t > 0.75) alpha = (1 - t) / 0.25;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    const cy = isBoss ? this.height * 0.25 : this.height * 0.21;

    ctx.textAlign = 'center';
    ctx.fillStyle = isBoss ? '#f0c4ff' : '#ffffff';
    ctx.shadowColor = isBoss ? '#b85cff' : '#8ac4ff';
    ctx.shadowBlur = 18;
    ctx.font = isBoss ? '700 42px Georgia, serif' : '600 36px Georgia, serif';
    ctx.fillText(b.title, this.width / 2, cy);
    ctx.shadowBlur = 0;

    const lineW = 220 * Math.min(1, t * 4);
    ctx.strokeStyle = '#dce8fa';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(this.width / 2 - lineW, cy + 14);
    ctx.lineTo(this.width / 2 - 12, cy + 14);
    ctx.moveTo(this.width / 2 + 12, cy + 14);
    ctx.lineTo(this.width / 2 + lineW, cy + 14);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(this.width / 2, cy + 8);
    ctx.lineTo(this.width / 2 + 7, cy + 14);
    ctx.lineTo(this.width / 2, cy + 20);
    ctx.lineTo(this.width / 2 - 7, cy + 14);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#bfd4f2';
    ctx.font = 'italic 18px Georgia, serif';
    ctx.fillText(b.subtitle, this.width / 2, cy + 42);
    ctx.restore();
  }

  _drawLorePopup(ctx, lore) {
    ctx.save();
    const w = 660;
    const h = 108;
    const x = (this.width - w) / 2;
    const y = 122;

    ctx.fillStyle = 'rgba(6, 10, 20, 0.9)';
    ctx.strokeStyle = '#9dbbe6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 17px Georgia, serif';
    ctx.fillText(`✦ ${lore.title} ✦`, this.width / 2, y + 30);

    ctx.fillStyle = '#cfe0f7';
    ctx.font = '14.5px Georgia, serif';
    this._wrapText(ctx, lore.text, this.width / 2, y + 56, w - 46, 21);
    ctx.restore();
  }

  _drawRelicModal(ctx, m) {
    ctx.save();
    ctx.fillStyle = 'rgba(3, 5, 12, 0.84)';
    ctx.fillRect(0, 0, this.width, this.height);

    const w = 620;
    const h = 250;
    const x = (this.width - w) / 2;
    const y = (this.height - h) / 2;

    ctx.fillStyle = '#090e1c';
    ctx.strokeStyle = m.color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = m.color;
    ctx.font = '600 14px Georgia, serif';
    ctx.fillText('ДРЕВНИЙ ДАР ПУСТОТЫ ПОЛУЧЕН', this.width / 2, y + 42);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 30px Georgia, serif';
    ctx.fillText(m.title, this.width / 2, y + 84);

    ctx.fillStyle = '#d4e4fa';
    ctx.font = '17px Georgia, serif';
    this._wrapText(ctx, m.desc, this.width / 2, y + 132, w - 70, 25);

    if (m.timer > 0.45) {
      ctx.fillStyle = '#fff3d1';
      ctx.font = 'italic 15px Georgia, serif';
      ctx.fillText('Нажми Прыжок / Когти / Коснись экрана, чтобы продолжить', this.width / 2, y + 218);
    }
    ctx.restore();
  }

  drawMapOverlay(ctx, world, player) {
    ctx.save();
    ctx.fillStyle = 'rgba(4, 7, 15, 0.92)';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 28px Georgia, serif';
    ctx.fillText('КАРТА РУИН И ОШЕЙНИК ПУСТОТЫ', this.width / 2, 58);

    ctx.fillStyle = '#9fb8de';
    ctx.font = 'italic 14px Georgia, serif';
    ctx.fillText('Нажми на открытый Амулет (или клавиши 1–4), чтобы надеть его • Карта / M — закрыть', this.width / 2, 84);

    // 1. Upper Region: Map of the 7 Rooms
    const cellW = 112;
    const cellH = 66;
    const originX = 250;
    const originY = 115;

    for (const key in ROOM_DEFS) {
      const r = ROOM_DEFS[key];
      const visited = world.visitedRooms.has(r.id);
      const rx = originX + r.mapPos.x * cellW;
      const ry = originY + r.mapPos.y * cellH;
      const rw = r.mapPos.w * cellW - 10;
      const rh = r.mapPos.h * cellH - 8;

      if (!visited) {
        ctx.strokeStyle = 'rgba(120, 150, 195, 0.22)';
        ctx.setLineDash([5, 5]);
        ctx.strokeRect(rx, ry, rw, rh);
        ctx.setLineDash([]);
        continue;
      }

      const biomeColor = r.biome === 'fungal'
        ? 'rgba(40, 145, 135, 0.45)'
        : r.biome === 'sanctum' || r.biome === 'boss'
        ? 'rgba(130, 75, 195, 0.48)'
        : 'rgba(55, 95, 155, 0.48)';

      ctx.fillStyle = biomeColor;
      ctx.strokeStyle = world.currentRoomId === r.id ? '#ffffff' : '#8cb0de';
      ctx.lineWidth = world.currentRoomId === r.id ? 3 : 1.6;
      ctx.beginPath();
      ctx.roundRect(rx, ry, rw, rh, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e8f2ff';
      ctx.font = '600 11.5px Georgia, serif';
      ctx.fillText(r.name, rx + rw / 2, ry + rh / 2 + 4);

      if (world.currentRoomId === r.id) {
        const px = rx + (player.x / r.width) * rw;
        const py = ry + (player.y / r.height) * rh;
        this._drawCatMaskIcon(ctx, px, py - 8, true, false);
      }
    }

    // 2. Lower Region: Interactive Collar Charms Loadout!
    ctx.fillStyle = '#ffe5a3';
    ctx.font = '600 18px Georgia, serif';
    ctx.fillText(
      `АМУЛЕТЫ ОШЕЙНИКА (Ячейки: ${player.equippedCharms.size} / ${player.maxCharmSlots})`,
      this.width / 2,
      432
    );

    this.charmHitRects = [];
    const cardW = 265;
    const cardH = 112;
    const gap = 18;
    const totalW = CHARM_DEFS.length * cardW + (CHARM_DEFS.length - 1) * gap;
    const startX = (this.width - totalW) / 2;
    const cardY = 454;

    CHARM_DEFS.forEach((c, idx) => {
      const cx = startX + idx * (cardW + gap);
      const unlocked = player.unlockedCharms.has(c.id);
      const equipped = player.hasCharm(c.id);

      this.charmHitRects.push({ id: c.id, x: cx, y: cardY, w: cardW, h: cardH });

      ctx.fillStyle = equipped
        ? 'rgba(32, 48, 82, 0.92)'
        : unlocked
        ? 'rgba(12, 18, 34, 0.88)'
        : 'rgba(8, 10, 18, 0.65)';
      ctx.strokeStyle = equipped ? c.color : unlocked ? 'rgba(165, 195, 240, 0.5)' : 'rgba(90, 110, 145, 0.25)';
      ctx.lineWidth = equipped ? 2.6 : 1.4;

      ctx.beginPath();
      ctx.roundRect(cx, cardY, cardW, cardH, 10);
      ctx.fill();
      ctx.stroke();

      // Medallion icon
      ctx.save();
      ctx.fillStyle = unlocked ? c.color : '#2a354d';
      if (equipped) {
        ctx.shadowColor = c.color;
        ctx.shadowBlur = 14;
      }
      ctx.beginPath();
      ctx.arc(cx + 28, cardY + 28, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.textAlign = 'left';
      ctx.fillStyle = unlocked ? '#ffffff' : '#6f82a6';
      ctx.font = '600 15px Georgia, serif';
      ctx.fillText(unlocked ? `[${idx + 1}] ${c.name}` : `[${idx + 1}] ??? (В руинах)`, cx + 48, cardY + 26);

      ctx.font = '12px Georgia, serif';
      ctx.fillStyle = equipped ? '#9effd6' : '#9fb8de';
      ctx.fillText(equipped ? '✦ НАДЕТ НА ОШЕЙНИК' : unlocked ? 'Нажми, чтобы надеть' : 'Спрятан в мире', cx + 48, cardY + 44);

      ctx.textAlign = 'center';
      ctx.fillStyle = unlocked ? '#cfe0f7' : '#566685';
      ctx.font = '12.5px Georgia, serif';
      this._wrapText(ctx, unlocked ? c.desc : 'Исследуй тайные уступы руин, чтобы найти этот амулет.', cx + cardW / 2, cardY + 72, cardW - 24, 17);
    });

    ctx.restore();
  }

  drawTitleScreen(ctx) {
    ctx.save();
    const bg = ctx.createRadialGradient(this.width / 2, this.height * 0.42, 40, this.width / 2, this.height / 2, 760);
    bg.addColorStop(0, '#18294d');
    bg.addColorStop(0.55, '#080e1c');
    bg.addColorStop(1, '#03050a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.width, this.height);

    const mx = this.width / 2;
    const my = 225;
    const moon = ctx.createRadialGradient(mx, my, 12, mx, my, 165);
    moon.addColorStop(0, 'rgba(240, 248, 255, 0.94)');
    moon.addColorStop(0.35, 'rgba(165, 210, 255, 0.3)');
    moon.addColorStop(1, 'rgba(10, 18, 35, 0)');
    ctx.fillStyle = moon;
    ctx.beginPath();
    ctx.arc(mx, my, 165, 0, Math.PI * 2);
    ctx.fill();

    // Hero Black Void-Cat perched on a Gothic spire
    ctx.save();
    ctx.translate(mx, my + 28);
    ctx.fillStyle = '#05070e';
    ctx.beginPath();
    ctx.moveTo(-48, 45);
    ctx.lineTo(0, 12);
    ctx.lineTo(48, 45);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(0, -4, 15, 19, 0, 0, Math.PI * 2);
    ctx.arc(0, -25, 13, 0, Math.PI * 2);
    ctx.moveTo(-11, -32);
    ctx.lineTo(-15, -49);
    ctx.lineTo(-3, -36);
    ctx.moveTo(3, -36);
    ctx.lineTo(15, -49);
    ctx.lineTo(11, -32);
    ctx.fill();

    const wind = Math.sin(this.time * 3.5) * 6;
    ctx.strokeStyle = '#e6f0ff';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(2, -15);
    ctx.quadraticCurveTo(26, -18 + wind * 0.5, 50, -8 + wind);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#bfe8ff';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.ellipse(-4.5, -25, 3, 4, 0, 0, Math.PI * 2);
    ctx.ellipse(4.5, -25, 3, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#8cc4ff';
    ctx.shadowBlur = 22;
    ctx.font = '700 58px Georgia, serif';
    ctx.fillText('HOLLOW PAW', mx, 382);
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#bfd6f7';
    ctx.font = 'italic 22px Georgia, serif';
    ctx.fillText('Девять Жизней Пустоты', mx, 418);

    ctx.fillStyle = 'rgba(8, 13, 26, 0.78)';
    ctx.strokeStyle = 'rgba(155, 190, 240, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(mx - 345, 454, 690, 128, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#dce8fa';
    ctx.font = '14.5px Georgia, serif';
    ctx.fillText('ПК: Стрелки/WASD • Прыжок: Space/Z • Когти: X/J/ЛКМ • Душа/Хил: E/F/Q • Рывок: C/Shift', mx, 486);
    ctx.fillText('Телефон / Планшет: Рунный Джойстик + кнопки Когтей, Прыжка, Пого ↓, Души и Рывка!', mx, 514);
    ctx.fillText('Секреты: собирай Осколки Масок и Амулеты Ошейника, парируй выпады и обрушивай Метеор!', mx, 542);
    ctx.fillText('Карта и экипировка Амулетов: кнопка «Карта · Амулеты» сверху (или Tab / M)', mx, 568);

    const pulse = 0.55 + 0.45 * Math.sin(this.time * 4);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 20px Georgia, serif';
    ctx.fillText('— Коснись экрана или нажми любую клавишу, чтобы пробудиться —', mx, 636);

    ctx.restore();
  }

  drawPauseMenu(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(4, 7, 15, 0.82)';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 38px Georgia, serif';
    ctx.fillText('ПАУЗА', this.width / 2, this.height / 2 - 40);

    ctx.fillStyle = '#c8dcf7';
    ctx.font = '18px Georgia, serif';
    ctx.fillText('Нажми ⏸ / Esc, чтобы вернуться в Шепчущие Руины', this.width / 2, this.height / 2 + 12);
    ctx.restore();
  }

  drawVictoryBanner(ctx, player) {
    if (!this.victoryActive) return;
    const alpha = Math.min(0.92, this.victoryTimer * 0.4);
    ctx.save();
    ctx.fillStyle = `rgba(6, 8, 18, ${alpha * 0.78})`;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.globalAlpha = Math.min(1, this.victoryTimer * 0.6);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#d88cff';
    ctx.shadowBlur = 24;
    ctx.font = '700 46px Georgia, serif';
    ctx.fillText('ЗАТМЕНИЕ РАССЕЯНО', this.width / 2, 265);
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#d6e6ff';
    ctx.font = 'italic 21px Georgia, serif';
    ctx.fillText('Маленький Чёрный Котик принёс покой Шепчущим Руинам!', this.width / 2, 315);

    ctx.fillStyle = '#ffdf9e';
    ctx.font = '600 18px Georgia, serif';
    ctx.fillText(
      `Собрано Лунных Осколков: ✦ ${player.lunarShards}   •   Жизней-Масок: ${player.maxHp}   •   Амулетов: ${player.unlockedCharms.size}/4`,
      this.width / 2,
      368
    );

    if (this.victoryTimer > 2.0) {
      ctx.fillStyle = '#ffffff';
      ctx.font = '16px Georgia, serif';
      ctx.fillText('Нажми Прыжок / Рывок / Enter, чтобы продолжить свободное исследование мира', this.width / 2, 435);
    }
    ctx.restore();
  }

  _wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let curY = y;
    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      if (ctx.measureText(testLine).width > maxWidth && n > 0) {
        ctx.fillText(line.trim(), x, curY);
        line = words[n] + ' ';
        curY += lineHeight;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line.trim(), x, curY);
  }
}
