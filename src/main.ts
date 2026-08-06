import { Enemy, Point, EnemyConfig, EnemyType } from './enemy';
import { Tower, TowerType, Projectile, Particle, Effect } from './tower';
import { soundManager } from './audio';

const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

// HUD & Overlays
const livesEl = document.getElementById('lives-val')!;
const goldEl = document.getElementById('gold-val')!;
const waveEl = document.getElementById('wave-val')!;
const scoreEl = document.getElementById('score-val')!;
const gameOverOverlay = document.getElementById('game-over-overlay')!;
const waveCompleteOverlay = document.getElementById('wave-complete-overlay')!;
const mainMenuOverlay = document.getElementById('main-menu-overlay')!;
const levelSelectOverlay = document.getElementById('level-select-overlay')!;
const stageClearedOverlay = document.getElementById('stage-cleared-overlay')!;
const settingsModal = document.getElementById('settings-modal')!;
const towerModal = document.getElementById('tower-modal')!;

// Buttons
const restartBtn = document.getElementById('restart-btn')!;
const nextWaveBtn = document.getElementById('next-wave-btn')!;
const startWaveBtn = document.getElementById('start-wave-btn')!;
const startGameBtn = document.getElementById('start-game-btn')!;
const mainSettingsBtn = document.getElementById('main-settings-btn')!;
const closeSettingsBtn = document.getElementById('close-settings-btn')!;
const pauseBtn = document.getElementById('pause-btn')!;
const ffBtn = document.getElementById('ff-btn')!;
const volumeSlider = document.getElementById('volume-slider') as HTMLInputElement;
const autoWaveToggle = document.getElementById('auto-wave-toggle') as HTMLInputElement;
const nextStageBtn = document.getElementById('next-stage-btn')!;
const stageClearedMenuBtn = document.getElementById('stage-cleared-menu-btn')!;
const levelSelectBackBtn = document.getElementById('level-select-back-btn')!;

// Modal Elements
const modalTitle = document.getElementById('modal-title')!;
const modalUpgradeBtn = document.getElementById('modal-upgrade-btn')!;
const modalUpgradeCost = document.getElementById('modal-upgrade-cost')!;
const modalSellBtn = document.getElementById('modal-sell-btn')!;
const modalSellVal = document.getElementById('modal-sell-val')!;
const upgradePreview = document.getElementById('upgrade-preview')!;
const upgradePreviewText = document.getElementById('upgrade-preview-text')!;
const buffIndicator = document.getElementById('buff-indicator')!;
const buffIndicatorText = document.getElementById('buff-indicator-text')!;

// Shop & Actions
const towerCards = document.querySelectorAll('.tower-card');
const levelButtons = document.querySelectorAll<HTMLButtonElement>('.level-btn');

interface StageConfig {
  waypoints: Point[];
  lanes: Point[][];
  startingGold: number;
  startingLives: number;
  totalWaves: number;
  mapName: string;
  mapNameKey: string;
}

const stageConfigs: Record<number, StageConfig> = {
  1: {
    waypoints: [
      // Single simple-but-strategic lane: a wide 3-column serpentine with a
      // few turnarounds, offering clean chokepoints for tower placement.
      { x: 0, y: 160 }, { x: 320, y: 160 }, { x: 320, y: 520 },
      { x: 600, y: 520 }, { x: 600, y: 160 }, { x: 880, y: 160 },
      { x: 880, y: 460 }, { x: 1024, y: 460 }
    ],
    // Single continuous lane (one spawner, one clean serpentine path)
    lanes: [
      [
        { x: 0, y: 160 }, { x: 320, y: 160 }, { x: 320, y: 520 },
        { x: 600, y: 520 }, { x: 600, y: 160 }, { x: 880, y: 160 },
        { x: 880, y: 460 }, { x: 1024, y: 460 }
      ]
    ],
    startingGold: 350,
    startingLives: 20,
    totalWaves: 10,
    mapName: 'Stage 1: Sector Alpha',
    mapNameKey: 'stage1Name'
  },
  2: {
    waypoints: [
      { x: 0, y: 160 }, { x: 200, y: 160 }, { x: 200, y: 560 },
      { x: 400, y: 560 }, { x: 400, y: 120 }, { x: 700, y: 120 },
      { x: 700, y: 400 }, { x: 1024, y: 400 }
    ],
    lanes: [
      // Lane A (top)
      [
        { x: 0, y: 120 }, { x: 200, y: 120 }, { x: 200, y: 420 },
        { x: 480, y: 420 }, { x: 480, y: 160 }, { x: 1024, y: 400 }
      ],
      // Lane B (bottom)
      [
        { x: 0, y: 520 }, { x: 200, y: 520 }, { x: 200, y: 280 },
        { x: 480, y: 280 }, { x: 480, y: 520 }, { x: 1024, y: 400 }
      ]
    ],
    startingGold: 300,
    startingLives: 15,
    totalWaves: 15,
    mapName: 'Stage 2: Sector Gamma',
    mapNameKey: 'stage2Name'
  },
  3: {
    waypoints: [
      { x: 0, y: 300 }, { x: 170, y: 300 }, { x: 170, y: 80 },
      { x: 420, y: 80 }, { x: 420, y: 520 }, { x: 650, y: 520 },
      { x: 650, y: 160 }, { x: 880, y: 160 }, { x: 880, y: 450 }, { x: 1024, y: 450 }
    ],
    // Two-lane design that DIFFERS from Stage 2 (which used parallel top/bottom
    // vertical U-turns). Stage 3 uses two long mirror-serpentine lanes that
    // interleave horizontally across the whole board before converging at a
    // shared southern funnel into the base.
    lanes: [
      // Lane A (high serpentine, weaving between top and mid rackers)
      [
        { x: 0, y: 150 }, { x: 200, y: 150 }, { x: 200, y: 520 },
        { x: 460, y: 520 }, { x: 460, y: 120 }, { x: 640, y: 120 },
        { x: 640, y: 480 }, { x: 820, y: 480 }, { x: 820, y: 200 },
        { x: 1024, y: 200 }
      ],
      // Lane B (mirror, offset vertically, funneling to the same base)
      [
        { x: 0, y: 520 }, { x: 200, y: 520 }, { x: 200, y: 150 },
        { x: 460, y: 150 }, { x: 460, y: 470 }, { x: 640, y: 470 },
        { x: 640, y: 130 }, { x: 820, y: 130 }, { x: 820, y: 400 },
        { x: 1024, y: 400 }
      ]
    ],
    startingGold: 250,
    startingLives: 12,
    totalWaves: 20,
    mapName: 'Stage 3: Sector Omega',
    mapNameKey: 'stage3Name'
  }
};

interface GameState {
  stage: number;
  stageConfig: StageConfig;
  lives: number;
  gold: number;
  wave: number;
  score: number;
  gameActive: boolean;
  waveInProgress: boolean;
  gameSpeed: number;
  waypoints: Point[];
  lanes: Point[][];
  enemies: Enemy[];
  towers: Tower[];
  projectiles: Projectile[];
  particles: Particle[];
  effects: Effect[];
  spawnQueue: EnemyConfig[];
  spawnTimer: number;
  spawnInterval: number;
  selectedTowerType: TowerType | null;
  selectedPlacedTower: Tower | null;
  autoWaveTimer: number;
  mouseX: number;
  mouseY: number;
  orbitalCooldown: number;
  empCooldown: number;
  spellActive: 'orbital' | null;
  empFlashTimer: number;
  screenShake: number;
}

let game: GameState;
let unlockedStages = 1;
let placementValid = true;
// Aim & Confirm placement state: holds the preview cell while the player is
// aiming (touch). The tower is NOT built until BUILD is confirmed.
let aimX = 0;
let aimY = 0;
let isAiming = false;

