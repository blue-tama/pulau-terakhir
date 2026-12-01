// Pulau Terakhir — player.js
// Si penyintas: bergerak, menebang, memetik, memancing, makan, dan menyerang.

import { PLAYER, SCORE } from './config.js';

export class Player {
  constructor(world) {
    this.world = world;
    this.x = world.start.x;
    this.y = world.start.y;
    this.vx = 0;
    this.vy = 0;
    this.face = 1; // 1 kanan, -1 kiri
    this.health = PLAYER.maxHealth;
    this.hunger = PLAYER.maxHunger;
    this.inv = { kayu: 0, batu: 0, buah: 0, ikan: 0, daging: 0 };
    this.cooked = { ikan: 0, daging: 0 }; // makanan matang (lebih mengenyangkan)
    this.hasTorch = false;
    this.hasSpear = false;
    this.gatherTarget = null; // {kind, ref}
    this.gatherProgress = 0;
    this.fishing = 0; // detik memancing berjalan
    this.fishSpot = null;
    this.swingTimer = 0; // animasi ayunan tombak
    this.swingCooldown = 0;
    this.hurtTimer = 0;
    this.walkPhase = 0;
    this.moving = false;
    this.resting = false;
  }

  get alive() { return this.health > 0; }

  reset(world) {
    const fresh = new Player(world);
    Object.assign(this, fresh);
  }

  update(dt, input, game) {
    if (!this.alive) return;
    const ax = input.axis();
    this.moving = ax.x !== 0 || ax.y !== 0;
    if (ax.x !== 0) this.face = ax.x > 0 ? 1 : -1;
    const speed = PLAYER.speed * (game.storm.active ? 0.85 : 1);
    this.vx = ax.x * speed;
    this.vy = ax.y * speed;
    this.x = Math.max(24, Math.min(this.world.w - 24, this.x + this.vx * dt));
    this.y = Math.max(24, Math.min(this.world.h - 24, this.y + this.vy * dt));
    if (this.moving) this.walkPhase += dt * 9;
    if (this.swingTimer > 0) this.swingTimer -= dt;
    if (this.swingCooldown > 0) this.swingCooldown -= dt;
    if (this.hurtTimer > 0) this.hurtTimer -= dt;

    // Lapar menguras terus; kalau lapar 0, nyawa ikut turun.
    this.hunger = Math.max(0, this.hunger - PLAYER.hungerDrain * dt);
    if (this.hunger <= 0) this.health = Math.max(0, this.health - PLAYER.starveDamage * dt);

    // Istirahat di gubuk memulihkan nyawa (hanya siang, tidak saat badai).
    const shelter = this.world.nearestStructure(this.x, this.y, 70, 'shelter');
    this.resting = !!shelter && !game.isNight && !game.storm.active && this.health < PLAYER.maxHealth;
    if (this.resting) this.health = Math.min(PLAYER.maxHealth, this.health + 4 * dt);

    this.updateGather(dt, input, game);
    this.updateFishing(dt, input, game);
  }

  updateGather(dt, input, game) {
    const range = PLAYER.gatherRange;
    // Cari sumber terdekat: pohon, batu, semak.
    let target = null;
    const tree = this.world.nearestTree(this.x, this.y, range);
    const rock = this.world.nearestRock(this.x, this.y, range);
    const bush = this.world.nearestBush(this.x, this.y, range);
    let bd = Infinity;
    for (const [kind, ref] of [['tree', tree], ['rock', rock], ['bush', bush]]) {
      if (!ref) continue;
      const d = (ref.x - this.x) ** 2 + (ref.y - this.y) ** 2;
      if (d < bd) { bd = d; target = { kind, ref }; }
    }
    const wantGather = input.down('e');
    if (wantGather && target) {
      if (!this.gatherTarget || this.gatherTarget.ref !== target.ref || this.gatherTarget.kind !== target.kind) {
        this.gatherTarget = target;
        this.gatherProgress = 0;
      }
      this.gatherProgress += dt;
      if (this.gatherProgress >= PLAYER.gatherTime) {
        this.finishGather(target, game);
        this.gatherTarget = null;
        this.gatherProgress = 0;
      }
    } else {
      this.gatherTarget = null;
      this.gatherProgress = 0;
    }
  }

