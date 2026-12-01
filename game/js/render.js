// Pulau Terakhir — render.js
// Semua gambar digambar dengan Canvas 2D: pulau, laut, siang/malam, api, hujan,
// pemain, babi hutan, dan seluruh HUD. Tanpa satu pun file gambar.

import { WORLD, CRAFT, ITEMS } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.light = document.createElement('canvas');
    this.light.width = WORLD.viewWidth;
    this.light.height = WORLD.viewHeight;
    this.rainDrops = [];
    for (let i = 0; i < 120; i++) {
      this.rainDrops.push({ x: Math.random() * WORLD.viewWidth, y: Math.random() * WORLD.viewHeight, l: 14 + Math.random() * 12, s: 500 + Math.random() * 300 });
    }
  }

  draw(game, dt) {
    const ctx = this.ctx;
    const cam = game.camera;
    ctx.save();
    if (game.shakeTime > 0) {
      ctx.translate((Math.random() - 0.5) * game.shakeMag, (Math.random() - 0.5) * game.shakeMag);
    }
    ctx.clearRect(0, 0, WORLD.viewWidth, WORLD.viewHeight);
    this.drawSea(ctx, cam, game);
    this.drawIsland(ctx, cam, game);
    this.drawStructures(ctx, cam, game);
    this.drawResources(ctx, cam, game);
    this.drawFish(ctx, cam, game);
    this.drawBoars(ctx, cam, game);
    this.drawPlayer(ctx, cam, game);
    this.drawFloatTexts(ctx, cam, game);
    this.drawLighting(ctx, cam, game);
    if (game.storm.active) this.drawRain(ctx, dt);
    ctx.restore();
    this.drawHUD(ctx, game);
    if (game.state === 'title') this.drawTitle(ctx, game);
    else if (game.state === 'paused') this.drawPaused(ctx, game);
    else if (game.state === 'over') this.drawEnd(ctx, game, false);
    else if (game.state === 'win') this.drawEnd(ctx, game, true);
  }

  // ---- dunia ----

  drawSea(ctx, cam, game) {
    // Ombak: garis-garis putih beranimasi di tepi pantai (digambar drawWaves).
    const g = ctx.createLinearGradient(0, 0, 0, WORLD.viewHeight);
    g.addColorStop(0, game.isNight ? '#0b3d66' : '#2e86ab');
    g.addColorStop(1, game.isNight ? '#082c4d' : '#1d6a8a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, WORLD.viewWidth, WORLD.viewHeight);
    this.drawWaves(ctx, cam, game);
  }

  drawWaves(ctx, cam, game) {
    const t = game.time;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2.5;
    const b = game.world.beach;
    const w = game.world.w, h = game.world.h;
    const wave = (x0, y0, x1, y1, phase) => {
      ctx.beginPath();
      const steps = 24;
      for (let i = 0; i <= steps; i++) {
        const s = i / steps;
        const x = x0 + (x1 - x0) * s;
        const y = y0 + (y1 - y0) * s + Math.sin(s * 9 + t * 1.6 + phase) * 5;
        if (i === 0) ctx.moveTo(x - cam.x, y - cam.y);
        else ctx.lineTo(x - cam.x, y - cam.y);
      }
      ctx.stroke();
    };
    wave(b - 14, -cam.y, b - 14, h - cam.y, 0);
    wave(w - b + 14, -cam.y, w - b + 14, h - cam.y, 2);
    wave(-cam.x, b - 14, w - cam.x, b - 14, 4);
    wave(-cam.x, h - b + 14, w - cam.x, h - b + 14, 1);
    ctx.restore();
  }

  drawIsland(ctx, cam, game) {
    const w = game.world.w, h = game.world.h, b = game.world.beach;
    // Pasir.
    ctx.fillStyle = game.isNight ? '#8a744e' : '#e8d39a';
    ctx.fillRect(-cam.x, -cam.y, w, h);
    // Rumput.
    ctx.fillStyle = game.isNight ? '#2f5d33' : '#69b455';
    this.roundRect(ctx, b - cam.x, b - cam.y, w - b * 2, h - b * 2, 70);
    ctx.fill();
    // Bercak rumput gelap.
    ctx.fillStyle = game.isNight ? '#2a5230' : '#5da24a';
    for (let i = 0; i < 40; i++) {
      const x = ((i * 397) % (w - b * 2)) + b - cam.x;
      const y = ((i * 631) % (h - b * 2)) + b - cam.y;
      ctx.beginPath();
      ctx.ellipse(x, y, 60, 34, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Bunga.
    for (const f of game.world.flowers) {
      ctx.fillStyle = f.c;
      ctx.beginPath();
      ctx.arc(f.x - cam.x, f.y - cam.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    // Puncak bukit (tempat api sinyal).
    const pk = game.world.peak;
    ctx.fillStyle = game.isNight ? '#6b6b52' : '#b8a06a';
    ctx.beginPath();
    ctx.arc(pk.x - cam.x, pk.y - cam.y, pk.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = game.isNight ? '#5c5c46' : '#a68d55';
    ctx.beginPath();
    ctx.arc(pk.x - cam.x, pk.y - cam.y, pk.r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    // Tanda bendera di puncak.
    ctx.strokeStyle = '#5b3a1e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pk.x - cam.x, pk.y - cam.y - 10);
    ctx.lineTo(pk.x - cam.x, pk.y - cam.y - 52);
    ctx.stroke();
    ctx.fillStyle = '#e74c3c';
    ctx.beginPath();
    ctx.moveTo(pk.x - cam.x, pk.y - cam.y - 52);
    ctx.lineTo(pk.x - cam.x + 26, pk.y - cam.y - 44);
    ctx.lineTo(pk.x - cam.x, pk.y - cam.y - 36);
    ctx.closePath();
    ctx.fill();
  }

  drawResources(ctx, cam, game) {
    const t = game.time;
    for (const tree of game.world.trees) {
      if (tree.wood <= 0) {
        // Tunggul.
        ctx.fillStyle = '#7a5230';
        ctx.beginPath();
        ctx.ellipse(tree.x - cam.x, tree.y - cam.y, 12, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      const sway = Math.sin(t * 1.2 + tree.sway) * 3;
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(tree.x - cam.x - 5, tree.y - cam.y - 6, 10, 26);
      ctx.fillStyle = game.isNight ? '#1f4d24' : '#2e7d32';
      ctx.beginPath();
      ctx.arc(tree.x - cam.x + sway, tree.y - cam.y - 22, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = game.isNight ? '#2a6330' : '#43a047';
      ctx.beginPath();
      ctx.arc(tree.x - cam.x + sway - 12, tree.y - cam.y - 12, 14, 0, Math.PI * 2);
      ctx.arc(tree.x - cam.x + sway + 12, tree.y - cam.y - 12, 14, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const rock of game.world.rocks) {
      if (rock.stone <= 0) continue;
      ctx.fillStyle = game.isNight ? '#5a5a5a' : '#9e9e9e';
      ctx.beginPath();
      ctx.ellipse(rock.x - cam.x, rock.y - cam.y, 20, 14, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = game.isNight ? '#6e6e6e' : '#bdbdbd';
      ctx.beginPath();
      ctx.ellipse(rock.x - cam.x - 4, rock.y - cam.y - 4, 10, 7, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const bush of game.world.bushes) {
      ctx.fillStyle = game.isNight ? '#1e4d2b' : '#2e7d32';
      ctx.beginPath();
      ctx.arc(bush.x - cam.x, bush.y - cam.y, 18, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < bush.fruit; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.6;
        ctx.fillStyle = '#e74c3c';
        ctx.beginPath();
        ctx.arc(bush.x - cam.x + Math.cos(a) * 10, bush.y - cam.y + Math.sin(a) * 8 - 2, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (const s of game.world.fishSpots) {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.ellipse(s.x - cam.x, s.y - cam.y, 46, 30, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🎣', s.x - cam.x, s.y - cam.y + 5);
    }
  }

  drawStructures(ctx, cam, game) {
    const t = game.time;
    for (const s of game.world.structures) {
      const x = s.x - cam.x, y = s.y - cam.y;
      if (s.kind === 'campfire') {
        ctx.fillStyle = '#6d6d6d';
        ctx.beginPath();
        ctx.ellipse(x, y + 8, 26, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        const fl = 16 + Math.sin(t * 9) * 4 + Math.sin(t * 23) * 2;
        ctx.fillStyle = '#ff9800';
        ctx.beginPath();
        ctx.moveTo(x - 12, y + 6);
        ctx.quadraticCurveTo(x - 6, y - fl, x, y + 4);
        ctx.quadraticCurveTo(x + 6, y - fl, x + 12, y + 6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffeb3b';
        ctx.beginPath();
        ctx.moveTo(x - 6, y + 6);
        ctx.quadraticCurveTo(x - 3, y - fl * 0.55, x, y + 4);
        ctx.quadraticCurveTo(x + 3, y - fl * 0.55, x + 6, y + 6);
        ctx.closePath();
        ctx.fill();
      } else if (s.kind === 'shelter') {
        ctx.fillStyle = '#8d6e63';
        ctx.beginPath();
        ctx.moveTo(x - 34, y + 16);
        ctx.lineTo(x, y - 30);
        ctx.lineTo(x + 34, y + 16);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#6d4c41';
        ctx.lineWidth = 3;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(x + i * 12, y + 16 - Math.abs(i) * 2);
          ctx.lineTo(x + i * 7, y - 22 + Math.abs(i) * 3);
          ctx.stroke();
        }
        ctx.fillStyle = '#3e2723';
        ctx.fillRect(x - 10, y - 2, 20, 18);
      } else if (s.kind === 'signal') {
        ctx.fillStyle = '#6d6d6d';
        ctx.beginPath();
        ctx.ellipse(x, y + 10, 30, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        const fl = 26 + Math.sin(t * 9) * 6;
        ctx.fillStyle = '#ff5722';
        ctx.beginPath();
        ctx.moveTo(x - 18, y + 8);
        ctx.quadraticCurveTo(x - 10, y - fl, x, y + 6);
        ctx.quadraticCurveTo(x + 10, y - fl, x + 18, y + 8);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffeb3b';
        ctx.beginPath();
        ctx.moveTo(x - 9, y + 8);
        ctx.quadraticCurveTo(x - 4, y - fl * 0.5, x, y + 6);
        ctx.quadraticCurveTo(x + 4, y - fl * 0.5, x + 9, y + 8);
        ctx.closePath();
        ctx.fill();
        // Asap sinyal naik ke langit.
        ctx.fillStyle = 'rgba(220,220,220,0.55)';
        for (let i = 0; i < 4; i++) {
          const sy = y - 40 - i * 26 - ((t * 14 + i * 20) % 26);
          const sx = x + Math.sin(t * 1.5 + i) * 10 + i * 3;
          ctx.beginPath();
          ctx.arc(sx, sy, 10 + i * 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  drawFish(ctx, cam, game) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (const f of game.fishSwarm.fish) {
      const x = f.x - cam.x, y = f.y - cam.y;
      if (x < -20 || x > WORLD.viewWidth + 20 || y < -20 || y > WORLD.viewHeight + 20) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(f.a);
      ctx.beginPath();
      ctx.ellipse(0, 0, f.size, f.size * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawBoars(ctx, cam, game) {
    for (const b of game.boars) {
      if (b.dead) continue;
      const x = b.x - cam.x, y = b.y - cam.y;
      const bob = Math.sin(b.phase) * 2;
      ctx.fillStyle = '#4e342e';
      ctx.beginPath();
      ctx.ellipse(x, y + bob, 26, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      // Kepala + moncong + taring.
      ctx.beginPath();
      ctx.arc(x + b.dir * 24, y + bob - 4, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6d4c41';
      ctx.beginPath();
      ctx.ellipse(x + b.dir * 34, y + bob - 2, 6, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(x + b.dir * 36, y + bob - 4);
      ctx.lineTo(x + b.dir * 40, y + bob + 2);
      ctx.lineTo(x + b.dir * 34, y + bob + 2);
      ctx.closePath();
      ctx.fill();
      // Mata merah saat malam.
      ctx.fillStyle = game.isNight ? '#ff5252' : '#212121';
      ctx.beginPath();
      ctx.arc(x + b.dir * 26, y + bob - 8, 2.5, 0, Math.PI * 2);
      ctx.fill();
      // Kaki.
      ctx.strokeStyle = '#3e2723';
      ctx.lineWidth = 4;
      for (const lx of [-14, 12]) {
        ctx.beginPath();
        ctx.moveTo(x + lx, y + bob + 10);
        ctx.lineTo(x + lx + Math.sin(b.phase + lx) * 4, y + bob + 18);
        ctx.stroke();
      }
      // Bar HP babi.
      if (b.hp < 2) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(x - 16, y - 30, 32, 5);
        ctx.fillStyle = '#e53935';
        ctx.fillRect(x - 16, y - 30, 32 * (b.hp / 2), 5);
      }
    }
  }

  drawPlayer(ctx, cam, game) {
    const p = game.player;
    const x = p.x - cam.x, y = p.y - cam.y;
    const bob = p.moving ? Math.sin(p.walkPhase) * 3 : 0;
    ctx.save();
    if (p.hurtTimer > 0 && Math.floor(p.hurtTimer * 12) % 2 === 0) ctx.globalAlpha = 0.5;
    // Bayangan.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(x, y + 16, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Kaki.
    ctx.strokeStyle = '#3e2723';
    ctx.lineWidth = 5;
    const step = p.moving ? Math.sin(p.walkPhase) * 6 : 0;
    ctx.beginPath();
    ctx.moveTo(x - 5, y + 6);
    ctx.lineTo(x - 5 + step, y + 16);
    ctx.moveTo(x + 5, y + 6);
    ctx.lineTo(x + 5 - step, y + 16);
    ctx.stroke();
    // Badan (baju robek biru).
    ctx.fillStyle = '#1565c0';
    ctx.beginPath();
    ctx.roundRect(x - 11, y - 8 + bob, 22, 18, 6);
    ctx.fill();
    // Kepala + rambut.
    ctx.fillStyle = '#e8b88a';
    ctx.beginPath();
    ctx.arc(x, y - 16 + bob, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3e2723';
    ctx.beginPath();
    ctx.arc(x, y - 19 + bob, 10, Math.PI, 0);
    ctx.fill();
    // Mata.
    ctx.fillStyle = '#212121';
    ctx.beginPath();
    ctx.arc(x + p.face * 3, y - 16 + bob, 1.8, 0, Math.PI * 2);
    ctx.fill();
    // Tombak di tangan.
    if (p.hasSpear) {
      const ang = p.swingTimer > 0 ? -1.2 + (0.25 - p.swingTimer) * 6 : -0.5;
      ctx.save();
      ctx.translate(x + p.face * 12, y - 2 + bob);
      ctx.rotate(p.face * ang);
      ctx.strokeStyle = '#8b5a2b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.lineTo(0, -22);
      ctx.stroke();
      ctx.fillStyle = '#bdbdbd';
      ctx.beginPath();
      ctx.moveTo(0, -30);
      ctx.lineTo(-4, -20);
      ctx.lineTo(4, -20);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // Obor di tangan kiri.
    if (p.hasTorch) {
      ctx.strokeStyle = '#8b5a2b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - p.face * 12, y - 2 + bob);
      ctx.lineTo(x - p.face * 16, y - 16 + bob);
      ctx.stroke();
      ctx.fillStyle = '#ff9800';
      ctx.beginPath();
      ctx.arc(x - p.face * 16, y - 20 + bob, 5 + Math.sin(game.time * 10) * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Indikator mengumpulkan.
    if (p.gatherTarget) {
      const pct = p.gatherProgress / 0.55;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(x - 18, y - 38, 36, 6);
      ctx.fillStyle = '#8bc34a';
      ctx.fillRect(x - 18, y - 38, 36 * pct, 6);
    }
    // Indikator memancing.
    if (p.fishing > 0) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🎣 Memancing...', x, y - 40);
    }
    ctx.restore();
  }

  drawFloatTexts(ctx, cam, game) {
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    for (const f of game.floatTexts) {
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x - cam.x, f.y - cam.y - (1 - f.life / f.maxLife) * 30);
    }
    ctx.globalAlpha = 1;
  }

  drawLighting(ctx, cam, game) {
    const night = game.nightFactor; // 0 siang, 1 malam penuh
    if (night <= 0.02 && !game.storm.active) return;
    const lc = this.light.getContext('2d');
    lc.clearRect(0, 0, WORLD.viewWidth, WORLD.viewHeight);
    lc.globalCompositeOperation = 'source-over';
    const dark = game.storm.active ? 0.45 : 0.78;
    lc.fillStyle = `rgba(8, 12, 40, ${dark * night + (game.storm.active ? 0.25 : 0)})`;
    lc.fillRect(0, 0, WORLD.viewWidth, WORLD.viewHeight);
    lc.globalCompositeOperation = 'destination-out';
    const hole = (wx, wy, r) => {
      const x = wx - cam.x, y = wy - cam.y;
      const g = lc.createRadialGradient(x, y, 10, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      lc.fillStyle = g;
      lc.beginPath();
      lc.arc(x, y, r, 0, Math.PI * 2);
      lc.fill();
    };
    hole(game.player.x, game.player.y, game.player.hasTorch ? 220 : 120);
    for (const s of game.world.structures) {
      if (s.kind === 'campfire' && s.lit) hole(s.x, s.y, 240);
      if (s.kind === 'signal' && s.lit) hole(s.x, s.y, 320);
    }
    ctx.drawImage(this.light, 0, 0);
    // Cahaya hangat api (mode lighter).
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const s of game.world.structures) {
      if ((s.kind === 'campfire' || s.kind === 'signal') && s.lit) {
        const x = s.x - cam.x, y = s.y - cam.y;
        const r = s.kind === 'signal' ? 150 : 110;
        const g = ctx.createRadialGradient(x, y, 5, x, y, r);
        g.addColorStop(0, 'rgba(255,160,40,0.28)');
        g.addColorStop(1, 'rgba(255,160,40,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawRain(ctx, dt) {
    ctx.save();
    ctx.strokeStyle = 'rgba(174,194,224,0.55)';
    ctx.lineWidth = 1.5;
    for (const d of this.rainDrops) {
      d.y += d.s * dt;
      d.x -= d.s * 0.25 * dt;
      if (d.y > WORLD.viewHeight) { d.y = -20; d.x = Math.random() * (WORLD.viewWidth + 100); }
      if (d.x < -20) d.x = WORLD.viewWidth + 20;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 4, d.y + d.l);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---- HUD ----

  bar(ctx, x, y, w, h, pct, color, label, icon) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    this.roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    this.roundRect(ctx, x, y, w, h, 6);
    ctx.fill();
    ctx.fillStyle = color;
    this.roundRect(ctx, x, y, Math.max(0, w * pct), h, 6);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${icon} ${label} ${Math.round(pct * 100)}`, x + 6, y + h - 4);
  }

  drawHUD(ctx, game) {
    const p = game.player;
    // Panel atas kiri: nyawa + lapar.
    ctx.save();
    this.bar(ctx, 16, 14, 220, 20, p.health / 100, '#e53935', 'Nyawa', '❤️');
    this.bar(ctx, 16, 42, 220, 20, p.hunger / 100, '#fb8c00', 'Lapar', '🍗');
    // Hari + jam (dial matahari/bulan).
    const dayFrac = game.dayFrac; // 0..1 dalam satu hari penuh
    const ang = dayFrac * Math.PI * 2 - Math.PI / 2;
    const cx = WORLD.viewWidth / 2, cy = 34, r = 20;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = game.isNight ? '#ffd54f' : '#ffca28';
    const sx = cx + Math.cos(ang) * r, sy = cy + Math.sin(ang) * r;
    ctx.beginPath();
    ctx.arc(sx, sy, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Hari ${game.day} — ${game.isNight ? '🌙 Malam' : '☀️ Siang'}`, cx, cy + 40);
    if (game.storm.active) {
      ctx.fillStyle = '#ffeb3b';
      ctx.fillText('⛈️ BADAI! Cari gubuk / api!', cx, cy + 60);
    }
    // Skor kanan atas.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`⭐ Skor ${game.score}`, WORLD.viewWidth - 16, 28);
    ctx.font = '13px sans-serif';
    ctx.fillText(`Babi diusir: ${game.stats.boarsScared}  •  Dibuat: ${game.stats.crafted}`, WORLD.viewWidth - 16, 48);
    // Inventaris kiri bawah.
    let ix = 16;
    const iy = WORLD.viewHeight - 52;
    for (const [id, meta] of Object.entries(ITEMS)) {
      const n = p.inv[id] || 0;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      this.roundRect(ctx, ix - 2, iy - 2, 64, 40, 8);
      ctx.fill();
      ctx.font = '20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(meta.icon, ix + 32, iy + 20);
      ctx.font = 'bold 13px sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText(`${n}`, ix + 32, iy + 36);
      ix += 70;
    }
    // Makanan matang.
    const cooked = p.cooked.ikan + p.cooked.daging;
    if (cooked > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      this.roundRect(ctx, ix - 2, iy - 2, 64, 40, 8);
      ctx.fill();
      ctx.font = '20px sans-serif';
      ctx.fillText('🍲', ix + 32, iy + 20);
      ctx.font = 'bold 13px sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText(`${cooked}`, ix + 32, iy + 36);
    }
    // Tombol kerajinan kanan bawah.
    let bx = WORLD.viewWidth - 16;
    game.craftButtons = [];
    for (let i = CRAFT.length - 1; i >= 0; i--) {
      const c = CRAFT[i];
      const afford = game.crafter.canAfford(p, c);
      const w = 128, h = 40;
      bx -= w;
      ctx.fillStyle = afford ? 'rgba(21,101,192,0.9)' : 'rgba(0,0,0,0.55)';
      this.roundRect(ctx, bx, iy - 2, w, h, 8);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`[${c.key}] ${c.name}`, bx + w / 2, iy + 14);
      ctx.font = '11px sans-serif';
      ctx.fillStyle = '#ffe082';
      ctx.fillText(Object.entries(c.cost).map(([k, v]) => `${v} ${ITEMS[k].icon}`).join(' '), bx + w / 2, iy + 31);
      game.craftButtons.push({ x: bx, y: iy - 2, w, h, id: c.id });
      bx -= 8;
    }
    // Pesan kerajinan / konteks.
    const msg = game.crafter.messageTimer > 0 ? game.crafter.message : game.contextHint();
    if (msg) {
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      const tw = ctx.measureText(msg).width + 24;
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      this.roundRect(ctx, (WORLD.viewWidth - tw) / 2, WORLD.viewHeight - 104, tw, 30, 8);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillText(msg, WORLD.viewWidth / 2, WORLD.viewHeight - 84);
    }
    // Hint kontrol.
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('WASD gerak • E kumpul/mancing • Q masak • F makan buah • G makan ikan/daging • Spasi serang • P jeda • M suara', 16, WORLD.viewHeight - 60 - 0);
    ctx.restore();
  }

  drawTitle(ctx, game) {
    ctx.save();
    ctx.fillStyle = 'rgba(4,20,32,0.72)';
    ctx.fillRect(0, 0, WORLD.viewWidth, WORLD.viewHeight);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd54f';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText('🏝️ PULAU TERAKHIR', WORLD.viewWidth / 2, 210);
    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    ctx.fillText('Terdampar di pulau tropis. Kumpulkan, bangun, bertahanlah 3 hari,', WORLD.viewWidth / 2, 262);
    ctx.fillText('lalu nyalakan api sinyal di puncak bukit dan pulanglah!', WORLD.viewWidth / 2, 292);
    ctx.font = 'bold 17px sans-serif';
    ctx.fillStyle = '#ffe082';
    ctx.fillText('☀️ Siang: kumpul kayu, batu, buah & ikan    🌙 Malam: babi hutan berkeliaran!', WORLD.viewWidth / 2, 348);
    ctx.fillText('🔥 Api unggun mengusir babi • 🏠 Gubuk melindungimu dari badai • 🍲 Masak di api', WORLD.viewWidth / 2, 378);
    ctx.fillStyle = '#fff';
    ctx.font = '16px sans-serif';
    ctx.fillText('WASD / panah: gerak   •   E: kumpul & mancing   •   1-5: bangun   •   Q: masak', WORLD.viewWidth / 2, 436);
    ctx.fillText('F: makan buah   •   G: makan ikan/daging   •   Spasi: serang pakai tombak', WORLD.viewWidth / 2, 464);
    const pulse = 0.65 + Math.sin(game.time * 4) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#8bc34a';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('▶  Tekan ENTER atau klik untuk mulai', WORLD.viewWidth / 2, 540);
    ctx.globalAlpha = 1;
    ctx.font = '14px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText('Bertahanlah sampai hari ke-3, bangun api sinyal, dan kapal penyelamat akan datang.', WORLD.viewWidth / 2, 590);
    ctx.restore();
  }

  drawPaused(ctx, game) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, WORLD.viewWidth, WORLD.viewHeight);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText('⏸️ Jeda', WORLD.viewWidth / 2, 360);
    ctx.font = '18px sans-serif';
    ctx.fillText('Tekan P untuk lanjut', WORLD.viewWidth / 2, 410);
    ctx.restore();
  }

  drawEnd(ctx, game, won) {
    ctx.save();
    ctx.fillStyle = won ? 'rgba(6,40,20,0.78)' : 'rgba(40,6,6,0.78)';
    ctx.fillRect(0, 0, WORLD.viewWidth, WORLD.viewHeight);
    ctx.textAlign = 'center';
    ctx.fillStyle = won ? '#ffd54f' : '#ff8a80';
    ctx.font = 'bold 52px sans-serif';
    ctx.fillText(won ? '🚢 DISELAMATKAN!' : '💀 KAMU TIDAK BERTAHAN', WORLD.viewWidth / 2, 250);
    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    ctx.fillText(
      won ? 'Api sinyalmu terlihat dari laut — kapal datang menjemputmu pulang!' : 'Pulau ini memang kejam. Coba lagi, kumpulkan lebih cepat!',
      WORLD.viewWidth / 2, 300,
    );
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`⭐ Skor akhir: ${game.score}   •   Hari: ${game.day}   •   Dikumpulkan: ${game.stats.gathered}   •   Dibangun: ${game.stats.crafted}   •   Babi diusir: ${game.stats.boarsScared}`, WORLD.viewWidth / 2, 360);
    const pulse = 0.65 + Math.sin(game.time * 4) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#8bc34a';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Tekan R atau klik untuk main lagi', WORLD.viewWidth / 2, 440);
    ctx.restore();
  }

  roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}