// ---------- Localization (EN / ID) ----------
type Lang = 'en' | 'id';
const I18N: Record<Lang, Record<string, string>> = {
  en: {
    gameTitle: 'ETHEREAL VOID',
    tagline: 'Defend the core against multi-dimensional anomalies and aerial drones.',
    levelSelect: 'Level Select',
    enemyIndex: 'Enemy Index',
    towerIndex: 'Tower Index',
    settings: 'Settings',
    selectSector: 'SELECT SECTOR',
    enemyIndexTitle: 'ENEMY INDEX',
    towerIndexTitle: 'TOWER INDEX',
    backToMenu: 'Back to Menu',
    systemSettings: 'SYSTEM SETTINGS',
    masterVolume: 'Master Volume',
    language: 'Language / Bahasa',
    resume: 'Resume',
    stageCleared: 'STAGE CLEARED!',
    sectorSecured: 'Sector secured.',
    nextStage: 'Next Stage',
    returnToMenu: 'Return to Menu',
    voidConsumed: 'VOID CONSUMED',
    defensesFallen: 'Your defenses have fallen.',
    reEngage: 'Re-engage Void',
    sectorSecuredTitle: 'SECTOR SECURED',
    prepareNext: 'Prepare for the next influx.',
    nextWave: 'Next Wave',
    lives: 'Lives',
    gold: 'Gold',
    wave: 'Wave',
    score: 'Score',
    auto: 'Auto',
    startWave: 'Start Wave',
    upgrade: 'Upgrade',
    sell: 'Sell',
    close: 'Close',
    insufficientGold: 'Insufficient Gold!',
    blockedByPath: 'Blocked by Path!',
    tooClose: 'Too close!',
    maxLevel: 'MAX LEVEL',
    orbitalPrompt: 'ORBITAL STRIKE — click to fire',
    emp: 'EMP!',
    livesLost: 'Lives!',
    passive: 'Passive',
    currentBuffs: 'Current Buffs',
    nextUpgrade: 'Next Upgrade',
    noBuffs: 'No active buffs (place a Support Node nearby).',
    build: 'BUILD',
    cancel: '✕',
    aimHint: 'Tap to aim',
    buffAura: '× Support aura → +',
    buffRange: '% Range',
    buffAtkSpd: '% ATK SPD',
    spawn: 'SPAWN',
    stage: 'Stage',
    locked: '🔒',
    orbitalStrike: 'Orbital Strike',
    generates: 'Generates',
    dmg: 'DMG:',
    atkSpd: 'ATK SPD:',
    rng: 'RNG:',
    kills: 'Kills:',
    yield: 'Yield:',
    level: 'Lvl',
    stage1Name: 'Stage 1: Sector Alpha',
    stage2Name: 'Stage 2: Sector Gamma',
    stage3Name: 'Stage 3: Sector Omega',
    stageClearedMsg: 'Sector secured. Stage {n} complete!',
    enemyNameBasic: 'Basic Anomaly',
    enemyNameSentinel: 'Sentinel Fortress',
    enemyNamePhantom: 'Phantom Wraith',
    enemyNameSwarmer: 'Swarmer Dart',
    enemyNameRegenerator: 'Regenerator',
    enemyNameAerial: 'Aerial Drone',
    enemyNameStealth: 'Stealth Dart',
    enemyNameBoss: 'Void Citadel',
    enemyDescBasic: 'Standard ground unit. Armored square that advances steadily along the path. Low HP, medium speed.',
    enemyDescSentinel: 'Hexagonal fortress unit with an energy shield. The shield absorbs damage before HP is affected.',
    enemyDescPhantom: 'Sleek diamond that weaves side-to-side as it advances. Hard to hit at high speeds.',
    enemyDescSwarmer: 'Fragile but fast. Swarms in large numbers and overwhelms defenses quickly.',
    enemyDescRegenerator: 'Slow tank that regenerates 15% of its max HP per second when not recently damaged.',
    enemyDescAerial: 'Flies straight toward the base, ignoring ground paths. Only anti-air towers can target it.',
    enemyDescStealth: 'Invisible to Heavy Snipers and Flak Batteries. Requires emitters, suppressors, or special detection.',
    enemyDescBoss: 'Massive boss with heavy HP and shield. Immune to crowd control. Appears every 5th wave.',
    towerNameEmitter: 'Rapid Emitter',
    towerNameSuppressor: 'Suppressor Pulse',
    towerNameSniper: 'Heavy Sniper',
    towerNameSupport: 'Support Node',
    towerNameMiner: 'Data Miner',
    towerNameFlak: 'Flak Battery',
    towerDescEmitter: 'Fires a piercing laser down a straight lane, damaging ALL enemies in the beam. Lvl 2: +25% DMG. Lvl 3: Applies Bleed (DoT).',
    passiveEmitter: 'Fires a piercing laser down a straight lane, damaging ALL enemies in the beam.',
    passiveNextEmitter: 'Lvl 2: +25% DMG. Lvl 3: Applies Bleed (DoT) to hit enemies.',
    passiveSuppressor: 'Emits a periodic shockwave that damages and slows all enemies in its radius.',
    passiveNextSuppressor: 'Lvl 3: Shockwave melts enemy shields.',
    passiveSniper: 'Extremely slow but fires a high-velocity piercing round that ignores shields. Range increases after every 10 kills.',
    passiveNextSniper: 'Lvl 2: +45% damage. Lvl 3: Mini-stuns enemies on hit.',
    passiveSupport: 'Projects a non-stacking aura that boosts fire rate (+15%/+20%/+25%) and range (+10%) of adjacent towers.',
    passiveNextSupport: 'Lvl 2: +20% ATK SPD. Lvl 3: +25% ATK SPD.',
    passiveMiner: 'Generates passive gold while waves are active.',
    passiveNextMiner: 'Lvl 2: +80% yield. Lvl 3: +160% yield.',
    passiveFlak: 'AA turret. Fires explosive flak shells that deal Area of Effect splash damage to all enemies within the blast radius. Prioritizes aerial targets.',
    passiveNextFlak: 'Lvl 2: +45% damage. Lvl 3: +65% blast radius.',
    towerDescSuppressor: 'Emits a periodic shockwave that damages and slows all enemies in its radius. Lvl 3: Shockwave melts enemy shields.',
    towerDescSniper: 'Extremely slow but fires a high-velocity piercing round that ignores shields. Range increases after every 10 kills.',
    towerDescSupport: 'Projects a non-stacking aura that boosts fire rate and range of adjacent towers.',
    towerDescMiner: 'Generates passive gold while waves are active. Lvl 2: +80% yield. Lvl 3: +160% yield.',
    towerDescFlak: 'AA turret. Fires explosive flak shells that deal AoE splash damage. Prioritizes aerial targets.'
  },
  id: {
    gameTitle: 'KEHAMPANAN ETERNAL',
    tagline: 'Pertahankan inti dari anomali multidimensi dan drone udara.',
    levelSelect: 'Pilih Level',
    enemyIndex: 'Indeks Musuh',
    towerIndex: 'Indeks Menara',
    settings: 'Pengaturan',
    selectSector: 'PILIH SEKTOR',
    enemyIndexTitle: 'INDEKS MUSUH',
    towerIndexTitle: 'INDEKS MENARA',
    backToMenu: 'Kembali ke Menu',
    systemSettings: 'PENGATURAN SISTEM',
    masterVolume: 'Volume Utama',
    language: 'Bahasa / Language',
    resume: 'Lanjutkan',
    stageCleared: 'TAHAP SELESAI!',
    sectorSecured: 'Sektor diamankan.',
    nextStage: 'Tahap Berikutnya',
    returnToMenu: 'Kembali ke Menu',
    voidConsumed: 'KEHAMPANAN MENGUASAI',
    defensesFallen: 'Pertahananmu telah runtuh.',
    reEngage: 'Kontak Kembali',
    sectorSecuredTitle: 'SEKTOR DIAMANKAN',
    prepareNext: 'Bersiaplah untuk serangan berikutnya.',
    nextWave: 'Wave Berikutnya',
    lives: 'Nyawa',
    gold: 'Emas',
    wave: 'Wave',
    score: 'Skor',
    auto: 'Auto',
    startWave: 'Mulai Wave',
    upgrade: 'Tingkatkan',
    sell: 'Jual',
    close: 'Tutup',
    insufficientGold: 'Emas Tidak Cukup!',
    blockedByPath: 'Terhalang Jalur!',
    tooClose: 'Terlalu dekat!',
    maxLevel: 'LEVEL MAKSIMUM',
    orbitalPrompt: 'SERANGAN ORBITAL — klik untuk menembak',
    emp: 'EMP!',
    livesLost: 'Nyawa!',
    passive: 'Pasif',
    currentBuffs: 'Buff Saat Ini',
    nextUpgrade: 'Peningkatan Berikutnya',
    noBuffs: 'Tidak ada buff aktif (tempatkan Support Node di dekatnya).',
    build: 'PASANG',
    cancel: '✕',
    aimHint: 'Ketuk untuk membidik',
    buffAura: '× aura Support → +',
    buffRange: '% Jangkauan',
    buffAtkSpd: '% ATK SPD',
    spawn: 'SPAWN',
    stage: 'Tahap',
    locked: '🔒',
    orbitalStrike: 'Serangan Orbital',
    generates: 'Menghasilkan',
    dmg: 'DMG:',
    atkSpd: 'ATK SPD:',
    rng: 'RNG:',
    kills: 'Kill:',
    yield: 'Hasil:',
    level: 'Lvl',
    stage1Name: 'Tahap 1: Sektor Alpha',
    stage2Name: 'Tahap 2: Sektor Gamma',
    stage3Name: 'Tahap 3: Sektor Omega',
    stageClearedMsg: 'Sektor diamankan. Tahap {n} selesai!',
    enemyNameBasic: 'Anomali Dasar',
    enemyNameSentinel: 'Benteng Sentinel',
    enemyNamePhantom: 'Hantu Phantom',
    enemyNameSwarmer: 'Panah Swarmer',
    enemyNameRegenerator: 'Regenerator',
    enemyNameAerial: 'Drone Udara',
    enemyNameStealth: 'Panah Siluman',
    enemyNameBoss: 'Benteng Void',
    enemyDescBasic: 'Unit darat standar. Kotak lapis baja yang maju mantap di sepanjang jalur. HP rendah, kecepatan sedang.',
    enemyDescSentinel: 'Unit benteng heksagonal dengan perisai energi. Perisai menyerap damage sebelum HP terpengaruh.',
    enemyDescPhantom: 'Bentuk belah ketupat ramping yang bergerak zig-zag saat maju. Sulit terkena pada kecepatan tinggi.',
    enemyDescSwarmer: 'Rapuh tapi cepat. Menyerbu dalam jumlah besar dan cepat menghancurkan pertahanan.',
    enemyDescRegenerator: 'Tank lambat yang meregenerasi 15% HP maksimum per detik saat tidak baru saja terkena damage.',
    enemyDescAerial: 'Terbang lurus menuju pangkalan, mengabaikan jalur darat. Hanya menara anti-udara yang bisa menargetkannya.',
    enemyDescStealth: 'Tidak terlihat oleh Heavy Sniper dan Flak. Membutuhkan emitter, suppressor, atau deteksi khusus.',
    enemyDescBoss: 'Boss besar dengan HP dan perisai berat. Kebal terhadap crowd control. Muncul setiap wave ke-5.',
    towerNameEmitter: 'Emitter Cepat',
    towerNameSuppressor: 'Denyut Suppressor',
    towerNameSniper: 'Penembak Jitu',
    towerNameSupport: 'Node Pendukung',
    towerNameMiner: 'Penambang Data',
    towerNameFlak: 'Baterai Flak',
    towerDescEmitter: 'Menembakkan laser tembus dalam garis lurus, merusak SEMUA musuh di lintasannya. Lvl 2: +25% DMG. Lvl 3: Memberi Bleed (DoT).',
    passiveEmitter: 'Menembakkan laser tembus dalam garis lurus, merusak SEMUA musuh di lintasannya.',
    passiveNextEmitter: 'Lvl 2: +25% DMG. Lvl 3: Memberi Bleed (DoT) pada musuh yang terkena.',
    passiveSuppressor: 'Memancarkan gelombang kejut berkala yang merusak dan memperlambat semua musuh dalam radius.',
    passiveNextSuppressor: 'Lvl 3: Gelombang melelehkan perisai musuh.',
    passiveSniper: 'Sangat lambat tetapi menembak peluru tembus kecepatan tinggi yang mengabaikan perisai. Jangkauan bertambah setiap 10 kill.',
    passiveNextSniper: 'Lvl 2: +45% damage. Lvl 3: Mini-stun musuh saat terkena.',
    passiveSupport: 'Memancarkan aura non-stacking yang meningkatkan kecepatan tembak (+15%/+20%/+25%) dan jangkauan (+10%) menara di dekatnya.',
    passiveNextSupport: 'Lvl 2: +20% ATK SPD. Lvl 3: +25% ATK SPD.',
    passiveMiner: 'Menghasilkan emas pasif selama wave aktif.',
    passiveNextMiner: 'Lvl 2: +80% hasil. Lvl 3: +160% hasil.',
    passiveFlak: 'Menara AA. Menembak peluru flak eksplosif dengan damage Area of Effect pada semua musuh dalam radius ledakan. Memprioritaskan target udara.',
    passiveNextFlak: 'Lvl 2: +45% damage. Lvl 3: +65% radius ledakan.',
    towerDescSuppressor: 'Memancarkan gelombang kejut berkala yang merusak dan memperlambat semua musuh dalam radius. Lvl 3: Gelombang melelehkan perisai musuh.',
    towerDescSniper: 'Sangat lambat tetapi menembak peluru tembus kecepatan tinggi yang mengabaikan perisai. Jangkauan bertambah setiap 10 kill.',
    towerDescSupport: 'Memancarkan aura non-stacking yang meningkatkan kecepatan tembak dan jangkauan menara di dekatnya.',
    towerDescMiner: 'Menghasilkan emas pasif selama wave aktif. Lvl 2: +80% hasil. Lvl 3: +160% hasil.',
    towerDescFlak: 'Menara AA. Menembak peluru flak eksplosif dengan damage Area of Effect. Memprioritaskan target udara.'
  }
};

