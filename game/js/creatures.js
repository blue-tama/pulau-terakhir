// Pulau Terakhir — creatures.js
// Babi hutan: muncul saat malam, mengejar pemain, takut api. Ikan berenang di laut.

import { BOAR, PLAYER } from './config.js';

export class Boar {
  constructor(x, y, day) {
    this.x = x;
    this.y = y;
    this.hp = BOAR.hp;
    this.speed = BOAR.speed + day * 8;
    this.dir = Math.random() < 0.5 ? -1 : 1;
    this.phase = Math.random() * Math.PI * 2;
    this.knockback = 0;
    this.fleeTimer = 0;
    this.attackCooldown = 0;
    this.dead = false;
    this.gruntTimer = 1 + Math.random() * 2;
  }

  update(dt, game) {
    if (this.dead) return;
    // Babi tidak berenang: tetap di daratan rumput.
    this.x = Math.max(game.world.beach + 10, Math.min(game.world.w - game.world.beach - 10, this.x));
    this.y = Math.max(game.world.beach + 10, Math.min(game.world.h - game.world.beach - 10, this.y));
    const p = game.player;
    const dx = p.x - this.x, dy = p.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (this.knockback > 0) {
      this.knockback -= dt;
      this.x -= (dx / dist) * 320 * dt;
      this.y -= (dy / dist) * 320 * dt;
      return;
    }
    // Lari dari api unggun yang menyala.
    const fire = game.world.nearestStructure(this.x, this.y, BOAR.fearRadius, 'campfire');
    if ((fire && fire.lit) || this.fleeTimer > 0) {
      if (this.fleeTimer > 0) this.fleeTimer -= dt;
      const fx = fire ? fire.x : p.x, fy = fire ? fire.y : p.y;
      const fdx = this.x - fx, fdy = this.y - fy;
      const fd = Math.hypot(fdx, fdy) || 1;
      this.x += (fdx / fd) * this.speed * 1.15 * dt;
      this.y += (fdy / fd) * this.speed * 1.15 * dt;
      this.dir = fdx >= 0 ? 1 : -1;
      return;
    }
    // Kejar pemain.
    this.x += (dx / dist) * this.speed * dt;
    this.y += (dy / dist) * this.speed * dt;
    this.dir = dx >= 0 ? 1 : -1;
    this.phase += dt * 8;
    if (this.gruntTimer > 0) {
      this.gruntTimer -= dt;
      if (this.gruntTimer <= 0) {
        game.sounds.boar();
        this.gruntTimer = 3 + Math.random() * 3;
      }
    }
    if (this.attackCooldown > 0) this.attackCooldown -= dt;
    if (dist < PLAYER.radius + BOAR.radius + 4 && this.attackCooldown <= 0) {
      this.attackCooldown = 1.1;
      p.hurt(PLAYER.boarDamage, game);
    }
  }
}

export class FishSwarm {
  constructor(world) {
    this.fish = [];
    for (let i = 0; i < 14; i++) {
      const spot = world.fishSpots[i % world.fishSpots.length];
      this.fish.push({
        x: spot.x + (Math.random() - 0.5) * 160,
        y: spot.y + (Math.random() - 0.5) * 120,
        a: Math.random() * Math.PI * 2,
        speed: 20 + Math.random() * 25,
        size: 5 + Math.random() * 4,
      });
    }
  }

  update(dt, world) {
    for (const f of this.fish) {
      f.a += (Math.random() - 0.5) * 2 * dt;
      f.x += Math.cos(f.a) * f.speed * dt;
      f.y += Math.sin(f.a) * f.speed * dt;
      // Tetap di laut (di luar garis pantai).
      const inSea = f.x < world.beach - 10 || f.x > world.w - world.beach + 10
        || f.y < world.beach - 10 || f.y > world.h - world.beach + 10;
      if (!inSea) f.a += Math.PI;
    }
  }
}
