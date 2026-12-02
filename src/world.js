// 7 interconnected Metroidvania rooms + 4 Collectible Collar Charms (Амулеты Ошейника)

export const CHARM_DEFS = [
  {
    id: 'long_claw',
    name: 'Серебряный Коготь',
    desc: 'Увеличивает длину и ширину рассечения когтями на +28%.',
    color: '#9ee8ff',
    cost: 1,
  },
  {
    id: 'soul_milk',
    name: 'Лунный Бубенчик',
    desc: 'Каждый удар когтями приносит на +50% больше Души в сосуд.',
    color: '#ffffff',
    cost: 1,
  },
  {
    id: 'purr_charm',
    name: 'Янтарный Клубок',
    desc: 'Мурчание лечит на 35% быстрее и выпускает защитную волну.',
    color: '#ffcf7d',
    cost: 1,
  },
  {
    id: 'sharp_shadow',
    name: 'Острая Тень',
    desc: 'Теневой Рывок длиннее и рассекает врагов и босса лезвием Пустоты.',
    color: '#d88cff',
    cost: 1,
  },
];

export const ROOM_DEFS = {
  // 1. Forgotten Rooftop (Tutorial + First Warm Lantern Bench + Starter Charm)
  rooftop: {
    id: 'rooftop',
    name: 'ЗАБЫТЫЙ КАРНИЗ',
    subtitle: 'Окраины Шепчущего Города',
    biome: 'ruins',
    hasRain: true,
    hasPuddles: true,
    width: 2400,
    height: 920,
    mapPos: { x: 0, y: 1, w: 2, h: 1 },
    platforms: [
      { x: 0, y: 0, w: 60, h: 920 },
      { x: 0, y: 0, w: 2400, h: 55 },
      { x: 2340, y: 0, w: 60, h: 540 },
      { x: 2340, y: 740, w: 60, h: 180 },

      { x: 0, y: 740, w: 780, h: 180 },
      { x: 780, y: 830, w: 380, h: 90 },
      { x: 1160, y: 740, w: 1240, h: 180 },

      { x: 420, y: 610, w: 170, h: 32 },
      { x: 640, y: 520, w: 150, h: 30 },
      { x: 200, y: 400, w: 260, h: 34 },
      { x: 1360, y: 615, w: 210, h: 32 },
      { x: 1660, y: 520, w: 220, h: 32 },
    ],
    spikes: [
      { x: 800, y: 802, w: 340, h: 28, dir: 'up', safeX: 730, safeY: 690 },
    ],
    benches: [
      { id: 'bench_rooftop', x: 310, y: 740, label: 'Тёплая лежанка под фонарём' },
    ],
    lanterns: [
      { x: 255, y: 740, color: '#ffcf7d', height: 110 },
      { x: 1240, y: 740, color: '#9ed8ff', height: 95 },
      { x: 2150, y: 740, color: '#9ed8ff', height: 105 },
    ],
    props: [
      { id: 'charm_soul_milk', type: 'charm', charmId: 'soul_milk', x: 330, y: 400 },
      { id: 'r1_c1', type: 'crystal', x: 240, y: 400, shards: 15 },
      { id: 'r1_c2', type: 'lamp_post', x: 690, y: 520, shards: 6 },
      { id: 'r1_c3', type: 'crystal', x: 1750, y: 520, shards: 12 },
    ],
    loreTablets: [
      {
        x: 560,
        y: 740,
        title: 'Скрижаль Кошачьего Ордена',
        text: 'Рывок доступен сразу (C / Shift / кнопка Рывка) — комбинируй Рывок + Прыжок для стремительного полёта! Удар ВНИЗ (Пого ↓) отталкивает от шипов и врагов.',
      },
    ],
    enemies: [
      { type: 'crawler', x: 1460, y: 708, patrolMin: 1240, patrolMax: 1700 },
      { type: 'crawler', x: 950, y: 798, patrolMin: 820, patrolMax: 1110 },
      { type: 'moth', x: 1920, y: 560 },
    ],
    transitions: [
      {
        x: 2350,
        y: 540,
        w: 50,
        h: 200,
        targetRoom: 'crossroads',
        targetX: 110,
        targetY: 690,
      },
    ],
  },

  // 2. Whispering Crossroads (Central Hub with Gothic Rose Window)
  crossroads: {
    id: 'crossroads',
    name: 'ШЕПЧУЩЕЕ ПЕРЕПУТЬЕ',
    subtitle: 'Сердце Древних Руин',
    biome: 'ruins',
    hasRain: false,
    hasRoseWindow: true,
    width: 2800,
    height: 1320,
    mapPos: { x: 2, y: 1, w: 3, h: 2 },
    platforms: [
      { x: 0, y: 0, w: 60, h: 540 },
      { x: 0, y: 740, w: 60, h: 580 },

      { x: 0, y: 0, w: 1180, h: 55 },
      { x: 1460, y: 0, w: 1340, h: 55 },

      { x: 2740, y: 0, w: 60, h: 540 },
      { x: 2740, y: 740, w: 60, h: 580 },

      { x: 0, y: 1240, w: 640, h: 80 },
      { x: 900, y: 1240, w: 1900, h: 80 },

      { x: 0, y: 740, w: 560, h: 65 },
      { x: 960, y: 740, w: 660, h: 65 },
      { x: 1960, y: 740, w: 840, h: 65 },

      { x: 240, y: 1030, w: 320, h: 36 },
      { x: 650, y: 920, w: 190, h: 32 },
      { x: 1060, y: 1040, w: 380, h: 36 },
      { x: 1620, y: 940, w: 260, h: 34 },
      { x: 2040, y: 1080, w: 420, h: 36 },

      { x: 1120, y: 55, w: 60, h: 470 },
      { x: 1460, y: 55, w: 60, h: 470 },
      { x: 1000, y: 560, w: 180, h: 32 },
    ],
    spikes: [
      { x: 1620, y: 1212, w: 340, h: 28, dir: 'up', safeX: 1520, safeY: 1180 },
    ],
    shadowGates: [
      { id: 'gate_cathedral', x: 2340, y: 540, w: 34, h: 200 },
    ],
    shortcutGates: [
      { id: 'shortcut_hub', x: 1460, y: 525, w: 44, h: 215, leverX: 1555, leverY: 740, openedFromRight: true },
    ],
    benches: [
      { id: 'bench_crossroads', x: 1260, y: 740, label: 'Скамейка Перепутья' },
    ],
    lanterns: [
      { x: 1200, y: 740, color: '#ffcf7d', height: 115 },
      { x: 430, y: 740, color: '#9ed8ff', height: 95 },
      { x: 2120, y: 740, color: '#c98cff', height: 105 },
      { x: 740, y: 1180, color: '#5ef2d6', height: 85 },
    ],
    props: [
      { id: 'r2_c1', type: 'crystal', x: 310, y: 1030, shards: 14 },
      { id: 'r2_c2', type: 'crystal', x: 2290, y: 1080, shards: 18 },
      { id: 'r2_c3', type: 'mask_shard', x: 2410, y: 1080, label: 'Древний Осколок Маски (+1 Жизнь!)' },
    ],
    loreTablets: [
      {
        x: 2190,
        y: 740,
        title: 'Печать Затмения',
        text: 'Чёрный барьер Пустоты пропустит лишь того, кто обрёл Теневой Рывок в верхнем Святилище за Башней Дождя. А когти для подъёма покоятся в Грибных Гротах внизу.',
      },
    ],
    enemies: [
      { type: 'crawler', x: 340, y: 708, patrolMin: 140, patrolMax: 510 },
      { type: 'moth', x: 760, y: 640 },
      { type: 'shield_guard', x: 2080, y: 695, patrolMin: 1990, patrolMax: 2280 },
      { type: 'crawler', x: 1220, y: 1008, patrolMin: 1080, patrolMax: 1400 },
      { type: 'moth', x: 1820, y: 880 },
    ],
    transitions: [
      { x: 0, y: 540, w: 45, h: 200, targetRoom: 'rooftop', targetX: 2270, targetY: 690 },
      { x: 640, y: 1275, w: 260, h: 45, targetRoom: 'fungal_grotto', targetX: 380, targetY: 110 },
      { x: 1180, y: 0, w: 280, h: 45, targetRoom: 'rain_spire', targetX: 520, targetY: 1580 },
      { x: 2755, y: 540, w: 45, h: 200, targetRoom: 'cathedral', targetX: 120, targetY: 690 },
    ],
  },

  // 3. Bioluminescent Fungal Grotto
  fungal_grotto: {
    id: 'fungal_grotto',
    name: 'СВЕТЯЩИЕСЯ ГРОТЫ',
    subtitle: 'Колыбель Изумрудных Спор',
    biome: 'fungal',
    hasRain: false,
    width: 2600,
    height: 1150,
    mapPos: { x: 2, y: 3, w: 2, h: 1 },
    platforms: [
      { x: 0, y: 0, w: 260, h: 55 },
      { x: 520, y: 0, w: 2080, h: 55 },
      { x: 0, y: 0, w: 60, h: 1150 },
      { x: 2540, y: 0, w: 60, h: 420 },
      { x: 2540, y: 640, w: 60, h: 510 },
      { x: 0, y: 1060, w: 2600, h: 90 },

      { x: 180, y: 340, w: 380, h: 44 },
      { x: 60, y: 620, w: 320, h: 44 },
      { x: 480, y: 820, w: 360, h: 44 },
      { x: 960, y: 740, w: 280, h: 42 },
      { x: 1580, y: 720, w: 340, h: 44 },
      { x: 2080, y: 640, w: 520, h: 55 },
      { x: 1120, y: 460, w: 360, h: 38 },
    ],
    spikes: [
      { x: 840, y: 1032, w: 740, h: 28, dir: 'up', safeX: 760, safeY: 770 },
      { x: 1920, y: 1032, w: 220, h: 28, dir: 'up', safeX: 1840, safeY: 670 },
    ],
    bouncyMushrooms: [
      { x: 430, y: 820, r: 34 },
      { x: 1360, y: 950, r: 38 },
      { x: 1990, y: 880, r: 36 },
      { x: 240, y: 620, r: 34 },
    ],
    benches: [],
    lanterns: [
      { x: 340, y: 340, color: '#5ef2d6', height: 80 },
      { x: 1080, y: 740, color: '#7ef7a4', height: 90 },
      { x: 2220, y: 640, color: '#5ef2d6', height: 95 },
    ],
    props: [
      { id: 'charm_purr', type: 'charm', charmId: 'purr_charm', x: 1360, y: 460 },
      { id: 'r3_c1', type: 'crystal', x: 1220, y: 460, shards: 22 },
      { id: 'r3_c2', type: 'crystal', x: 640, y: 1060, shards: 14 },
    ],
    loreTablets: [],
    enemies: [
      { type: 'spore_spitter', x: 1080, y: 706 },
      { type: 'moth', x: 1420, y: 620 },
      { type: 'spore_spitter', x: 1760, y: 686 },
      { type: 'shield_guard', x: 2260, y: 595, patrolMin: 2110, patrolMax: 2450 },
    ],
    transitions: [
      { x: 260, y: 0, w: 260, h: 45, targetRoom: 'crossroads', targetX: 760, targetY: 1180 },
      { x: 2555, y: 420, w: 45, h: 220, targetRoom: 'claw_shrine', targetX: 115, targetY: 590 },
    ],
  },

  // 4. Shrine of Mantis-Claws
  claw_shrine: {
    id: 'claw_shrine',
    name: 'АЛТАРЬ ЦЕПКИХ КОГТЕЙ',
    subtitle: 'Древнее Святилище Охотников',
    biome: 'fungal',
    hasRain: false,
    width: 1440,
    height: 920,
    mapPos: { x: 4, y: 3, w: 1, h: 1 },
    platforms: [
      { x: 0, y: 0, w: 1440, h: 55 },
      { x: 0, y: 0, w: 60, h: 420 },
      { x: 0, y: 640, w: 60, h: 280 },
      { x: 1380, y: 0, w: 60, h: 920 },
      { x: 0, y: 840, w: 1440, h: 80 },

      { x: 60, y: 640, w: 220, h: 40 },
      { x: 360, y: 440, w: 50, h: 260 }, // Hanging wall-jump pillar (80px gap from ledge, 140px clearance below!)
      { x: 540, y: 760, w: 380, h: 80 },
      { x: 980, y: 560, w: 46, h: 180 }, // Wall-jump pillar up to Emerald Bench
      { x: 1080, y: 540, w: 300, h: 40 },
    ],
    spikes: [],
    benches: [
      { id: 'bench_claw_shrine', x: 1220, y: 540, label: 'Лежанка Изумрудного Мха' },
    ],
    relics: [
      {
        id: 'wall_claw',
        ability: 'wallClaw',
        x: 730,
        y: 760,
        title: 'ЦЕПКИЕ КОГТИ ТЕНИ',
        desc: 'Прыгай на отвесные стены, чтобы скользить когтями и отталкиваться от них ввысь! Путь в Башню Дождя открыт.',
        color: '#64f5d8',
      },
    ],
    lanterns: [
      { x: 620, y: 760, color: '#64f5d8', height: 105 },
      { x: 840, y: 760, color: '#64f5d8', height: 105 },
      { x: 1160, y: 540, color: '#ffcf7d', height: 90 },
    ],
    props: [
      { id: 'r4_c1', type: 'crystal', x: 1310, y: 840, shards: 25 },
    ],
    loreTablets: [],
    enemies: [
      { type: 'moth', x: 960, y: 420 },
    ],
    transitions: [
      { x: 0, y: 420, w: 45, h: 220, targetRoom: 'fungal_grotto', targetX: 2460, targetY: 590 },
    ],
  },

  // 5. Spire of Rain & Thorns
  rain_spire: {
    id: 'rain_spire',
    name: 'БАШНЯ ВЕЧНОГО ДОЖДЯ',
    subtitle: 'Вертикальный Шпиль Плача',
    biome: 'ruins',
    hasRain: true,
    hasPuddles: true,
    width: 1500,
    height: 1720,
    mapPos: { x: 3, y: 0, w: 1, h: 1 },
    platforms: [
      { x: 0, y: 0, w: 1500, h: 55 },
      { x: 0, y: 0, w: 65, h: 1720 },
      { x: 1435, y: 0, w: 65, h: 180 },
      { x: 1435, y: 380, w: 65, h: 1340 },
      { x: 0, y: 1640, w: 380, h: 80 },
      { x: 660, y: 1640, w: 840, h: 80 },

      { x: 200, y: 1460, w: 240, h: 36 },
      { x: 760, y: 1380, w: 320, h: 38 },
      { x: 1120, y: 1020, w: 60, h: 398 },
      { x: 820, y: 1060, w: 200, h: 34 },
      { x: 340, y: 820, w: 58, h: 380 },
      { x: 460, y: 860, w: 280, h: 36 },
      { x: 960, y: 680, w: 280, h: 36 },
      { x: 260, y: 460, w: 280, h: 36 },
      { x: 640, y: 260, w: 58, h: 280 },
      { x: 980, y: 380, w: 460, h: 48 },
    ],
    spikes: [
      { x: 740, y: 1612, w: 640, h: 28, dir: 'up', safeX: 300, safeY: 1410 },
      { x: 540, y: 610, w: 320, h: 28, dir: 'up', safeX: 540, safeY: 810 },
      { x: 540, y: 638, w: 320, h: 22, dir: 'down', safeX: 540, safeY: 810 },
    ],
    bouncyMushrooms: [],
    benches: [],
    lanterns: [
      { x: 280, y: 1460, color: '#9ed8ff', height: 90 },
      { x: 580, y: 860, color: '#9ed8ff', height: 90 },
      { x: 1160, y: 380, color: '#c98cff', height: 105 },
    ],
    props: [
      { id: 'r5_c1', type: 'crystal', x: 320, y: 460, shards: 24 },
    ],
    loreTablets: [],
    enemies: [
      { type: 'moth', x: 640, y: 1220 },
      { type: 'crawler', x: 580, y: 828, patrolMin: 480, patrolMax: 710 },
      { type: 'moth', x: 820, y: 480 },
      { type: 'shield_guard', x: 1180, y: 335, patrolMin: 1020, patrolMax: 1360 },
    ],
    transitions: [
      { x: 380, y: 1675, w: 280, h: 45, targetRoom: 'crossroads', targetX: 1310, targetY: 110 },
      { x: 1455, y: 180, w: 45, h: 200, targetRoom: 'void_sanctum', targetX: 120, targetY: 530 },
    ],
  },

  // 6. Sanctum of the Void
  void_sanctum: {
    id: 'void_sanctum',
    name: 'СВЯТИЛИЩЕ ПУСТОТЫ',
    subtitle: 'Колыбель Девяти Теней',
    biome: 'sanctum',
    hasRain: false,
    hasRoseWindow: true,
    width: 1960,
    height: 880,
    mapPos: { x: 4, y: 0, w: 2, h: 1 },
    platforms: [
      { x: 0, y: 0, w: 1960, h: 55 },
      { x: 0, y: 0, w: 60, h: 380 },
      { x: 0, y: 580, w: 60, h: 300 },
      { x: 1900, y: 0, w: 60, h: 880 },
      { x: 0, y: 760, w: 1960, h: 120 },

      { x: 60, y: 580, w: 340, h: 45 },
      { x: 560, y: 660, w: 240, h: 36 },
      { x: 920, y: 580, w: 420, h: 50 },
      { x: 1460, y: 580, w: 440, h: 50 },
      { x: 1460, y: 55, w: 36, h: 345 },
    ],
    spikes: [],
    shadowGates: [
      { id: 'gate_sanctum_test', x: 1460, y: 400, w: 36, h: 180 },
    ],
    benches: [
      { id: 'bench_sanctum', x: 240, y: 580, label: 'Обсидиановая лежанка Пустоты' },
    ],
    relics: [
      {
        id: 'shadow_cloak',
        ability: 'shadowDash',
        x: 1130,
        y: 580,
        title: 'ПОКРОВ ЗАТМЕНИЯ',
        desc: 'Твой Рывок наполнен чистой Пустотой! Теперь ты растворяешься в тени и неуязвимо пролетаешь сквозь Чёрные Врата Затмения, щиты и столбы пламени!',
        color: '#c98cff',
      },
    ],
    lanterns: [
      { x: 185, y: 580, color: '#ffcf7d', height: 100 },
      { x: 990, y: 580, color: '#c98cff', height: 115 },
      { x: 1270, y: 580, color: '#c98cff', height: 115 },
    ],
    props: [
      { id: 'charm_sharp_shadow', type: 'charm', charmId: 'sharp_shadow', x: 1810, y: 580 },
      { id: 'r6_shard', type: 'mask_shard', x: 1700, y: 580, label: 'Теневой Осколок Маски (+1 Жизнь!)' },
      { id: 'r6_c1', type: 'crystal', x: 1580, y: 580, shards: 30 },
    ],
    loreTablets: [],
    enemies: [
      { type: 'shield_guard', x: 680, y: 715, patrolMin: 480, patrolMax: 900 },
    ],
    transitions: [
      { x: 0, y: 380, w: 45, h: 200, targetRoom: 'rain_spire', targetX: 1350, targetY: 330 },
    ],
  },

  // 7. Cathedral of the Eclipse (Final Boss Arena)
  cathedral: {
    id: 'cathedral',
    name: 'СОБОР ЗАТМЕНИЯ',
    subtitle: 'Чертог Рыцаря-Филина',
    biome: 'boss',
    hasRain: false,
    hasRoseWindow: true,
    width: 2160,
    height: 860,
    mapPos: { x: 5, y: 1, w: 2, h: 1 },
    platforms: [
      { x: 0, y: 0, w: 2160, h: 60 },
      { x: 0, y: 0, w: 60, h: 540 },
      { x: 0, y: 740, w: 60, h: 120 },
      { x: 2100, y: 0, w: 60, h: 860 },
      { x: 0, y: 740, w: 2160, h: 120 },

      { x: 860, y: 545, w: 170, h: 26 },
      { x: 1660, y: 545, w: 170, h: 26 },
    ],
    bossArena: {
      triggerX: 780,
      gateX: 640,
      gateY: 60,
      gateW: 44,
      gateH: 680,
      minX: 684,
      maxX: 2100,
      floorY: 740,
      spawnX: 1720,
      spawnY: 740,
    },
    spikes: [],
    benches: [
      { id: 'bench_cathedral', x: 360, y: 740, label: 'Последняя лежанка перед Затмением' },
    ],
    lanterns: [
      { x: 300, y: 740, color: '#ffcf7d', height: 110 },
      { x: 740, y: 740, color: '#d875ff', height: 125 },
      { x: 1350, y: 740, color: '#d875ff', height: 125 },
      { x: 1960, y: 740, color: '#d875ff', height: 125 },
    ],
    props: [],
    loreTablets: [],
    enemies: [],
    transitions: [
      { x: 0, y: 540, w: 45, h: 200, targetRoom: 'crossroads', targetX: 2660, targetY: 690 },
    ],
  },
};