let currentLang: Lang = 'en';
function t(key: string): string {
  return I18N[currentLang]?.[key] ?? I18N.en[key] ?? key;
}

function applyLanguage() {
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });
  // data-i18n-keep: replace only the label text, preserving child elements (e.g. Upgrade (100G))
  document.querySelectorAll<HTMLElement>('[data-i18n-keep]').forEach(el => {
    const key = el.getAttribute('data-i18n-keep');
    if (key) {
      const child = el.querySelector('span');
      if (child) {
        // Rebuild text node before the span
        el.childNodes.forEach(n => { if (n.nodeType === Node.TEXT_NODE && n.textContent?.trim()) n.textContent = t(key); });
      } else {
        el.textContent = t(key);
      }
    }
  });
  // Dynamic labels that get re-rendered
  if (game && game.selectedPlacedTower) updateTowerModalPosition(game.selectedPlacedTower);
  updateSpellUI();
  updateHUD();
  renderLevelButtons();
  try { localStorage.setItem('ev_lang', currentLang); } catch { /* noop */ }
}

// ---------- Tower Index data ----------
const towerIndexData: { type: TowerType; cost: number; color: string; nameKey: string; descKey: string }[] = [
  { type: 'emitter', cost: 100, color: '#00f3ff', nameKey: 'towerNameEmitter', descKey: 'towerDescEmitter' },
  { type: 'suppressor', cost: 175, color: '#b000ff', nameKey: 'towerNameSuppressor', descKey: 'towerDescSuppressor' },
  { type: 'sniper', cost: 250, color: '#ff007f', nameKey: 'towerNameSniper', descKey: 'towerDescSniper' },
  { type: 'support', cost: 150, color: '#00ff88', nameKey: 'towerNameSupport', descKey: 'towerDescSupport' },
  { type: 'miner', cost: 125, color: '#ffaa00', nameKey: 'towerNameMiner', descKey: 'towerDescMiner' },
  { type: 'flak', cost: 200, color: '#ff9f00', nameKey: 'towerNameFlak', descKey: 'towerDescFlak' }
];

function renderTowerIndex() {
  const list = document.getElementById('tower-index-list')!;
  list.innerHTML = '';
  for (const ti of towerIndexData) {
    const item = document.createElement('div');
    item.className = 'enemy-index-item';

    const header = document.createElement('div');
    header.style.display = 'flex';
    header.style.alignItems = 'center';
    header.style.gap = '10px';

    // Draw the tower hex icon
    const icon = document.createElement('canvas');
    icon.width = 36;
    icon.height = 36;
    const ictx = icon.getContext('2d')!;
    ictx.translate(18, 18);
    ictx.fillStyle = '#0a0a1a';
    ictx.strokeStyle = ti.color;
    ictx.lineWidth = 2;
    ictx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      if (i === 0) ictx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
      else ictx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
    }
    ictx.closePath();
    ictx.fill();
    ictx.stroke();
    ictx.fillStyle = ti.color;
    ictx.beginPath();
    ictx.arc(0, 0, 5, 0, Math.PI * 2);
    ictx.fill();

    const title = document.createElement('h4');
    title.style.marginBottom = '0';
    title.textContent = `${t(ti.nameKey)} (${ti.cost}G)`;

    const desc = document.createElement('p');
    desc.textContent = t(ti.descKey);

    header.appendChild(icon);
    header.appendChild(title);
    item.appendChild(header);
    item.appendChild(desc);
    list.appendChild(item);
  }
}

// ---------- Tower Index wiring ----------
const towerIndexOverlay = document.getElementById('tower-index-overlay')!;
const towerIndexBtn = document.getElementById('tower-index-btn');
const towerIndexBackBtn = document.getElementById('tower-index-back-btn');
if (towerIndexBtn) {
  towerIndexBtn.addEventListener('click', () => {
    soundManager.playClick();
    renderTowerIndex();
    towerIndexOverlay.classList.remove('hidden');
  });
}
if (towerIndexBackBtn) {
  towerIndexBackBtn.addEventListener('click', () => {
    soundManager.playClick();
    towerIndexOverlay.classList.add('hidden');
  });
}

function loadProgress() {
  try {
    const saved = parseInt(localStorage.getItem('ev_unlocked') || '1', 10);
    unlockedStages = Number.isFinite(saved) ? saved : 1;
  } catch {
    unlockedStages = 1;
  }
}

function saveProgress() {
  try {
    localStorage.setItem('ev_unlocked', unlockedStages.toString());
  } catch {
    /* storage unavailable */
  }
}

function updateHUD() {
  if (!game || !game.stageConfig) return;
  livesEl.textContent = game.lives.toString();
  goldEl.textContent = game.gold.toString();
  waveEl.textContent = `${game.wave}/${game.stageConfig.totalWaves}`;
  scoreEl.textContent = game.score.toString();
  document.getElementById('map-indicator')!.textContent = t(game.stageConfig.mapNameKey);
  // Localize HUD labels
  document.querySelector('#hud .hud-item:nth-child(1) span:first-child')!.textContent = `${t('lives')}:`;
  document.querySelector('#hud .hud-item:nth-child(2) span:first-child')!.textContent = `${t('gold')}:`;
  document.querySelector('#hud .hud-item:nth-child(3) span:first-child')!.textContent = `${t('wave')}:`;
  document.querySelector('#hud .hud-item:nth-child(4) span:first-child')!.textContent = `${t('score')}:`;
  document.querySelector('#auto-wave-toggle')!.textContent = '';
  document.querySelector('.auto-wave-label span')!.textContent = t('auto');
}

// Full state reset: rebuild a fresh GameState for the given stage. No ghost towers.
function startStage(stage: number) {
  const config = stageConfigs[stage];
  game = {
    stage,
    stageConfig: config,
    lives: config.startingLives,
    gold: config.startingGold,
    wave: 1,
    score: 0,
    gameActive: true,
    waveInProgress: false,
    gameSpeed: 1.0,
    waypoints: config.waypoints.map(w => ({ ...w })),
    lanes: config.lanes.map(lane => lane.map(w => ({ ...w }))),
    enemies: [],
    towers: [],
    projectiles: [],
    particles: [],
    effects: [],
    spawnQueue: [],
    spawnTimer: 0,
    spawnInterval: 1.0,
    selectedTowerType: null,
    selectedPlacedTower: null,
    autoWaveTimer: 0,
    mouseX: 0,
    mouseY: 0,
    // Spells start on FULL cooldown each new stage — players must wait to use them.
    orbitalCooldown: ORBITAL_COOLDOWN,
    empCooldown: EMP_COOLDOWN,
    spellActive: null,
    empFlashTimer: 0,
    screenShake: 0
  };

  // Hide all overlays, reset shop selection
  mainMenuOverlay.classList.add('hidden');
  levelSelectOverlay.classList.add('hidden');
  stageClearedOverlay.classList.add('hidden');
  settingsModal.classList.add('hidden');
  gameOverOverlay.classList.add('hidden');
  waveCompleteOverlay.classList.add('hidden');
  towerModal.classList.add('hidden');
  startWaveBtn.classList.remove('hidden');
  ffBtn.textContent = '⚡ x1';
  towerCards.forEach(c => c.classList.remove('selected'));
  cancelPlacement();
  updateHUD();
  updateSpellUI();
}

function returnToMainMenu() {
  game = {
    ...game,
    gameActive: false,
    waveInProgress: false,
    enemies: [], towers: [], projectiles: [], particles: [], effects: [], spawnQueue: [],
    lanes: [],
    selectedPlacedTower: null,
    orbitalCooldown: 0,
    empCooldown: 0,
    spellActive: null
  };
  towerModal.classList.add('hidden');
  settingsModal.classList.add('hidden');
  stageClearedOverlay.classList.add('hidden');
  gameOverOverlay.classList.add('hidden');
  waveCompleteOverlay.classList.add('hidden');
  mainMenuOverlay.classList.remove('hidden');
}

// Wave spawner generator with exponential scaling and multi-lane distribution
function prepareWave(waveNum: number) {
  game.spawnQueue = [];
  const hpMul = Math.pow(1.18, waveNum - 1);
  const spdMul = 1 + 0.04 * (waveNum - 1);
  const isBossWave = waveNum % 5 === 0;
  const laneCount = game.lanes.length;

  if (isBossWave) {
    // Boss spawns at the first spawner; escorts split across lanes
    const bossLane = 0;
    game.spawnQueue.push({
      type: 'boss',
      hp: Math.round((700 + waveNum * 200) * hpMul),
      maxHp: Math.round((700 + waveNum * 200) * hpMul),
      shield: Math.round((500 + waveNum * 150) * hpMul),
      maxShield: Math.round((500 + waveNum * 150) * hpMul),
      speed: 30 * spdMul,
      radius: 28,
      reward: 250,
      color: '#ff0055',
      laneIndex: bossLane
    });
    for (let i = 0; i < 6; i++) {
      const lane = i % laneCount;
      game.spawnQueue.push({
        type: 'sentinel',
        hp: Math.round((150 + waveNum * 30) * hpMul),
        maxHp: Math.round((150 + waveNum * 30) * hpMul),
        shield: Math.round(100 * hpMul),
        maxShield: Math.round(100 * hpMul),
        speed: 45 * spdMul,
        radius: 14,
        reward: 35,
        color: '#b000ff',
        laneIndex: lane
      });
    }
    return;
  }

  const count = 6 + waveNum * 4;
  // Interleave enemies across lanes so both spawners produce simultaneously
  for (let i = 0; i < count; i++) {
    const lane = i % laneCount;
    const r = Math.random();
    let type: EnemyType = 'basic';
    let hp = 60 + waveNum * 22;
    let shield = 0;
    let speed = 75;
    let radius = 12;
    let reward = 15;
    let color = '#00f3ff';

    if (waveNum >= 8 && r < 0.18) {
      type = 'stealth';
      hp = 40 + waveNum * 10;
      shield = 0;
      speed = 95;
      radius = 11;
      reward = 35;
      color = '#2a2a3a';
    } else if (waveNum >= 6 && r < 0.15) {
      type = 'aerial';
      hp = 45 + waveNum * 12;
      shield = 0;
      speed = 140;
      radius = 10;
      reward = 30;
      color = '#ffd700';
    } else if (r < 0.25) {
      type = 'swarmer';
      hp = 30 + waveNum * 10;
      shield = 0;
      speed = 125;
      radius = 8;
      reward = 10;
      color = '#ffff00';
    } else if (r >= 0.25 && r < 0.5 && waveNum >= 2) {
      type = 'regenerator';
      hp = 90 + waveNum * 25;
      shield = 0;
      speed = 60;
      radius = 14;
      reward = 25;
      color = '#00ff88';
    } else if (r >= 0.5 && r < 0.75 && waveNum >= 3) {
      type = 'sentinel';
      hp = 120 + waveNum * 35;
      shield = 90 + waveNum * 20;
      speed = 45;
      radius = 15;
      reward = 30;
      color = '#b000ff';
    } else if (waveNum >= 4 && r >= 0.75) {
      type = 'phantom';
      hp = 50 + waveNum * 15;
      shield = 0;
      speed = 110;
      radius = 10;
      reward = 25;
      color = '#ff007f';
    }

    game.spawnQueue.push({
      type, hp: Math.round(hp * hpMul), maxHp: Math.round(hp * hpMul),
      shield: Math.round(shield * hpMul), maxShield: Math.round(shield * hpMul),
      speed: speed * spdMul, radius, reward, color, laneIndex: lane
    });
  }
}

