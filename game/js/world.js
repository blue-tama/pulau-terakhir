// Pulau Terakhir — world.js
// Pulau dibuat dari seed tetap: pantai, hutan, batu, semak buah, spot memancing,
// dan puncak bukit tempat api sinyal. Semua posisi deterministik.

import { WORLD } from './config.js';

// Random sederhana dengan seed (mulberry32) supaya pulau selalu sama.
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class World {
  constructor() {
    this.w = WORLD.width;
    this.h = WORLD.height;
    this.beach = WORLD.beach;
    this.trees = []; // {x, y, wood, sway}
    this.rocks = []; // {x, y, stone}
    this.bushes = []; // {x, y, fruit}
    this.fishSpots = []; // {x, y, cooldown}
    this.flowers = []; // hiasan
    this.structures = []; // {id, x, y, lit, kind}
    this.peak = { x: this.w * 0.72, y: this.h * 0.3, r: 90 };
    this.start = { x: this.w * 0.5, y: this.h * 0.62 };
    this.generate();
  }

  inGrass(x, y) {
    return x > this.beach + 40 && x < this.w - this.beach - 40
      && y > this.beach + 40 && y < this.h - this.beach - 40;
  }

  nearPeak(x, y) {
    const dx = x - this.peak.x, dy = y - this.peak.y;
    return dx * dx + dy * dy < (this.peak.r + 30) * (this.peak.r + 30);
  }

  generate() {
    const rnd = seededRandom(20261201);
    const tryPlace = (list, count, minGap, ok) => {
      let placed = 0, guard = 0;
      while (placed < count && guard++ < 3000) {
        const x = 120 + rnd() * (this.w - 240);
        const y = 120 + rnd() * (this.h - 240);
        if (!ok(x, y)) continue;
        if (list.some((o) => (o.x - x) ** 2 + (o.y - y) ** 2 < minGap * minGap)) continue;
        list.push({ x, y });
        placed++;
      }
    };

    tryPlace(this.trees, 30, 110, (x, y) => this.inGrass(x, y) && !this.nearPeak(x, y));
    for (const t of this.trees) { t.wood = 3; t.sway = rnd() * Math.PI * 2; }
    tryPlace(this.rocks, 16, 120, (x, y) => this.inGrass(x, y) && !this.nearPeak(x, y));
    for (const r of this.rocks) { r.stone = 2; }
    tryPlace(this.bushes, 12, 130, (x, y) => this.inGrass(x, y));
    for (const b of this.bushes) { b.fruit = 3; }
    for (let i = 0; i < 90; i++) {
      const x = 100 + rnd() * (this.w - 200);
      const y = 100 + rnd() * (this.h - 200);
      if (this.inGrass(x, y)) this.flowers.push({ x, y, c: rnd() < 0.5 ? '#ff8fab' : '#ffd166' });
    }
    // Spot memancing di tepi pantai (barat, selatan, timur).
    this.fishSpots = [
      { x: this.beach - 8, y: this.h * 0.45, cooldown: 0 },
      { x: this.w * 0.5, y: this.h - this.beach + 8, cooldown: 0 },
      { x: this.w - this.beach + 8, y: this.h * 0.6, cooldown: 0 },
    ];
  }

  nearestTree(x, y, range) {
    let best = null, bd = range * range;
    for (const t of this.trees) {
      if (t.wood <= 0) continue;
      const d = (t.x - x) ** 2 + (t.y - y) ** 2;
      if (d < bd) { bd = d; best = t; }
    }
    return best;
  }

  nearestRock(x, y, range) {
    let best = null, bd = range * range;
    for (const r of this.rocks) {
      if (r.stone <= 0) continue;
      const d = (r.x - x) ** 2 + (r.y - y) ** 2;
      if (d < bd) { bd = d; best = r; }
    }
    return best;
  }

  nearestBush(x, y, range) {
    let best = null, bd = range * range;
    for (const b of this.bushes) {
      if (b.fruit <= 0) continue;
      const d = (b.x - x) ** 2 + (b.y - y) ** 2;
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  }

  nearestFishSpot(x, y, range) {
    let best = null, bd = range * range;
    for (const s of this.fishSpots) {
      const d = (s.x - x) ** 2 + (s.y - y) ** 2;
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }

  nearestStructure(x, y, range, kind = null) {
    let best = null, bd = range * range;
    for (const s of this.structures) {
      if (kind && s.kind !== kind) continue;
      const d = (s.x - x) ** 2 + (s.y - y) ** 2;
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }

  // Buah di semak tumbuh lagi tiap pagi.
  regrow() {
    for (const b of this.bushes) b.fruit = Math.min(3, b.fruit + 1);
  }

  // Sisa sumber daya di pulau (untuk debug / HUD).
  remaining() {
    return {
      wood: this.trees.reduce((s, t) => s + t.wood, 0),
      stone: this.rocks.reduce((s, r) => s + r.stone, 0),
      fruit: this.bushes.reduce((s, b) => s + b.fruit, 0),
    };
  }
}
