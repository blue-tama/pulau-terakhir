// Pulau Terakhir — crafting.js
// Resep kerajinan: cek biaya, potong inventaris, letakkan bangunan di dunia.

import { CRAFT, SCORE } from './config.js';

export class Crafter {
  constructor(world) {
    this.world = world;
    this.message = '';
    this.messageTimer = 0;
  }

  canAfford(player, recipe) {
    for (const [item, n] of Object.entries(recipe.cost)) {
      if ((player.inv[item] || 0) < n) return false;
    }
    return true;
  }

  pay(player, recipe) {
    for (const [item, n] of Object.entries(recipe.cost)) player.inv[item] -= n;
  }

  // Posisi bangunan: di depan pemain, tidak menabrak pohon/batu/gubuk lain.
  spotFree(x, y) {
    for (const s of this.world.structures) {
      if ((s.x - x) ** 2 + (s.y - y) ** 2 < 70 * 70) return false;
    }
    for (const t of this.world.trees) {
      if (t.wood > 0 && (t.x - x) ** 2 + (t.y - y) ** 2 < 50 * 50) return false;
    }
    return this.world.inGrass(x, y) || this.world.nearPeak(x, y);
  }

  craft(recipeId, player, game) {
    const recipe = CRAFT.find((c) => c.id === recipeId);
    if (!recipe) return false;
    if (!this.canAfford(player, recipe)) {
      this.say(`Butuh ${Object.entries(recipe.cost).map(([k, v]) => `${v} ${k}`).join(' + ')}`);
      return false;
    }
    if (recipeId === 'torch') {
      if (player.hasTorch) { this.say('Obor sudah menyala di tanganmu.'); return false; }
      this.pay(player, recipe);
      player.hasTorch = true;
      game.sounds.craft();
      game.addScore(SCORE.craft);
      game.floatText(player.x, player.y - 26, 'Obor menyala!', '#ffb347');
      return true;
    }
    if (recipeId === 'spear') {
      if (player.hasSpear) { this.say('Tombak sudah di tanganmu.'); return false; }
      this.pay(player, recipe);
      player.hasSpear = true;
      game.sounds.craft();
      game.addScore(SCORE.craft);
      game.floatText(player.x, player.y - 26, 'Tombak dibuat!', '#ffb347');
      return true;
    }
    if (recipeId === 'signal') {
      if (game.day < 3) {
        this.say('Api sinyal hanya bisa dibangun mulai hari ke-3!');
        return false;
      }
      if (this.world.nearestStructure(player.x, player.y, 200, 'signal')) {
        this.say('Api sinyal sudah menyala di puncak!');
        return false;
      }
      if (!this.world.nearPeak(player.x, player.y)) {
        this.say('Api sinyal harus dibangun di puncak bukit (tanda ⚑ di peta)!');
        return false;
      }
      this.pay(player, recipe);
      this.place('signal', this.world.peak.x, this.world.peak.y, game);
      game.sounds.craft();
      game.addScore(SCORE.craft);
      game.lightSignalFire();
      return true;
    }
    // Bangunan: api unggun / gubuk, di depan pemain.
    const bx = player.x + player.face * 56;
    const by = player.y + 30;
    if (!this.spotFree(bx, by)) {
      this.say('Tidak ada ruang di sini — cari tempat lapang!');
      return false;
    }
    if (recipeId === 'campfire' && this.world.nearestStructure(bx, by, 120, 'campfire')) {
      this.say('Sudah ada api unggun di dekat sini.');
      return false;
    }
    if (recipeId === 'shelter' && this.world.nearestStructure(bx, by, 140, 'shelter')) {
      this.say('Sudah ada gubuk di dekat sini.');
      return false;
    }
    this.pay(player, recipe);
    this.place(recipeId, bx, by, game);
    game.sounds.craft();
    game.addScore(SCORE.craft);
    game.floatText(bx, by - 30, recipeId === 'campfire' ? 'Api unggun menyala!' : 'Gubuk berdiri!', '#ffb347');
    return true;
  }

  place(kind, x, y, game) {
    const s = { kind, x, y, lit: kind === 'campfire' || kind === 'signal', born: game.timeOfDay };
    this.world.structures.push(s);
    return s;
  }

  say(text) {
    this.message = text;
    this.messageTimer = 2.5;
  }

  update(dt) {
    if (this.messageTimer > 0) this.messageTimer -= dt;
  }
}