function spawnFloatingText(x: number, y: number, text: string, color: string) {
  game.effects.push({
    type: 'text',
    x,
    y,
    radius: 0,
    maxRadius: 0,
    life: 0.8,
    maxLife: 0.8,
    color,
    text
  });
}

// UI Event Listeners & Menu Controls
startGameBtn.addEventListener('click', () => {
  soundManager.playClick();
  mainMenuOverlay.classList.add('hidden');
  levelSelectOverlay.classList.remove('hidden');
  renderLevelButtons();
});

levelSelectBackBtn.addEventListener('click', () => {
  soundManager.playClick();
  levelSelectOverlay.classList.add('hidden');
  mainMenuOverlay.classList.remove('hidden');
});

function renderLevelButtons() {
  levelButtons.forEach(btn => {
    const stage = parseInt(btn.dataset.stage || '1', 10);
    const unlocked = stage <= unlockedStages;
    btn.classList.toggle('locked', !unlocked);
    btn.disabled = !unlocked;
    btn.textContent = `${t('stage')} ${stage}${unlocked ? '' : t('locked')}`;
  });
}

levelButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    const stage = parseInt(btn.dataset.stage || '1', 10);
    if (stage > unlockedStages) return;
    soundManager.playClick();
    startStage(stage);
  });
});

mainSettingsBtn.addEventListener('click', () => {
  soundManager.playClick();
  settingsModal.classList.remove('hidden');
});

// Enemy Index (Bestiary)
const enemyIndexOverlay = document.getElementById('enemy-index-overlay')!;
const enemyIndexBtn = document.getElementById('enemy-index-btn');
const enemyIndexBackBtn = document.getElementById('enemy-index-back-btn');
const enemyIndexList = document.getElementById('enemy-index-list')!;

const enemyBestiary: { type: string; shape: string; shapeColor: string; nameKey: string; descKey: string }[] = [
  { type: 'basic', shape: 'square', shapeColor: '#00f3ff', nameKey: 'enemyNameBasic', descKey: 'enemyDescBasic' },
  { type: 'sentinel', shape: 'hex', shapeColor: '#b000ff', nameKey: 'enemyNameSentinel', descKey: 'enemyDescSentinel' },
  { type: 'phantom', shape: 'diamond', shapeColor: '#ff007f', nameKey: 'enemyNamePhantom', descKey: 'enemyDescPhantom' },
  { type: 'swarmer', shape: 'arrow', shapeColor: '#ffff00', nameKey: 'enemyNameSwarmer', descKey: 'enemyDescSwarmer' },
  { type: 'regenerator', shape: 'cross', shapeColor: '#00ff88', nameKey: 'enemyNameRegenerator', descKey: 'enemyDescRegenerator' },
  { type: 'aerial', shape: 'wings', shapeColor: '#ffd700', nameKey: 'enemyNameAerial', descKey: 'enemyDescAerial' },
  { type: 'stealth', shape: 'shadow', shapeColor: '#2a2a3a', nameKey: 'enemyNameStealth', descKey: 'enemyDescStealth' },
  { type: 'boss', shape: 'octo', shapeColor: '#ff0055', nameKey: 'enemyNameBoss', descKey: 'enemyDescBoss' }
];

function renderEnemyIndex() {
  enemyIndexList.innerHTML = '';
  for (const e of enemyBestiary) {
    const item = document.createElement('div');
    item.className = 'enemy-index-item';

    const header = document.createElement('div');
    header.style.display = 'flex';
    header.style.alignItems = 'center';
    header.style.gap = '10px';

    // Draw the actual enemy shape on a small canvas
    const shapeCanvas = document.createElement('canvas');
    shapeCanvas.width = 36;
    shapeCanvas.height = 36;
    const sctx = shapeCanvas.getContext('2d')!;
    sctx.translate(18, 18);
    sctx.fillStyle = e.shapeColor;
    sctx.strokeStyle = '#ffffff';
    sctx.lineWidth = 1.5;
    sctx.shadowBlur = 8;
    sctx.shadowColor = e.shapeColor;
    const r = 12;
    sctx.beginPath();
    if (e.type === 'basic') {
      sctx.rect(-r, -r, r * 2, r * 2);
    } else if (e.type === 'sentinel') {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        if (i === 0) sctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else sctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      sctx.closePath();
    } else if (e.type === 'phantom') {
      sctx.moveTo(0, -r * 1.4); sctx.lineTo(r, 0); sctx.lineTo(0, r * 1.4); sctx.lineTo(-r, 0);
      sctx.closePath();
    } else if (e.type === 'swarmer') {
      sctx.moveTo(0, -r * 1.6); sctx.lineTo(r * 0.9, r); sctx.lineTo(0, r * 0.6); sctx.lineTo(-r * 0.9, r);
      sctx.closePath();
    } else if (e.type === 'regenerator') {
      const sr = r * 0.5;
      sctx.moveTo(-sr, -r); sctx.lineTo(sr, -r); sctx.lineTo(sr, -sr); sctx.lineTo(r, -sr);
      sctx.lineTo(r, sr); sctx.lineTo(sr, sr); sctx.lineTo(sr, r); sctx.lineTo(-sr, r);
      sctx.lineTo(-sr, sr); sctx.lineTo(-r, sr); sctx.lineTo(-r, -sr); sctx.lineTo(-sr, -sr);
      sctx.closePath();
    } else if (e.type === 'aerial') {
      sctx.moveTo(-r, -r * 0.6); sctx.lineTo(-r * 0.3, 0); sctx.lineTo(-r, r * 0.6);
      sctx.lineTo(r * 0.2, r * 0.4); sctx.lineTo(r, 0); sctx.lineTo(r * 0.2, -r * 0.4);
      sctx.closePath();
    } else if (e.type === 'stealth') {
      sctx.moveTo(-r * 1.3, 0); sctx.lineTo(0, -r * 0.7); sctx.lineTo(r * 1.3, 0); sctx.lineTo(0, r * 0.7);
      sctx.closePath();
    } else {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        if (i === 0) sctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else sctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      sctx.closePath();
    }
    sctx.fill();
    sctx.stroke();
    // Shield ring for shielded types
    if (e.type === 'sentinel' || e.type === 'boss') {
      sctx.strokeStyle = '#00f3ff';
      sctx.lineWidth = 2;
      sctx.beginPath();
      sctx.arc(0, 0, r + 4, 0, Math.PI * 2);
      sctx.stroke();
    }

    header.appendChild(shapeCanvas);
    const title = document.createElement('h4');
    title.textContent = t(e.nameKey);
    title.style.marginBottom = '0';
    header.appendChild(title);

    const desc = document.createElement('p');
    desc.textContent = t(e.descKey);
    item.appendChild(header);
    item.appendChild(desc);
    enemyIndexList.appendChild(item);
  }
}

if (enemyIndexBtn) {
  enemyIndexBtn.addEventListener('click', () => {
    soundManager.playClick();
    renderEnemyIndex();
    enemyIndexOverlay.classList.remove('hidden');
  });
}
if (enemyIndexBackBtn) {
  enemyIndexBackBtn.addEventListener('click', () => {
    soundManager.playClick();
    enemyIndexOverlay.classList.add('hidden');
  });
}

pauseBtn.addEventListener('click', () => {
  soundManager.playClick();
  settingsModal.classList.remove('hidden');
});

closeSettingsBtn.addEventListener('click', () => {
  soundManager.playClick();
  settingsModal.classList.add('hidden');
});

// Language toggle
const languageSelect = document.getElementById('language-select') as HTMLSelectElement | null;
if (languageSelect) {
  languageSelect.value = currentLang;
  languageSelect.addEventListener('change', () => {
    currentLang = (languageSelect.value === 'id' ? 'id' : 'en');
    applyLanguage();
  });
}

// Back to Menu from Settings
const backToMenuBtn = document.getElementById('back-to-menu-btn');
if (backToMenuBtn) {
  backToMenuBtn.addEventListener('click', () => {
    soundManager.playClick();
    returnToMainMenu();
  });
}

// Back to Menu from Game Over
const gameOverBackBtn = document.getElementById('game-over-back-btn');
if (gameOverBackBtn) {
  gameOverBackBtn.addEventListener('click', () => {
    soundManager.playClick();
    returnToMainMenu();
  });
}

// Back to Menu from Wave Complete
const waveCompleteBackBtn = document.getElementById('wave-complete-back-btn');
if (waveCompleteBackBtn) {
  waveCompleteBackBtn.addEventListener('click', () => {
    soundManager.playClick();
    returnToMainMenu();
  });
}

volumeSlider.addEventListener('input', () => {
  soundManager.volume = parseFloat(volumeSlider.value);
});

ffBtn.addEventListener('click', () => {
  soundManager.playClick();
  game.gameSpeed = game.gameSpeed === 1.0 ? 2.0 : 1.0;
  ffBtn.textContent = `⚡ x${game.gameSpeed}`;
});

startWaveBtn.addEventListener('click', () => {
  if (!game.waveInProgress && game.gameActive) {
    soundManager.playWaveStart();
    prepareWave(game.wave);
    game.waveInProgress = true;
    startWaveBtn.classList.add('hidden');
  }
});

// Player Spells: Orbital Strike & EMP
const orbitalStrikeBtn = document.getElementById('orbital-strike-btn')!;
const empBtn = document.getElementById('emp-btn')!;
const orbitalCooldownEl = document.getElementById('orbital-cooldown')!;
const empCooldownEl = document.getElementById('emp-cooldown')!;

const ORBITAL_COOLDOWN = 25; // seconds
const EMP_COOLDOWN = 20; // seconds
const ORBITAL_RADIUS = 110;
const ORBITAL_DAMAGE = 300;
const EMP_STUN_DURATION = 3; // seconds

function updateSpellUI() {
  if (!game) return;
  if (game.orbitalCooldown > 0) {
    orbitalStrikeBtn.classList.add('on-cooldown');
    orbitalCooldownEl.textContent = Math.ceil(game.orbitalCooldown).toString();
  } else {
    orbitalStrikeBtn.classList.remove('on-cooldown');
    orbitalCooldownEl.textContent = '';
  }
  if (game.empCooldown > 0) {
    empBtn.classList.add('on-cooldown');
    empCooldownEl.textContent = Math.ceil(game.empCooldown).toString();
  } else {
    empBtn.classList.remove('on-cooldown');
    empCooldownEl.textContent = '';
  }
}