export class WorldManager {
  constructor() {
    this.currentRoomId = 'rooftop';
    this.visitedRooms = new Set(['rooftop']);
    this.collectedItems = new Set();
    this.bossDefeated = false;
    this.bossGateClosed = false;

    this.activeProps = [];
    this.decorations = [];
    this.foregroundSilhouettes = [];
  }

  get room() {
    return ROOM_DEFS[this.currentRoomId];
  }

  loadRoom(roomId) {
    this.currentRoomId = roomId;
    this.visitedRooms.add(roomId);
    this.bossGateClosed = false;

    const r = this.room;
    this.activeProps = (r.props || [])
      .filter((p) => !this.collectedItems.has(p.id))
      .map((p) => ({
        ...p,
        hp: p.type === 'mask_shard' || p.type === 'charm' ? 1 : 2,
        hitFlash: 0,
      }));

    this._generateRoomDecorations(r);
    return r;
  }

  _generateRoomDecorations(room) {
    this.decorations = [];
    this.foregroundSilhouettes = [];

    let seed = 0;
    for (let i = 0; i < room.id.length; i++) seed = (seed * 31 + room.id.charCodeAt(i)) | 0;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) | 0;
      return ((seed >>> 0) % 10000) / 10000;
    };

    // Hanging ceiling chains, banners & stalactites
    const chainCount = Math.floor(room.width / 170);
    for (let i = 0; i < chainCount; i++) {
      const cx = 80 + i * 170 + rand() * 80;
      const roll = rand();
      this.decorations.push({
        kind: roll < 0.42 ? 'chain' : roll < 0.68 && room.biome !== 'fungal' ? 'banner' : 'stalactite',
        x: cx,
        y: 52,
        len: 75 + rand() * 165,
        swayPhase: rand() * Math.PI * 2,
      });
    }

    // Foreground 1.26x Parallax Silhouettes (pillars, hanging vines, Gothic iron ribs passing before the camera!)
    const fgCount = Math.max(3, Math.floor(room.width / 520));
    for (let i = 0; i < fgCount; i++) {
      this.foregroundSilhouettes.push({
        x: 240 + i * 540 + rand() * 180,
        kind: room.biome === 'fungal' ? 'fg_fern' : 'fg_spire',
        h: 120 + rand() * 110,
        top: rand() < 0.45,
      });
    }

    // Surface grass, puddles, iron gothic fences, or glowing mushrooms along platform tops
    for (const plat of room.platforms) {
      if (plat.y <= 60 || plat.w < 110) continue;

      if (room.hasPuddles && plat.w >= 380 && plat.y >= 700) {
        this.decorations.push({
          kind: 'puddle',
          x: plat.x + plat.w * 0.28,
          y: plat.y,
          w: Math.min(260, plat.w * 0.42),
        });
      }

      const steps = Math.floor(plat.w / 32);
      for (let s = 1; s < steps; s++) {
        const px = plat.x + s * 32 + (rand() - 0.5) * 14;
        const py = plat.y;
        const roll = rand();
        if (room.biome === 'fungal' && roll < 0.45) {
          this.decorations.push({
            kind: 'mini_shroom',
            x: px,
            y: py,
            h: 10 + rand() * 20,
            color: rand() < 0.5 ? '#5ef2d6' : '#8ef7a4',
          });
        } else if (roll < 0.52) {
          this.decorations.push({
            kind: 'grass',
            x: px,
            y: py,
            h: 8 + rand() * 14,
            lean: (rand() - 0.5) * 8,
          });
        } else if (room.biome !== 'fungal' && roll > 0.87 && plat.w > 260) {
          this.decorations.push({
            kind: 'gothic_post',
            x: px,
            y: py,
            h: 34 + rand() * 20,
          });
        }
      }
    }
  }

  getSolidColliders(playerIsShadowDashing = false) {
    const r = this.room;
    const solids = [...r.platforms];

    if (!playerIsShadowDashing && r.shadowGates) {
      for (const sg of r.shadowGates) solids.push(sg);
    }

    if (r.shortcutGates) {
      for (const gate of r.shortcutGates) {
        if (!this.collectedItems.has(gate.id)) solids.push(gate);
      }
    }

    if (this.bossGateClosed && r.bossArena) {
      solids.push({
        x: r.bossArena.gateX,
        y: r.bossArena.gateY,
        w: r.bossArena.gateW,
        h: r.bossArena.gateH,
      });
    }

    return solids;
  }
}
