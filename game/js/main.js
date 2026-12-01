// Pulau Terakhir — main.js
// Orkestrator: loop game, status (judul/main/jeda/menang/kalah), siklus siang-malam,
// badai, kemunculan babi hutan, dan adegan penyelamatan. Termasuk mode ?scene=
// untuk mengambil screenshot (day / night / build / rescue) dari kode game yang sama.

import { WORLD, TIME, PLAYER, CRAFT, SCORE, BOAR } from './config.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { World } from './world.js';
import { Player } from './player.js';
import { Boar, FishSwarm } from './creatures.js';
import { Crafter } from './crafting.js';
import { Renderer } from './render.js';

const params = new URLSearchParams(location.search);
const scene = params.get('scene') || null; // day | night | build | rescue | over
const fastForward = parseFloat(params.get('ff') || '1');
const startTod = parseFloat(params.get('tod') || '0'); // detik awal hari (untuk playtest)

class Game {
  constructor() {
    this.canvas = document.getElementById('game');
    this.canvas.width = WORLD.viewWidth;
    this.canvas.height = WORLD.viewHeight;
    this.input = new Input(this.canvas);
    this.sounds = new SoundBank();
    this.renderer = new Renderer(this.canvas);
    this.world = new World();
    this.player = new Player(this.world);
    this.crafter = new Crafter(this.world);
    this.fishSwarm = new FishSwarm(this.world);
    this.state = 'title';
    this.time = 0;
    this.timeOfDay = 0; // detik dalam satu hari penuh
    this.day = 1;
    this.isNight = false;
    this.nightFactor = 0;
    this.score = 0;
    this.stats = { gathered: 0, crafted: 0, boarsScared: 0, boarsKilled: 0 };
    this.boars = [];
    this.floatTexts = [];
    this.storm = { active: false, timer: 0, nextIn: 45 + Math.random() * 30 };
    this.camera = { x: 0, y: 0 };
    this.shakeTime = 0;
    this.shakeMag = 0;
    this.rescue = { active: false, timer: 0 };
    this.mouseWorld = { x: 0, y: 0 };
    this.craftButtons = [];
    this.last = performance.now();
    this.statusEl = document.getElementById('status');
    this.applyScene();
    if (!scene && startTod > 0) this.timeOfDay = Math.min(startTod, TIME.fullDay - 1);
    requestAnimationFrame((t) => this.frame(t));
  }

  get dayFrac() { return this.timeOfDay / TIME.fullDay; }