orbitalStrikeBtn.addEventListener('click', () => {
  soundManager.playClick();
  if (game.orbitalCooldown <= 0 && game.gameActive) {
    // Enter target-selection mode; next canvas click casts the strike
    game.spellActive = 'orbital';
    // Cancel any tower placement selection
    game.selectedTowerType = null;
    towerCards.forEach(c => c.classList.remove('selected'));
  }
});

empBtn.addEventListener('click', () => {
  soundManager.playClick();
  if (game.empCooldown <= 0 && game.gameActive) {
    castEMP();
  }
});

function castEMP() {
  game.empCooldown = EMP_COOLDOWN;
  soundManager.playHit();
  // Global stun: slow all enemies to near-zero speed for 3s
  for (const enemy of game.enemies) {
    enemy.applySlow(0.05, EMP_STUN_DURATION);
  }
  // Visual feedback: large cyan shockwave + blue full-screen flash + screen shake
  game.effects.push({
    type: 'ring',
    x: canvas.width / 2,
    y: canvas.height / 2,
    radius: 0,
    maxRadius: 700,
    life: 0.6,
    maxLife: 0.6,
    color: '#00f3ff'
  });
  game.empFlashTimer = 0.35; // semi-transparent blue flash overlay
  game.screenShake = 0.3;    // 0.3s of canvas shake
  spawnFloatingText(canvas.width / 2, canvas.height / 2 - 60, 'EMP!', '#00f3ff');
  updateSpellUI();
}

function castOrbitalStrike(x: number, y: number) {
  game.orbitalCooldown = ORBITAL_COOLDOWN;
  soundManager.playHit();
  // Massive AoE damage in a radius at the click location
  for (const enemy of game.enemies) {
    const d = Math.hypot(enemy.x - x, enemy.y - y);
    if (d <= ORBITAL_RADIUS) {
      const dead = enemy.takeDamage(ORBITAL_DAMAGE, true, performance.now());
      spawnFloatingText(enemy.x, enemy.y - 14, `-${ORBITAL_DAMAGE}`, '#ff9f00');
      if (dead) {
        game.score += enemy.reward * 2;
        game.gold += enemy.reward;
        updateHUD();
      }
    }
  }
  // Visual: explosion ring + particle burst
  game.effects.push({
    type: 'ring',
    x,
    y,
    radius: 0,
    maxRadius: ORBITAL_RADIUS,
    life: 0.8,
    maxLife: 0.8,
    color: '#ff9f00'
  });
  for (let i = 0; i < 30; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 80 + Math.random() * 180;
    game.particles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      color: i % 2 ? '#ff9f00' : '#ff007f',
      life: 0.6,
      maxLife: 0.6,
      size: 3 + Math.random() * 3
    });
  }
  updateSpellUI();
}

nextWaveBtn.addEventListener('click', () => {
  soundManager.playClick();
  game.wave++;
  waveCompleteOverlay.classList.add('hidden');
  startWaveBtn.classList.remove('hidden');
  updateHUD();
});

restartBtn.addEventListener('click', () => {
  soundManager.playClick();
  startStage(game.stage);
});

// Stage Cleared flow
nextStageBtn.addEventListener('click', () => {
  soundManager.playClick();
  const next = game.stage + 1;
  if (next <= 3) {
    unlockedStages = Math.max(unlockedStages, next);
    saveProgress();
    startStage(next);
  } else {
    returnToMainMenu();
  }
});

stageClearedMenuBtn.addEventListener('click', () => {
  soundManager.playClick();
  returnToMainMenu();
});

// Tower selection from hotbar shop
towerCards.forEach(card => {
  card.addEventListener('click', () => {
    soundManager.playClick();
    towerCards.forEach(c => c.classList.remove('selected'));
    card.classList.add('selected');
    game.selectedTowerType = card.getAttribute('data-type') as TowerType;
    game.selectedPlacedTower = null;
    towerModal.classList.add('hidden');
    // Reset any in-progress aim state when picking a fresh tower
    cancelPlacement();
  });
});

// Normalize client coords for touch vs mouse, then map them to internal canvas
// coords. Touch events expose coords on touches/changedTouches; mouse uses
// clientX/Y directly. Stripping clientLeft/clientTop removes any border offset.
function getCanvasPos(e: MouseEvent | TouchEvent | PointerEvent): Point {
  const touch = (e as TouchEvent).touches;
  const changed = (e as TouchEvent).changedTouches;
  const clientX = touch && touch.length > 0
    ? touch[0].clientX
    : changed && changed.length > 0 ? changed[0].clientX : (e as { clientX: number }).clientX;
  const clientY = touch && touch.length > 0
    ? touch[0].clientY
    : changed && changed.length > 0 ? changed[0].clientY : (e as { clientY: number }).clientY;

  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (clientX - rect.left - canvas.clientLeft) * scaleX,
    y: (clientY - rect.top - canvas.clientTop) * scaleY
  };
}

// Canvas pointer event handling for seamless mouse & touch support
canvas.addEventListener('pointermove', (e) => {
  const p = getCanvasPos(e);
  game.mouseX = p.x;
  game.mouseY = p.y;
  // Track placement validity for the footprint indicator
  if (game.selectedTowerType) {
    const chkX = isAiming ? aimX : game.mouseX;
    const chkY = isAiming ? aimY : game.mouseY;
    placementValid = !isNearPath(chkX, chkY)
      && !game.towers.some(t => Math.hypot(t.x - chkX, t.y - chkY) < 38);
  }
});

// Right-click (button 2) cancels orbital targeting mode
canvas.addEventListener('contextmenu', (e) => {
  if (game && game.spellActive === 'orbital') {
    e.preventDefault();
    game.spellActive = null;
    soundManager.playClick();
  }
});

// Escape cancels targeting mode
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && game && game.spellActive === 'orbital') {
    game.spellActive = null;
    soundManager.playClick();
  }
});

canvas.addEventListener('pointerdown', (e) => {
  if (!game || !game.gameActive) return;
  const p = getCanvasPos(e);
  const x = p.x;
  const y = p.y;

  // Left-click fires the orbital strike; right-click (button 2) cancels
  if (game.spellActive === 'orbital') {
    if (e.button === 2) {
      game.spellActive = null;
      soundManager.playClick();
      return;
    }
    game.spellActive = null;
    castOrbitalStrike(x, y);
    return;
  }

  const clickedTower = game.towers.find(t => Math.hypot(t.x - x, t.y - y) < 22);
  if (clickedTower) {
    soundManager.playClick();
    game.selectedPlacedTower = clickedTower;
    game.selectedTowerType = null;
    towerCards.forEach(c => c.classList.remove('selected'));
    updateTowerModalPosition(clickedTower);
    return;
  }

  if (game.selectedTowerType) {
    // --- Aim & Confirm placement ---
    // First tap moves the preview to the cell (aiming). The tower is NOT built
    // until the player taps the green BUILD button (or double-taps the cell).
    const valid = !isNearPath(x, y) && !game.towers.some(t => Math.hypot(t.x - x, t.y - y) < 38);

    // If already aiming at (or very near) this cell, a second tap confirms.
    if (isAiming && Math.hypot(x - aimX, y - aimY) < 40) {
      confirmPlacement();
      return;
    }

    aimX = x;
    aimY = y;
    placementValid = valid;
    isAiming = true;
    game.selectedPlacedTower = null;
    towerModal.classList.add('hidden');
    positionPlaceBar();
    document.getElementById('place-confirm-bar')!.classList.remove('hidden');
    if (!valid) {
      spawnFloatingText(x, y - 10, isNearPath(x, y) ? t('blockedByPath') : t('tooClose'), '#ff4444');
    }
    return;
  } else {
    // Cancel any active aim if we tap elsewhere
    if (isAiming) cancelPlacement();
    game.selectedPlacedTower = null;
    towerModal.classList.add('hidden');
  }
});

// Center the BUILD / ✕ confirm bar over the aimed cell, in viewport coords.
function positionPlaceBar() {
  const bar = document.getElementById('place-confirm-bar');
  if (!bar) return;
  const r = canvas.getBoundingClientRect();
  // aimX/aimY are logical coords → viewport px on the canvas box.
  const sx = r.width / GAME_WIDTH;
  const sy = r.height / GAME_HEIGHT;
  const px = r.left + aimX * sx;
  const py = r.top + aimY * sy;
  bar.style.left = `${px}px`;
  bar.style.top = `${py}px`;
}

function confirmPlacement() {
  if (!game || !game.selectedTowerType) return;
  const x = aimX;
  const y = aimY;
  if (isNearPath(x, y) || game.towers.some(t => Math.hypot(t.x - x, t.y - y) < 38)) {
    placementValid = false;
    spawnFloatingText(x, y - 10, isNearPath(x, y) ? t('blockedByPath') : t('tooClose'), '#ff4444');
    return;
  }
  const tempTower = new Tower(x, y, game.selectedTowerType);
  const price = tempTower.getPrice(game.towers);
  if (game.gold >= price) {
    soundManager.playClick();
    game.gold -= price;
    game.towers.push(tempTower);
    updateHUD();
    cancelPlacement();
  } else {
    soundManager.playHit();
    spawnFloatingText(x, y - 15, t('insufficientGold'), '#ff4444');
    goldEl.classList.add('flash-red');
    setTimeout(() => goldEl.classList.remove('flash-red'), 400);
  }
}

function cancelPlacement() {
  isAiming = false;
  aimX = 0;
  aimY = 0;
  document.getElementById('place-confirm-bar')!.classList.add('hidden');
}

// BUILD / PASANG confirm button
const placeBuildBtn = document.getElementById('place-build-btn');
if (placeBuildBtn) {
  placeBuildBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (isAiming) confirmPlacement();
  });
}

// Cancel (✕) button
const placeCancelBtn = document.getElementById('place-cancel-btn');
if (placeCancelBtn) {
  placeCancelBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    cancelPlacement();
    // Deselect the tower card too
    if (game) {
      game.selectedTowerType = null;
      towerCards.forEach(c => c.classList.remove('selected'));
    }
  });
}

// Handle close button for tower modal
const modalCloseBtn = document.getElementById('modal-close-btn');
if (modalCloseBtn) {
  modalCloseBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    game.selectedPlacedTower = null;
    towerModal.classList.add('hidden');
  });
}

// Info button toggles the text-heavy Side Panel (passive / buffs / next upgrade)
const modalInfoBtn = document.getElementById('modal-info-btn');
const towerSidePanel = document.getElementById('tower-side-panel');
if (modalInfoBtn && towerSidePanel) {
  modalInfoBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    towerSidePanel.classList.toggle('hidden');
    // Re-position since the modal width changed
    if (game?.selectedPlacedTower) updateTowerModalPosition(game.selectedPlacedTower);
  });
}

