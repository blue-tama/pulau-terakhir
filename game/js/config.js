// Pulau Terakhir — config.js
// Semua angka tuning game di satu tempat: dunia, waktu, lapar, kerajinan.

export const WORLD = {
  width: 2600,
  height: 1800,
  viewWidth: 1280,
  viewHeight: 800,
  beach: 120, // lebar sabuk pasir di tepi pulau
};

export const TIME = {
  dayLength: 60, // detik siang
  nightLength: 30, // detik malam
  winDay: 3, // api sinyal baru boleh dibangun mulai hari ke-3
  get fullDay() { return this.dayLength + this.nightLength; },
};

export const PLAYER = {
  radius: 16,
  speed: 210, // px per detik
  maxHealth: 100,
  maxHunger: 100,
  hungerDrain: 100 / 170, // lapar habis dalam ~170 detik tanpa makan
  starveDamage: 2.5, // hp per detik saat lapar 0
  stormDamage: 1.2, // hp per detik kehujanan tanpa perlindungan
  boarDamage: 12,
  gatherTime: 0.55, // detik menebang/memetik satu sumber
  gatherRange: 64,
  fishingTime: 2, // detik menunggu ikan menyambar
  eatFruit: 25,
  eatFishRaw: 15,
  eatFishCooked: 40,
  eatMeatRaw: 12,
  eatMeatCooked: 45,
};

export const BOAR = {
  radius: 18,
  speed: 150,
  hp: 2, // pukulan tombak untuk mati
  fearRadius: 170, // lari dari api unggun sejauh ini
  spawnPerNight: 2, // +1 tiap malam berikutnya
};

export const CRAFT = [
  {
    key: '1', id: 'campfire', name: 'Api Unggun', cost: { kayu: 5, batu: 3 },
    desc: 'Cahaya + hangat. Babi hutan takut mendekat. Bisa memasak.',
  },
  {
    key: '2', id: 'shelter', name: 'Gubuk', cost: { kayu: 8, batu: 2 },
    desc: 'Berteduh dari badai, istirahat memulihkan nyawa.',
  },
  {
    key: '3', id: 'torch', name: 'Obor', cost: { kayu: 2 },
    desc: 'Cahaya di sekitarmu saat malam.',
  },
  {
    key: '4', id: 'spear', name: 'Tombak', cost: { kayu: 3, batu: 2 },
    desc: 'Pukul babi hutan dengan Spasi. 2 pukulan = mati.',
  },
  {
    key: '5', id: 'signal', name: 'Api Sinyal', cost: { kayu: 10, batu: 5 },
    desc: 'Hanya di puncak bukit, mulai hari ke-3. Nyalakan = diselamatkan!',
  },
];

export const ITEMS = {
  kayu: { name: 'Kayu', icon: '🪵', color: '#8b5a2b' },
  batu: { name: 'Batu', icon: '🪨', color: '#8d8d8d' },
  buah: { name: 'Buah', icon: '🍎', color: '#e74c3c' },
  ikan: { name: 'Ikan', icon: '🐟', color: '#5dade2' },
  daging: { name: 'Daging', icon: '🍖', color: '#c0392b' },
};

export const SCORE = {
  gather: 5,
  craft: 40,
  boarScared: 25,
  boarKilled: 60,
  daySurvived: 150,
  cooked: 10,
};