  applyScene() {
    if (!scene) return;
    this.state = 'playing';
    const p = this.player;
    if (scene === 'day') {
      this.timeOfDay = 12;
      p.inv = { kayu: 4, batu: 2, buah: 3, ikan: 1, daging: 0 };
      p.x = this.world.start.x - 120;
      p.y = this.world.start.y - 40;
      const tree = this.world.trees[3];
      p.x = tree.x - 40; p.y = tree.y + 10;
      p.gatherTarget = { kind: 'tree', ref: tree };
      p.gatherProgress = 0.3;
    } else if (scene === 'night') {
      this.timeOfDay = TIME.dayLength + 8;
      this.isNight = true;
      this.nightFactor = 1;
      p.inv = { kayu: 6, batu: 4, buah: 2, ikan: 2, daging: 1 };
      p.hasTorch = true;
      p.hasSpear = true;
      const fire = { kind: 'campfire', x: this.world.start.x + 90, y: this.world.start.y + 30, lit: true, born: 0 };
      this.world.structures.push(fire);
      p.x = fire.x - 80; p.y = fire.y + 60;
      this.spawnBoars(3);
      this.boars[0].x = p.x + 190; this.boars[0].y = p.y - 30;
      this.boars[1].x = p.x + 260; this.boars[1].y = p.y + 90;
    } else if (scene === 'build') {
      this.timeOfDay = 30;
      this.day = 2;
      p.inv = { kayu: 9, batu: 6, buah: 4, ikan: 2, daging: 2 };
      p.hasTorch = true;
      const fire = { kind: 'campfire', x: this.world.start.x + 60, y: this.world.start.y + 40, lit: true, born: 0 };
      const hut = { kind: 'shelter', x: this.world.start.x - 140, y: this.world.start.y + 20, lit: false, born: 0 };
      this.world.structures.push(fire, hut);
      p.x = fire.x + 30; p.y = fire.y + 70;
      this.score = 320;
      this.stats.crafted = 2;
      this.stats.gathered = 14;
    } else if (scene === 'rescue') {
      this.timeOfDay = 20;
      this.day = 3;
      p.inv = { kayu: 2, batu: 1, buah: 5, ikan: 3, daging: 2 };
      const sig = { kind: 'signal', x: this.world.peak.x, y: this.world.peak.y, lit: true, born: 0 };
      const fire = { kind: 'campfire', x: this.world.peak.x - 160, y: this.world.peak.y + 120, lit: true, born: 0 };
      this.world.structures.push(sig, fire);
      p.x = this.world.peak.x - 60; p.y = this.world.peak.y + 90;
      this.score = 890;
      this.stats.crafted = 4;
      this.stats.gathered = 31;
      this.rescue.active = true;
      this.rescue.timer = 2.5;
    } else if (scene === 'over') {
      this.timeOfDay = TIME.dayLength + 15;
      this.isNight = true;
      this.nightFactor = 1;
      p.health = 0;
      this.state = 'over';
    }
  }

  frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000) * fastForward;
    this.last = now;
    this.time += dt;
    if (this.state === 'playing') this.update(dt);
    else if (this.state === 'paused') {
      // Jeda: P / Esc melanjutkan (update() tidak jalan saat jeda).
      if (this.input.hit('p', 'escape')) this.state = 'playing';
    }
    else if (this.state === 'title' || this.state === 'over' || this.state === 'win') this.updateMenu(dt);
    this.updateCamera(dt);
    this.renderer.draw(this, dt);
    this.input.endFrame();
    requestAnimationFrame((t) => this.frame(t));
  }

  updateMenu(dt) {
    if (this.state === 'title') {
      if (this.input.hit('enter', ' ') || this.input.mouse.clicked) this.start();
    } else if (this.state === 'over' || this.state === 'win') {
      if (this.input.hit('r', 'enter', ' ') || this.input.mouse.clicked) this.restart();
    }
    // Dunia tetap hidup di latar: ikan berenang, api berkedip.
    this.fishSwarm.update(dt, this.world);
  }

  start() {
    this.sounds.ensure();
    this.sounds.click();
    this.state = 'playing';
    this.announce('Hari 1 — kumpulkan kayu, batu, dan buah sebelum malam!');
  }

  restart() {
    this.world = new World();
    this.player = new Player(this.world);
    this.crafter = new Crafter(this.world);
    this.fishSwarm = new FishSwarm(this.world);
    this.state = 'title';
    this.timeOfDay = 0;
    this.day = 1;
    this.isNight = false;
    this.nightFactor = 0;
    this.score = 0;
    this.stats = { gathered: 0, crafted: 0, boarsScared: 0, boarsKilled: 0 };
    this.boars = [];
    this.floatTexts = [];
    this.storm = { active: false, timer: 0, nextIn: 45 + Math.random() * 30 };
    this.rescue = { active: false, timer: 0 };
    this.applyScene();
  }

  update(dt) {
    // Mouse dalam koordinat dunia (untuk klik kumpul).
    this.mouseWorld.x = this.input.mouse.x + this.camera.x;
    this.mouseWorld.y = this.input.mouse.y + this.camera.y;

    if (this.input.hit('p', 'escape')) {
      this.state = 'paused';
      return;
    }
    if (this.input.hit('m')) {
      this.sounds.ensure();
      const muted = this.sounds.toggleMute();
      this.crafter.say(muted ? 'Suara dimatikan.' : 'Suara dinyalakan.');
    }

    // Siklus siang-malam.
    const prevNight = this.isNight;
    this.timeOfDay += dt;
    if (this.timeOfDay >= TIME.fullDay) {
      this.timeOfDay -= TIME.fullDay;
      this.day += 1;
      this.world.regrow();
      this.addScore(SCORE.daySurvived);
      this.announce(`Hari ${this.day} — kamu bertahan! Buah tumbuh lagi.`);
      this.sounds.dayChime();
    }
    this.isNight = this.timeOfDay >= TIME.dayLength;
    const targetNight = this.isNight ? 1 : 0;
    this.nightFactor += (targetNight - this.nightFactor) * Math.min(1, dt * 1.5);
    if (this.isNight && !prevNight) {
      this.announce('🌙 Malam tiba — babi hutan keluar! Dekati api unggun.');
      this.sounds.nightChime();
      this.spawnBoars(BOAR.spawnPerNight + this.day);
    }

    // Badai: hanya siang hari ke-2+, sekali per hari.
    if (!this.storm.active && this.day >= 2 && !this.isNight) {
      this.storm.nextIn -= dt;
      if (this.storm.nextIn <= 0) {
        this.storm.active = true;
        this.storm.timer = 15;
        this.announce('⛈️ BADAI datang! Berteduh di gubuk atau dekat api!');
        this.sounds.storm();
      }
    }
    if (this.storm.active) {
      this.storm.timer -= dt;
      const shelter = this.world.nearestStructure(this.player.x, this.player.y, 70, 'shelter');
      const fire = this.world.nearestStructure(this.player.x, this.player.y, 110, 'campfire');
      if (!shelter && !fire) {
        this.player.health = Math.max(0, this.player.health - PLAYER.stormDamage * dt);
        if (this.player.health <= 0) this.gameOver();
      }
      if (this.storm.timer <= 0) {
        this.storm.active = false;
        this.storm.nextIn = 40 + Math.random() * 40;
        this.announce('Badai reda. Matahari kembali.');
      }
    }

    // Kerajinan: tombol 1-5 atau klik tombol di HUD.
    for (const c of CRAFT) {
      if (this.input.hit(c.key)) this.tryCraft(c.id);
    }
    let clickedButton = false;
    if (this.input.mouse.clicked) {
      for (const b of this.craftButtons) {
        if (this.input.mouse.x >= b.x && this.input.mouse.x <= b.x + b.w
          && this.input.mouse.y >= b.y && this.input.mouse.y <= b.y + b.h) {
          clickedButton = true;
          this.tryCraft(b.id);
        }
      }
    }
    if (this.input.hit('q')) this.player.cook(this);
    if (this.input.hit('f')) {
      if (this.player.eat('buah', this)) this.floatText(this.player.x, this.player.y - 26, '+25 kenyang', '#8bc34a');
    }
    if (this.input.hit('g')) {
      if (this.player.eat('ikan', this) || this.player.eat('daging', this)) {
        this.floatText(this.player.x, this.player.y - 26, 'Makan! Kenyang naik', '#8bc34a');
      }
    }
    if (this.input.hit(' ') || (this.input.mouse.clicked && !clickedButton)) {
      // Klik di dunia = serang ke arah klik (kalau ada tombak).
      if (this.player.hasSpear) this.player.swing(this);
    }

    this.player.update(dt, this.input, this);
    this.fishSwarm.update(dt, this.world);
    for (const s of this.world.fishSpots) if (s.cooldown > 0) s.cooldown -= dt;
    for (const b of this.boars) b.update(dt, this);
    this.boars = this.boars.filter((b) => !b.dead);
    this.crafter.update(dt);
    for (const f of this.floatTexts) f.life -= dt;
    this.floatTexts = this.floatTexts.filter((f) => f.life > 0);
    if (this.shakeTime > 0) this.shakeTime -= dt;

    // Penyelamatan: kapal datang 8 detik setelah api sinyal menyala.
    if (this.rescue.active) {
      this.rescue.timer -= dt;
      if (this.rescue.timer <= 0) this.win();
    }
    if (this.player.health <= 0 && this.state === 'playing') this.gameOver();
  }

  tryCraft(id) {
    this.crafter.craft(id, this.player, this);
  }

  spawnBoars(n) {
    const p = this.player;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 520 + Math.random() * 260;
      const x = Math.max(40, Math.min(this.world.w - 40, p.x + Math.cos(a) * r));
      const y = Math.max(40, Math.min(this.world.h - 40, p.y + Math.sin(a) * r));
      this.boars.push(new Boar(x, y, this.day));
    }
  }

  killBoar(boar) {
    boar.dead = true;
    this.stats.boarsKilled += 1;
    this.addScore(SCORE.boarKilled);
    this.player.inv.daging += 1;
    this.sounds.boarDie();
    this.floatText(boar.x, boar.y - 24, '+1 Daging', '#c0392b');
  }

  lightSignalFire() {
    this.rescue.active = true;
    this.rescue.timer = 8;
    this.announce('🔥 Api sinyal menyala! Kapal melihatmu — bertahan 8 detik!');
    this.sounds.dayChime();
  }

  win() {
    this.state = 'win';
    this.sounds.win();
    this.announce('Kamu diselamatkan!');
  }

  gameOver() {
    if (this.state !== 'playing') return;
    this.state = 'over';
    this.sounds.lose();
  }

  addScore(n) {
    this.score += n;
    if (n === SCORE.gather) this.stats.gathered += 1;
    if (n === SCORE.craft) this.stats.crafted += 1;
  }

  floatText(x, y, text, color) {
    this.floatTexts.push({ x, y, text, color, life: 1.2, maxLife: 1.2 });
  }

  shake(mag) {
    this.shakeTime = 0.3;
    this.shakeMag = mag;
  }

  announce(text) {
    this.crafter.say(text);
    if (this.statusEl) this.statusEl.textContent = text;
  }

  contextHint() {
    const p = this.player;
    if (p.fishing > 0) return '🎣 Memancing... tunggu sebentar!';
    const spot = this.world.nearestFishSpot(p.x, p.y, 90);
    if (spot && spot.cooldown <= 0) return 'Tekan E untuk memancing di sini';
    const fire = this.world.nearestStructure(p.x, p.y, 110, 'campfire');
    if (fire && fire.lit && (p.inv.ikan > 0 || p.inv.daging > 0)) return 'Tekan Q untuk memasak di api';
    if (this.world.nearestTree(p.x, p.y, PLAYER.gatherRange)) return 'Tahan E untuk menebang pohon';
    if (this.world.nearestRock(p.x, p.y, PLAYER.gatherRange)) return 'Tahan E untuk mengambil batu';
    if (this.world.nearestBush(p.x, p.y, PLAYER.gatherRange)) return 'Tahan E untuk memetik buah';
    if (this.isNight && !fire) return 'Malam berbahaya — bangun api unggun [1]!';
    if (this.day >= 3 && this.world.nearPeak(p.x, p.y)) return 'Di puncak! Bangun api sinyal [5] untuk pulang!';
    return '';
  }

  updateCamera(dt) {
    const tx = Math.max(0, Math.min(this.world.w - WORLD.viewWidth, this.player.x - WORLD.viewWidth / 2));
    const ty = Math.max(0, Math.min(this.world.h - WORLD.viewHeight, this.player.y - WORLD.viewHeight / 2));
    const k = 1 - Math.pow(0.001, dt);
    this.camera.x += (tx - this.camera.x) * k;
    this.camera.y += (ty - this.camera.y) * k;
  }
}

const game = new Game();
// Hook untuk playtest otomatis (membaca status, bukan mengubah aturan main).
window.pulauGame = game;