const towerNameMap: Record<TowerType, string> = {
  emitter: 'towerNameEmitter',
  suppressor: 'towerNameSuppressor',
  sniper: 'towerNameSniper',
  support: 'towerNameSupport',
  miner: 'towerNameMiner',
  flak: 'towerNameFlak'
};

const towerPassiveKeys: Record<TowerType, string> = {
  emitter: 'passiveEmitter',
  suppressor: 'passiveSuppressor',
  sniper: 'passiveSniper',
  support: 'passiveSupport',
  miner: 'passiveMiner',
  flak: 'passiveFlak'
};

const towerPassiveNextKeys: Record<TowerType, string> = {
  emitter: 'passiveNextEmitter',
  suppressor: 'passiveNextSuppressor',
  sniper: 'passiveNextSniper',
  support: 'passiveNextSupport',
  miner: 'passiveNextMiner',
  flak: 'passiveNextFlak'
};

function updateTowerModalPosition(tower: Tower) {
  towerModal.classList.remove('hidden');
  const cur = tower.getStatsAt(tower.level);
  modalTitle.textContent = t(towerNameMap[tower.type]);
  document.getElementById('modal-level-badge')!.textContent = `${t('level')} ${tower.level}`;
  document.getElementById('modal-stat-kills')!.textContent = tower.kills.toString();

  // Display earning rate for Data Miner (explicit rate on the card)
  const minerYieldRow = document.getElementById('modal-miner-yield');
  if (tower.type === 'miner' && minerYieldRow) {
    const goldYield = tower.level === 1 ? 12 : tower.level === 2 ? 22 : 35;
    minerYieldRow.classList.remove('hidden');
    document.getElementById('modal-miner-yield-val')!.textContent = `${t('generates')} ${goldYield} ${t('gold')} / 3s`;
  } else if (minerYieldRow && minerYieldRow.classList.contains('hidden') === false && tower.type !== 'miner') {
    minerYieldRow.classList.add('hidden');
  }

  // Passive descriptions (localized)
  document.getElementById('modal-passive-desc')!.textContent = t(towerPassiveKeys[tower.type]);
  const nextPassiveEl = document.getElementById('modal-next-passive')!;
  if (tower.level >= 3) {
    nextPassiveEl.textContent = t('maxLevel');
  } else {
    nextPassiveEl.textContent = t(towerPassiveNextKeys[tower.type]);
  }

  // Upgrade: permanently show the stat delta inline in the main stat lines when available
  const maxed = tower.level >= 3;
  const next = maxed ? cur : tower.getStatsAt(tower.level + 1);
  const isSupport = tower.type === 'support';
  const isMiner = tower.type === 'miner';
  const noDmg = isSupport || isMiner;
  const fmt = (n: number) => n.toFixed(1);
  const shownDmg = noDmg
    ? '—'
    : (cur.damage !== next.damage && !maxed) ? `${fmt(cur.damage)} ➔ ${fmt(next.damage)}` : fmt(cur.damage);
  const shownSpd = noDmg
    ? '—'
    : (cur.fireRate !== next.fireRate && !maxed) ? `${cur.fireRate.toFixed(1)} ➔ ${next.fireRate.toFixed(1)}` : `${cur.fireRate.toFixed(1)}/s`;
  const shownRng = isMiner
    ? '—'
    : (cur.range !== next.range && !maxed) ? `${Math.round(cur.range)} ➔ ${Math.round(next.range)}` : Math.round(cur.range).toString();

  document.getElementById('modal-stat-dmg')!.textContent = shownDmg;
  document.getElementById('modal-stat-spd')!.textContent = shownSpd;
  document.getElementById('modal-stat-rng')!.textContent = shownRng;

  // Upgrade cost & sell value — fully owned here to avoid string-interpolation glitches
  const upgradeCost = Math.round(tower.cost * 0.85 * tower.level);
  modalUpgradeCost.textContent = upgradeCost.toString();
  modalSellVal.textContent = Math.round(tower.cost * 0.5).toString();
  const atMax = tower.level >= 3;
  modalUpgradeBtn.disabled = goldInsufficient(upgradeCost) || atMax;
  modalUpgradeBtn.classList.toggle('at-max', atMax);
  modalUpgradeBtn.innerHTML = atMax ? t('maxLevel') : `${t('upgrade')} (<span>${upgradeCost}</span>G)`;
  modalSellBtn.textContent = `${t('sell')} (${Math.round(tower.cost * 0.5)}G)`;

  // Buff indicator (explicit)
  if (tower.buffSources > 0) {
    const buffPct = Math.round((tower.fireRateMultiplier - 1) * 100);
    buffIndicatorText.textContent = `${t('currentBuffs')}: +${buffPct}% ATK SPD`;
    buffIndicator.classList.remove('hidden');
  } else {
    buffIndicator.classList.add('hidden');
  }

  // Populate the Info tooltip (exact passives + current buffs)
  const tooltipPassive = document.getElementById('tooltip-passive-desc')!;
  const tooltipBuff = document.getElementById('tooltip-buff-desc')!;
  const tooltipNext = document.getElementById('tooltip-next-desc')!;
  tooltipPassive.textContent = t(towerPassiveKeys[tower.type]);
  if (tower.buffSources > 0) {
    const firePct = Math.round((tower.fireRateMultiplier - 1) * 100);
    const rangePct = Math.round((tower.rangeMultiplier - 1) * 100);
    tooltipBuff.textContent = `${tower.buffSources}${t('buffAura')}+${firePct}${t('buffAtkSpd')}, +${rangePct}${t('buffRange')}`;
  } else {
    tooltipBuff.textContent = t('noBuffs');
  }
  tooltipNext.textContent = tower.level >= 3 ? t('maxLevel') : t(towerPassiveNextKeys[tower.type]);

  // On short landscape mobile the card is CSS-pinned to the left pillarbox;
  // let the stylesheet own its position (clear any inline placement).
  const shortLandscape = window.matchMedia('(orientation: landscape) and (max-height: 500px)').matches;
  if (shortLandscape) {
    towerModal.style.left = '';
    towerModal.style.top = '';
    return;
  }

  // Position near canvas coordinates (account for the side panel when open)
  const container = document.getElementById('canvas-container')!;
  const rect = container.getBoundingClientRect();
  const w = towerModal.offsetWidth || 240;
  towerModal.style.left = `${Math.min(rect.width - w - 10, Math.max(10, tower.x - w / 2))}px`;
  towerModal.style.top = `${Math.min(rect.height - 260, Math.max(10, tower.y - 200))}px`;
}

function goldInsufficient(cost: number): boolean {
  return game.gold < cost;
}

modalUpgradeBtn.addEventListener('click', () => {
  if (!game.selectedPlacedTower) return;
  const tower = game.selectedPlacedTower;
  const upgradeCost = Math.round(tower.cost * 0.85 * tower.level);
  if (game.gold >= upgradeCost && tower.level < 3) {
    soundManager.playClick();
    game.gold -= upgradeCost;
    tower.upgrade();
    updateHUD();
    updateTowerModalPosition(tower);
  } else if (game.gold < upgradeCost && tower.level < 3) {
    soundManager.playHit();
    spawnFloatingText(tower.x, tower.y - 25, t('insufficientGold'), '#ff4444');
    goldEl.classList.add('flash-red');
    setTimeout(() => goldEl.classList.remove('flash-red'), 400);
  }
});

modalSellBtn.addEventListener('click', () => {
  if (!game.selectedPlacedTower) return;
  soundManager.playClick();
  game.gold += Math.round(game.selectedPlacedTower.cost * 0.5);
  game.towers = game.towers.filter(t => t !== game.selectedPlacedTower);
  game.selectedPlacedTower = null;
  towerModal.classList.add('hidden');
  updateHUD();
});

function isNearPath(x: number, y: number): boolean {
  const pathsToCheck = game.lanes.length > 0 ? game.lanes : [game.waypoints];
  for (const path of pathsToCheck) {
    for (let i = 0; i < path.length - 1; i++) {
      const p1 = path[i];
      const p2 = path[i + 1];
      const dist = distToSegment({ x, y }, p1, p2);
      if (dist < 26) return true;
    }
  }
  return false;
}

function distToSegment(p: Point, p1: Point, p2: Point) {
  const l2 = Math.hypot(p2.x - p1.x, p2.y - p1.y) ** 2;
  if (l2 === 0) return Math.hypot(p.x - p1.x, p.y - p1.y);
  let t = ((p.x - p1.x) * (p2.x - p1.x) + (p.y - p1.y) * (p2.y - p1.y)) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (p1.x + t * (p2.x - p1.x)), p.y - (p1.y + t * (p2.y - p1.y)));
}

// Game Loop
let lastTime = performance.now();

function gameLoop(now: number) {
  try {
    const rawDt = (now - lastTime) / 1000;
    const dt = Math.min(rawDt, 0.1) * (game?.gameSpeed ?? 1);
    lastTime = now;

    if (game && game.gameActive
      && mainMenuOverlay.classList.contains('hidden')
      && settingsModal.classList.contains('hidden')
      && levelSelectOverlay.classList.contains('hidden')
      && stageClearedOverlay.classList.contains('hidden')
      && gameOverOverlay.classList.contains('hidden')
      && waveCompleteOverlay.classList.contains('hidden')) {
      update(dt, now);
      render(now);
    }
  } catch (err) {
    // NEVER halt the render loop — log and keep going so the map always renders.
    // If the canvas crashed, reset a minimal visible state and continue.
    try { console.error('Frame error:', err); } catch { /* noop */ }
    if (game) {
      try {
        // Rebuild a safe fallback lane set so path rendering never throws.
        if (!Array.isArray(game.lanes) || game.lanes.length === 0) {
          game.lanes = [game.waypoints.map(p => ({ ...p }))];
        }
      } catch { /* noop */ }
    }
  }

  requestAnimationFrame(gameLoop);
}