  finishGather(target, game) {
    const { kind, ref } = target;
    if (kind === 'tree') {
      ref.wood -= 1;
      this.inv.kayu += 1;
      game.sounds.chop();
    } else if (kind === 'rock') {
      ref.stone -= 1;
      this.inv.batu += 1;
      game.sounds.chop();
    } else {
      ref.fruit -= 1;
      this.inv.buah += 1;
      game.sounds.pickup();
    }
    game.addScore(SCORE.gather);
    game.floatText(this.x, this.y - 26, kind === 'tree' ? '+1 Kayu' : kind === 'rock' ? '+1 Batu' : '+1 Buah', '#ffe066');
  }

  updateFishing(dt, input, game) {
    const spot = this.world.nearestFishSpot(this.x, this.y, 90);
    if (this.fishing > 0) {
      this.fishing -= dt;
      if (this.fishing <= 0) {
        if (Math.random() < 0.8) {
          this.inv.ikan += 1;
          game.sounds.splash();
          game.floatText(this.x, this.y - 26, '+1 Ikan', '#5dade2');
          game.addScore(SCORE.gather);
        } else {
          game.floatText(this.x, this.y - 26, 'Ikan lepas!', '#ffffff');
        }
        if (this.fishSpot) this.fishSpot.cooldown = 4;
        this.fishSpot = null;
      }
      return;
    }
    if (spot && spot.cooldown <= 0 && input.hit('e')) {
      this.fishing = PLAYER.fishingTime;
      this.fishSpot = spot;
      game.sounds.splash();
    }
  }

  eat(kind, game) {
    if (kind === 'buah' && this.inv.buah > 0) {
      this.inv.buah -= 1;
      this.hunger = Math.min(PLAYER.maxHunger, this.hunger + PLAYER.eatFruit);
      game.sounds.eat();
      return true;
    }
    if (kind === 'ikan') {
      if (this.cooked.ikan > 0) {
        this.cooked.ikan -= 1;
        this.hunger = Math.min(PLAYER.maxHunger, this.hunger + PLAYER.eatFishCooked);
        game.sounds.eat();
        return true;
      }
      if (this.inv.ikan > 0) {
        this.inv.ikan -= 1;
        this.hunger = Math.min(PLAYER.maxHunger, this.hunger + PLAYER.eatFishRaw);
        game.sounds.eat();
        return true;
      }
    }
    if (kind === 'daging') {
      if (this.cooked.daging > 0) {
        this.cooked.daging -= 1;
        this.hunger = Math.min(PLAYER.maxHunger, this.hunger + PLAYER.eatMeatCooked);
        game.sounds.eat();
        return true;
      }
      if (this.inv.daging > 0) {
        this.inv.daging -= 1;
        this.hunger = Math.min(PLAYER.maxHunger, this.hunger + PLAYER.eatMeatRaw);
        game.sounds.eat();
        return true;
      }
    }
    return false;
  }

  cook(game) {
    const fire = this.world.nearestStructure(this.x, this.y, 110, 'campfire');
    if (!fire || !fire.lit) return false;
    if (this.inv.ikan > 0) {
      this.inv.ikan -= 1;
      this.cooked.ikan += 1;
    } else if (this.inv.daging > 0) {
      this.inv.daging -= 1;
      this.cooked.daging += 1;
    } else return false;
    game.sounds.cook();
    game.addScore(SCORE.cooked);
    game.floatText(this.x, this.y - 26, 'Dimasak! (+kenyang)', '#ffb347');
    return true;
  }

  swing(game) {
    if (!this.hasSpear || this.swingCooldown > 0) return false;
    this.swingTimer = 0.25;
    this.swingCooldown = 0.45;
    game.sounds.swing();
    const reach = 70;
    const cx = this.x + this.face * reach;
    let hitAny = false;
    for (const boar of game.boars) {
      if (boar.dead) continue;
      const d = Math.hypot(boar.x - cx, boar.y - this.y);
      if (d < 55) {
        boar.hp -= 1;
        boar.knockback = 0.35;
        boar.fleeTimer = 1.2;
        hitAny = true;
        if (boar.hp <= 0) game.killBoar(boar);
        else game.sounds.boar();
      }
    }
    return hitAny;
  }

  hurt(amount, game) {
    if (this.hurtTimer > 0 || !this.alive) return;
    this.health = Math.max(0, this.health - amount);
    this.hurtTimer = 0.9;
    game.sounds.hurt();
    game.shake(6);
    if (this.health <= 0) game.gameOver();
  }
}