function update(dt: number, now: number) {
  // Spell cooldowns only tick during an active wave
  if (game.waveInProgress) {
    if (game.orbitalCooldown > 0) {
      game.orbitalCooldown -= dt;
    }
    if (game.empCooldown > 0) {
      game.empCooldown -= dt;
    }
  }
  updateSpellUI();

  // EMP flash + screen shake decay (run during waves AND between waves so it resolves)
  if (game.empFlashTimer > 0) game.empFlashTimer -= dt;
  if (game.screenShake > 0) game.screenShake -= dt;

  // Spawner
  if (game.waveInProgress && game.spawnQueue.length > 0) {
    game.spawnTimer += dt;
    if (game.spawnTimer >= game.spawnInterval) {
      game.spawnTimer = 0;
      const config = game.spawnQueue.shift()!;
      // Multi-lane: spawn at the lane's starting waypoint and assign lane route
      const laneRoute = game.lanes[config.laneIndex]?.map(p => ({ ...p })) ?? game.waypoints.map(p => ({ ...p }));
      const enemy = new Enemy(config, laneRoute[0]);
      enemy.route = laneRoute;
      game.enemies.push(enemy);
    }
  }

  // Support Node Auras: reset all buffs first, then apply non-stacking Math.max buffs
  for (const t of game.towers) {
    t.resetSupportBuff();
    t.buffSources = 0;
  }
  for (const tower of game.towers) {
    if (tower.type === 'support') {
      for (const other of game.towers) {
        if (other !== tower && other.type !== 'support' && other.type !== 'miner') {
          const d = Math.hypot(other.x - tower.x, other.y - tower.y);
          if (d <= tower.range) {
            other.applySupportBuff(tower.level);
            other.buffSources++;
          }
        }
      }
    }
  }

  // Update Enemies safely
  const updatedEnemies = [];
  for (const enemy of game.enemies) {
    const reachedEnd = enemy.update(game.waypoints, dt, now);
    if (reachedEnd) {
      // Boss leaking to the base costs 10 lives; other enemies cost 1
      const leakCost = enemy.type === 'boss' ? 10 : 1;
      game.lives -= leakCost;
      soundManager.playHit();
      if (leakCost > 1) {
        spawnFloatingText(enemy.x, enemy.y - 20, `-${leakCost} ${t('livesLost')}`, '#ff4444');
      }
      if (game.lives <= 0) {
        game.gameActive = false;
        gameOverOverlay.classList.remove('hidden');
      }
    } else if (enemy.hp <= 0) {
      game.gold += enemy.reward;
      game.score += enemy.reward * 2;
    } else {
      updatedEnemies.push(enemy);
    }
  }
  game.enemies = updatedEnemies;
  if (game.lives > 0) updateHUD();

  // Check wave completion
  if (game.waveInProgress && game.spawnQueue.length === 0 && game.enemies.length === 0) {
    game.waveInProgress = false;
    if (game.wave >= game.stageConfig.totalWaves) {
      // Stage cleared!
      unlockedStages = Math.max(unlockedStages, Math.min(3, game.stage + 1));
      saveProgress();
      document.getElementById('stage-cleared-text')!.textContent = t('stageClearedMsg').replace('{n}', String(game.stage));
      nextStageBtn.textContent = game.stage >= 3 ? t('returnToMenu') : t('nextStage');
      game.gameActive = false;
      stageClearedOverlay.classList.remove('hidden');
    } else if (autoWaveToggle.checked) {
      // Auto-wave: skip the modal, start next wave after 3s
      game.autoWaveTimer = 3.0;
    } else {
      waveCompleteOverlay.classList.remove('hidden');
    }
  }

  // Auto-wave countdown
  if (game.autoWaveTimer > 0) {
    game.autoWaveTimer -= dt;
    if (game.autoWaveTimer <= 0) {
      if (!game.waveInProgress && game.gameActive) {
        game.wave++;
        waveCompleteOverlay.classList.add('hidden');
        soundManager.playWaveStart();
        prepareWave(game.wave);
        game.waveInProgress = true;
        startWaveBtn.classList.add('hidden');
        updateHUD();
      }
    }
  }

  // Update Towers
  for (const tower of game.towers) {
    const yieldGold = tower.update(dt, game.enemies, game.projectiles, game.particles, game.waveInProgress, game.effects);
    if (yieldGold > 0) {
      game.gold += yieldGold;
      updateHUD();
    }
  }

  // Update Particles safely
  for (let i = game.particles.length - 1; i >= 0; i--) {
    const p = game.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) {
      game.particles.splice(i, 1);
    }
  }

  // Update Effects safely (rings expand, text rises & fades)
  for (let i = game.effects.length - 1; i >= 0; i--) {
    const ef = game.effects[i];
    ef.life -= dt;
    if (ef.type === 'ring') {
      const t = 1 - ef.life / ef.maxLife;
      ef.radius = ef.maxRadius * Math.min(1, t * 1.2);
    } else if (ef.text) {
      ef.y -= 40 * dt;
    }
    if (ef.life <= 0) {
      game.effects.splice(i, 1);
    }
  }

  // Update Projectiles safely
  for (let i = game.projectiles.length - 1; i >= 0; i--) {
    const p = game.projectiles[i];

    // Lane AOE beam: travels straight, damages all enemies within beamWidth along the line
    if (p.damagesAll && p.direction) {
      p.traveled = (p.traveled ?? 0) + p.speed * dt;
      p.x += p.direction.x * p.speed * dt;
      p.y += p.direction.y * p.speed * dt;

      if (Math.random() < 0.8) {
        game.particles.push({
          x: p.x, y: p.y,
          vx: (Math.random() - 0.5) * 15, vy: (Math.random() - 0.5) * 15,
          color: p.color, life: 0.3, maxLife: 0.3, size: 2.5
        });
      }

      const beamWidth = p.beamWidth ?? 16;
      const beamStart = { x: p.x - p.direction.x * p.speed * dt, y: p.y - p.direction.y * p.speed * dt };
      for (const enemy of game.enemies) {
        if (p.hitEnemies!.has(enemy)) continue;
        // Stealth enemies cannot be hit by emitter beam if the owner is sniper/flak (emitter beam always targets them fine)
        const d = distToSegment({ x: enemy.x, y: enemy.y }, beamStart, { x: p.x, y: p.y });
        if (d <= beamWidth) {
          p.hitEnemies!.add(enemy);
          const dead = enemy.takeDamage(p.damage, false, now);
          spawnFloatingText(enemy.x, enemy.y - 14, `-${Math.round(p.damage)}`, '#ff4444');
          if (p.isBleed) {
            enemy.applyBleed(p.damage * 0.4, 3);
          }
          soundManager.playHit();
          if (dead) {
            game.score += 15;
            p.owner?.registerKill();
            updateHUD();
          }
        }
      }

      if ((p.traveled ?? 0) >= (p.maxTravel ?? 150)) {
        game.projectiles.splice(i, 1);
      }
      continue;
    }

    if (p.homing && p.targetEnemy && p.targetEnemy.hp > 0) {
      p.targetX = p.targetEnemy.x;
      p.targetY = p.targetEnemy.y;
    }

    const dx = p.targetX - p.x;
    const dy = p.targetY - p.y;
    const dist = Math.hypot(dx, dy);
    const move = p.speed * dt;

    if (Math.random() < 0.6) {
      game.particles.push({
        x: p.x, y: p.y,
        vx: (Math.random() - 0.5) * 20, vy: (Math.random() - 0.5) * 20,
        color: p.color, life: 0.3, maxLife: 0.3, size: 2
      });
    }

    if (dist <= move) {
      // Flak AoE: explosive shell detonates on arrival, dealing splash to all enemies in blast radius
      if (p.flakAoE) {
        const blastRadius = p.flakBlastRadius ?? 55;
        const impactX = p.targetEnemy ? p.targetEnemy.x : p.x;
        const impactY = p.targetEnemy ? p.targetEnemy.y : p.y;

        // Shockwave visual
        game.effects.push({
          type: 'ring',
          x: impactX,
          y: impactY,
          radius: 0,
          maxRadius: blastRadius,
          life: 0.5,
          maxLife: 0.5,
          color: '#ff9f00'
        });
        // Particle burst
        for (let n = 0; n < 12; n++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 40 + Math.random() * 80;
          game.particles.push({
            x: impactX, y: impactY,
            vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
            color: '#ff9f00', life: 0.4, maxLife: 0.4, size: 2.5
          });
        }

        for (const enemy of game.enemies) {
          const d = Math.hypot(enemy.x - impactX, enemy.y - impactY);
          if (d > blastRadius) continue;
          // Full damage to aerial, reduced to ground; decays with distance
          const mult = enemy.isAerial ? 1.0 : 0.5;
          const falloff = 1 - (d / blastRadius) * 0.5;
          const dmg = Math.max(1, Math.round(p.damage * mult * falloff));
          const dead = enemy.takeDamage(dmg, false, now);
          spawnFloatingText(enemy.x, enemy.y - 14, `-${dmg}`, '#ff9f00');
          if (dead) {
            game.score += enemy.reward * 2;
            game.gold += enemy.reward;
            p.owner?.registerKill();
          }
        }
        game.projectiles.splice(i, 1);
        continue;
      }

      if (p.targetEnemy && p.targetEnemy.hp > 0) {
        const dead = p.targetEnemy.takeDamage(p.damage, p.pierceShield, now);
        spawnFloatingText(p.targetEnemy.x, p.targetEnemy.y - 14, `-${Math.round(p.damage)}`, p.color);
        soundManager.playHit();
        if (dead) {
          game.score += 15;
          p.owner?.registerKill();
          updateHUD();
        }

        if (p.isBleed) {
          p.targetEnemy.applyBleed(p.damage * 0.4, 3);
        }

        if (p.isStun) {
          p.targetEnemy.applySlow(0.1, 0.4);
          game.effects.push({
            type: 'text', x: p.targetEnemy.x, y: p.targetEnemy.y - 20,
            radius: 0, maxRadius: 0, life: 0.8, maxLife: 0.8,
            color: '#ff007f', text: 'STUN!'
          });
        }
      }
      game.projectiles.splice(i, 1);
    } else {
      p.x += (dx / dist) * move;
      p.y += (dy / dist) * move;
    }
  }
}

function render(now: number) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  // Backing store is exactly GAME_WIDTH×GAME_HEIGHT, so no extra transform.

  // Screen shake: translate the whole scene a few random pixels while active
  ctx.save();
  if (game.screenShake > 0) {
    const intensity = Math.min(6, game.screenShake * 20);
    ctx.translate((Math.random() - 0.5) * 2 * intensity, (Math.random() - 0.5) * 2 * intensity);
  }

  // Background grid — drawn in fixed logical 1024×600 space (unaffected by the
  // devicePixelRatio backing store, since the render transform is identity).
  const gw = GAME_WIDTH;
  const gh = GAME_HEIGHT;
  ctx.strokeStyle = 'rgba(0, 243, 255, 0.03)';
  ctx.lineWidth = 1;
  for (let x = 0; x < gw; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, gh);
    ctx.stroke();
  }
  for (let y = 0; y < gh; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(gw, y);
    ctx.stroke();
  }

  // Render Paths (multi-lane): deduplicate shared segments across lanes, then
  // reconnect them into continuous polylines and stroke each chain as ONE path
  // with round joins. Stroking per-segment subpaths would round-cap every corner
  // and produce the glowing "square/blob" artifacts.
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Robust fallback: never crash on a missing/empty lanes array.
  let pathsToRender: Point[][] = [];
  if (Array.isArray(game.lanes) && game.lanes.length > 0) {
    pathsToRender = game.lanes;
  } else if (Array.isArray(game.waypoints) && game.waypoints.length > 0) {
    pathsToRender = [game.waypoints];
  }

  // 1) Collect unique straight segments across all lanes.
  const seenSegs = new Set<string>();
  const segs: { ax: number; ay: number; bx: number; by: number }[] = [];
  for (const path of pathsToRender) {
    if (!Array.isArray(path) || path.length < 2) continue;
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i];
      const b = path[i + 1];
      if (!a || !b || typeof a.x !== 'number' || typeof a.y !== 'number' || typeof b.x !== 'number' || typeof b.y !== 'number') continue;
      // Normalize segment key regardless of direction
      const key = `${Math.min(a.x, b.x)},${Math.min(a.y, b.y)}|${Math.max(a.x, b.x)},${Math.max(a.y, b.y)}`;
      if (seenSegs.has(key)) continue;
      seenSegs.add(key);
      segs.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y });
    }
  }

  // 2) Reconnect segments into continuous chains by matching endpoints.
  //    Keeps the whole polyline one subpath so round joins stay smooth.
  const ptKey = (x: number, y: number) => `${Math.round(x)},${Math.round(y)}`;
  const chains: { x: number; y: number }[][] = [];
  const used = new Array(segs.length).fill(false);
  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue;
    used[i] = true;
    const chain = [{ x: segs[i].ax, y: segs[i].ay }, { x: segs[i].bx, y: segs[i].by }];
    // Extend forward
    let grown = true;
    while (grown) {
      grown = false;
      const tail = chain[chain.length - 1];
      for (let j = 0; j < segs.length; j++) {
        if (used[j]) continue;
        const s = segs[j];
        if (ptKey(s.ax, s.ay) === ptKey(tail.x, tail.y)) { chain.push({ x: s.bx, y: s.by }); used[j] = true; grown = true; }
        else if (ptKey(s.bx, s.by) === ptKey(tail.x, tail.y)) { chain.push({ x: s.ax, y: s.ay }); used[j] = true; grown = true; }
      }
    }
    // Extend backward
    grown = true;
    while (grown) {
      grown = false;
      const head = chain[0];
      for (let j = 0; j < segs.length; j++) {
        if (used[j]) continue;
        const s = segs[j];
        if (ptKey(s.bx, s.by) === ptKey(head.x, head.y)) { chain.unshift({ x: s.ax, y: s.ay }); used[j] = true; grown = true; }
        else if (ptKey(s.ax, s.ay) === ptKey(head.x, head.y)) { chain.unshift({ x: s.bx, y: s.by }); used[j] = true; grown = true; }
      }
    }
    chains.push(chain);
  }

  const strokeChains = (style: string, width: number) => {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (const chain of chains) {
      if (chain.length === 0) continue;
      ctx.moveTo(chain[0].x, chain[0].y);
      for (let k = 1; k < chain.length; k++) ctx.lineTo(chain[k].x, chain[k].y);
    }
    ctx.stroke();
  };

  // Base path (wide), stroked continuously — smooth corners, no blobs.
  strokeChains('rgba(176, 0, 255, 0.75)', 28);

  // Glow center line
  strokeChains('rgba(0, 243, 255, 0.35)', 3);

  // Draw spawn markers for each lane (skip paths without a valid start point)
  for (const path of pathsToRender) {
    const spawn = path && path[0];
    if (!spawn || typeof spawn.x !== 'number' || typeof spawn.y !== 'number') continue;
    ctx.save();
    ctx.fillStyle = 'rgba(176, 0, 255, 0.9)';
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#b000ff';
    ctx.beginPath();
    ctx.arc(spawn.x, spawn.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = 'bold 10px Orbitron, sans-serif';
    ctx.fillStyle = '#b000ff';
    ctx.textAlign = 'center';
    ctx.fillText('SPAWN', spawn.x, spawn.y + 24);
    ctx.restore();
  }

  // Range indicator & placement footprint for active placement preview
  if (game.selectedTowerType) {
    // While aiming (touch), draw the preview at the aimed cell; otherwise it
    // follows the cursor (desktop hover).
    const px = isAiming ? aimX : game.mouseX;
    const py = isAiming ? aimY : game.mouseY;
    const dummyRange = game.selectedTowerType === 'emitter' ? 150 : game.selectedTowerType === 'suppressor' ? 140 : game.selectedTowerType === 'sniper' ? 260 : game.selectedTowerType === 'flak' ? 220 : 130;

    // Footprint grid box (Green if valid, Red if invalid)
    ctx.save();
    ctx.strokeStyle = placementValid ? 'rgba(0, 255, 136, 0.9)' : 'rgba(255, 60, 60, 0.9)';
    ctx.fillStyle = placementValid ? 'rgba(0, 255, 136, 0.2)' : 'rgba(255, 60, 60, 0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3;
      const cx = px + Math.cos(angle) * 22;
      const cy = py + Math.sin(angle) * 22;
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Range circle
    ctx.strokeStyle = placementValid ? 'rgba(0, 243, 255, 0.35)' : 'rgba(255, 60, 60, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(px, py, dummyRange, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = placementValid ? 'rgba(0, 243, 255, 0.05)' : 'rgba(255, 60, 60, 0.03)';
    ctx.fill();
  }

  // Orbital Strike targeting mode: translucent red blast-radius circle follows the cursor
  if (game.spellActive === 'orbital') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 40, 40, 0.85)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.arc(game.mouseX, game.mouseY, ORBITAL_RADIUS, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255, 40, 40, 0.2)';
    ctx.fill();

    // Crosshair at the center
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(game.mouseX - 10, game.mouseY);
    ctx.lineTo(game.mouseX + 10, game.mouseY);
    ctx.moveTo(game.mouseX, game.mouseY - 10);
    ctx.lineTo(game.mouseX, game.mouseY + 10);
    ctx.stroke();

    ctx.font = 'bold 14px Orbitron, sans-serif';
    ctx.fillStyle = '#ff4444';
    ctx.textAlign = 'center';
    ctx.shadowBlur = 8;
    ctx.shadowColor = '#ff4444';
    ctx.fillText(t('orbitalPrompt') || 'ORBITAL STRIKE — click to fire', game.mouseX, game.mouseY - ORBITAL_RADIUS - 12);
    ctx.restore();
  }

  // Render Effects (shockwave rings, damage numbers, status text)
  for (const ef of game.effects) {
    if (ef.type === 'ring') {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ef.life / ef.maxLife) * 0.6;
      ctx.strokeStyle = ef.color;
      ctx.lineWidth = 3;
      ctx.shadowBlur = 12;
      ctx.shadowColor = ef.color;
      ctx.beginPath();
      ctx.arc(ef.x, ef.y, ef.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (ef.type === 'laser' && ef.x2 !== undefined && ef.y2 !== undefined) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ef.life / ef.maxLife);
      ctx.strokeStyle = ef.color;
      ctx.lineWidth = 2.5;
      ctx.shadowBlur = 12;
      ctx.shadowColor = ef.color;
      ctx.beginPath();
      ctx.moveTo(ef.x, ef.y);
      ctx.lineTo(ef.x2, ef.y2);
      ctx.stroke();
      ctx.restore();
    } else if (ef.text) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ef.life / ef.maxLife);
      ctx.font = 'bold 14px Orbitron, sans-serif';
      ctx.fillStyle = ef.color;
      ctx.shadowBlur = 8;
      ctx.shadowColor = ef.color;
      ctx.textAlign = 'center';
      ctx.fillText(ef.text, ef.x, ef.y);
      ctx.restore();
    }
  }

  // Render Particles
  for (const p of game.particles) {
    ctx.save();
    ctx.globalAlpha = p.life / p.maxLife;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Render Towers
  for (const tower of game.towers) {
    tower.draw(ctx, tower === game.selectedPlacedTower, now);
  }

  // Render Enemies
  for (const enemy of game.enemies) {
    enemy.draw(ctx, now);
  }

  // Render Projectiles
  for (const p of game.projectiles) {
    ctx.save();
    ctx.shadowBlur = 10;
    ctx.shadowColor = p.color;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore(); // undo screen-shake translate

  // EMP full-screen blue flash overlay — draw in device pixels to cover it all
  if (game.empFlashTimer > 0) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const alpha = Math.min(0.5, (game.empFlashTimer / 0.35) * 0.5);
    ctx.fillStyle = `rgba(0, 120, 255, ${alpha})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }
}

// Game logical resolution. The map/grid/waypoints are authored in this space.
const GAME_WIDTH = 1024;
const GAME_HEIGHT = 600;

// Letterbox / fit-to-screen scaling: the canvas backing store is FIXED at
// 1024×600 (matching the design space 1:1), displayed with object-fit:contain
// so the whole map is always 100% visible (pillarboxed on ultrawide mobile).
// Because backing == logical space, the getBoundingClientRect pointer math maps
// taps exactly. No render transform is applied.
const appEl = document.getElementById('app')!;
function fitApp() {
  const landscapeMobile = window.matchMedia('(orientation: landscape) and (max-width: 1280px)').matches;

  if (landscapeMobile) {
    appEl.classList.add('full-width');
    document.body.classList.add('fit-scaled');
    document.body.style.overflow = 'hidden';
  } else {
    appEl.classList.remove('full-width');
    document.body.classList.remove('fit-scaled');
    document.body.style.overflow = '';
  }
  resizeCanvasToFit();
}

function resizeCanvasToFit() {
  const container = document.getElementById('canvas-container');
  const cw = container ? container.clientWidth : GAME_WIDTH;
  const ch = container ? container.clientHeight : GAME_HEIGHT;
  // Fit the 1024×600 design into the container, preserving aspect ratio.
  // The ELEMENT box scales with the container (contain), but the BACKING store
  // stays at the logical resolution. Because the element box always matches the
  // visible map exactly (no object-fit letterbox inside the element), the
  // getBoundingClientRect math maps coordinates 1:1 with zero offset.
  const scale = Math.min(cw / GAME_WIDTH, ch / GAME_HEIGHT);
  const displayW = Math.max(1, Math.round(GAME_WIDTH * scale));
  const displayH = Math.max(1, Math.round(GAME_HEIGHT * scale));
  if (canvas.width !== GAME_WIDTH || canvas.height !== GAME_HEIGHT) {
    canvas.width = GAME_WIDTH;
    canvas.height = GAME_HEIGHT;
  }
  canvas.style.width = `${displayW}px`;
  canvas.style.height = `${displayH}px`;
}
window.addEventListener('resize', fitApp);
window.addEventListener('resize', resizeCanvasToFit);
fitApp();
resizeCanvasToFit();

// Boot
loadProgress();
// Restore saved language preference
try {
  const savedLang = localStorage.getItem('ev_lang');
  if (savedLang === 'id') currentLang = 'id';
} catch { /* noop */ }
applyLanguage();
// Create an initial game state so update/render references are safe, but boot
// into the MAIN MENU — the game loop must not render a stage until the player
// explicitly picks a level.
startStage(1);
game.gameActive = false;
game.waveInProgress = false;
mainMenuOverlay.classList.remove('hidden');
levelSelectOverlay.classList.add('hidden');
requestAnimationFrame(gameLoop);
