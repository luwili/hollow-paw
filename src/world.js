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
  // 1. Forgotten Rooftop — tutorial: jump over a thorn gutter, roof-ridge hop,
  //    dash/pogo over a wide gap, and an optional chimney climb to the first charm.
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

      // Rooftops & gutters
      { x: 0, y: 740, w: 700, h: 180 },
      { x: 700, y: 860, w: 240, h: 60 },
      { x: 940, y: 740, w: 560, h: 180 },
      { x: 1500, y: 860, w: 280, h: 60 },
      { x: 1780, y: 740, w: 620, h: 180 },

      // Chimney-stack climb to the hidden charm (west)
      { x: 460, y: 640, w: 100, h: 100 },
      { x: 600, y: 540, w: 160, h: 30 },
      { x: 360, y: 440, w: 140, h: 30 },
      { x: 100, y: 340, w: 200, h: 30 },

      // Roof ridge + upper skyline route (east)
      { x: 1180, y: 630, w: 200, h: 110 },
      { x: 1430, y: 520, w: 60, h: 50 },
      { x: 1580, y: 430, w: 200, h: 32 },
    ],
    spikes: [
      { x: 700, y: 832, w: 240, h: 28, dir: 'up', safeX: 650, safeY: 740 },
      { x: 1500, y: 832, w: 280, h: 28, dir: 'up', safeX: 1440, safeY: 740 },
    ],
    benches: [
      { id: 'bench_rooftop', x: 310, y: 740, label: 'Тёплая лежанка под фонарём' },
    ],
    lanterns: [
      { x: 255, y: 740, color: '#ffcf7d', height: 110 },
      { x: 1080, y: 740, color: '#9ed8ff', height: 95 },
      { x: 2150, y: 740, color: '#9ed8ff', height: 105 },
    ],
    props: [
      { id: 'charm_soul_milk', type: 'charm', charmId: 'soul_milk', x: 200, y: 340 },
      { id: 'r1_c1', type: 'crystal', x: 420, y: 440, shards: 15 },
      { id: 'r1_c2', type: 'lamp_post', x: 690, y: 540, shards: 6 },
      { id: 'r1_c3', type: 'crystal', x: 1700, y: 430, shards: 12 },
    ],
    loreTablets: [
      {
        x: 620,
        y: 740,
        title: 'Скрижаль Кошачьего Ордена',
        text: 'Рывок (C / Shift) доступен сразу: Рывок + Прыжок = дальний полёт. Удар ВНИЗ (Пого ↓) отталкивает от шипов и врагов. Дымоходы слева ведут к тайнику.',
      },
    ],
    enemies: [
      { type: 'crawler', x: 1040, y: 708, patrolMin: 960, patrolMax: 1170 },
      { type: 'moth', x: 1640, y: 640 },
      { type: 'crawler', x: 2000, y: 708, patrolMin: 1820, patrolMax: 2280 },
    ],
    transitions: [
      { x: 2350, y: 540, w: 50, h: 200, targetRoom: 'crossroads', targetX: 110, targetY: 690 },
    ],
  },

  // 2. Whispering Crossroads — two-tier hub. Upper plazas (bench + wall-claw shaft to the Spire),
  //    lower galleries (descent to the Grotto, thorn parkour, a climb back up behind the locked shortcut),
  //    and a wall-claw-only nook with a Mask Shard.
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

      // Lower floor (hole to the Grotto at 640–900)
      { x: 0, y: 1240, w: 640, h: 80 },
      { x: 900, y: 1240, w: 1900, h: 80 },

      // Upper plazas
      { x: 0, y: 740, w: 600, h: 65 },
      { x: 900, y: 740, w: 840, h: 65 },
      { x: 1960, y: 740, w: 840, h: 65 },

      // Wall-claw shaft up to the Rain Spire (walls hang from the ceiling)
      { x: 1120, y: 55, w: 60, h: 545 },
      { x: 1460, y: 55, w: 60, h: 545 },

      // West climb between the tiers
      { x: 700, y: 1120, w: 160, h: 30 },
      { x: 940, y: 1000, w: 160, h: 30 },
      { x: 700, y: 870, w: 140, h: 30 },

      // Thorn-gallery stepping stones
      { x: 1400, y: 1110, w: 80, h: 30 },
      { x: 1560, y: 1080, w: 80, h: 30 },

      // East climb back up through the gap behind the shortcut gate
      { x: 2000, y: 1120, w: 140, h: 30 },
      { x: 1750, y: 1000, w: 80, h: 30 },
      { x: 1880, y: 880, w: 80, h: 30 },

      // Secret nook high on the east wall (wall claw only)
      { x: 2530, y: 900, w: 140, h: 30 },

      // Hanging walls above the gates (no hopping over them)
      { x: 1680, y: 55, w: 60, h: 470 },
      { x: 2330, y: 55, w: 60, h: 490 },
    ],
    spikes: [
      { x: 1320, y: 1212, w: 380, h: 28, dir: 'up', safeX: 1250, safeY: 1240 },
    ],
    shadowGates: [
      { id: 'gate_cathedral', x: 2340, y: 540, w: 34, h: 200 },
    ],
    shortcutGates: [
      { id: 'shortcut_hub', x: 1688, y: 525, w: 44, h: 215, leverX: 2010, leverY: 740, openedFromRight: true },
    ],
    benches: [
      { id: 'bench_crossroads', x: 1260, y: 740, label: 'Скамейка Перепутья' },
    ],
    lanterns: [
      { x: 1200, y: 740, color: '#ffcf7d', height: 115 },
      { x: 430, y: 740, color: '#9ed8ff', height: 95 },
      { x: 2120, y: 740, color: '#c98cff', height: 105 },
      { x: 560, y: 1240, color: '#5ef2d6', height: 85 },
      { x: 2300, y: 1240, color: '#9ed8ff', height: 85 },
    ],
    props: [
      { id: 'r2_c1', type: 'crystal', x: 1020, y: 1000, shards: 14 },
      { id: 'r2_c2', type: 'crystal', x: 2070, y: 1120, shards: 18 },
      { id: 'r2_c3', type: 'mask_shard', x: 2600, y: 900, label: 'Древний Осколок Маски (+1 Жизнь!)' },
    ],
    loreTablets: [
      {
        x: 2190,
        y: 740,
        title: 'Печать Затмения',
        text: 'Чёрный барьер Пустоты пропустит лишь того, кто обрёл Теневой Рывок в Святилище за Башней Дождя. Шахта к Башне требует цепких когтей — их хранят Гроты внизу.',
      },
      {
        x: 2500,
        y: 1240,
        title: 'Царапины на камне',
        text: 'Держи направление К стене — прыжок вверх по ней. ОТ стены — дальний отскок. ↓ — быстрое скольжение. Высоко на этой стене что-то блестит...',
      },
    ],
    enemies: [
      { type: 'crawler', x: 340, y: 708, patrolMin: 120, patrolMax: 560 },
      { type: 'moth', x: 760, y: 620 },
      { type: 'shield_guard', x: 2200, y: 695, patrolMin: 2080, patrolMax: 2300 },
      { type: 'crawler', x: 1100, y: 1208, patrolMin: 920, patrolMax: 1300 },
      { type: 'moth', x: 1520, y: 960 },
      { type: 'crawler', x: 2400, y: 1208, patrolMin: 2160, patrolMax: 2700 },
    ],
    transitions: [
      { x: 0, y: 540, w: 45, h: 200, targetRoom: 'rooftop', targetX: 2270, targetY: 690 },
      { x: 640, y: 1275, w: 260, h: 45, targetRoom: 'fungal_grotto', targetX: 300, targetY: 110 },
      { x: 1180, y: 0, w: 280, h: 45, targetRoom: 'rain_spire', targetX: 840, targetY: 1640 },
      { x: 2755, y: 540, w: 45, h: 200, targetRoom: 'cathedral', targetX: 120, targetY: 690 },
    ],
  },

  // 3. Bioluminescent Fungal Grotto — descend the terraces, cross a thorn pit on stalagmite
  //    columns, bounce on mushrooms to a hidden ledge; the lower cave has a staircase back up.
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

      // Upper terraces from the ceiling hole
      { x: 60, y: 250, w: 560, h: 40 },
      { x: 720, y: 380, w: 200, h: 36 },
      { x: 980, y: 520, w: 220, h: 40 },

      // Stalagmite columns over the thorn pit
      { x: 1320, y: 560, w: 80, h: 500 },
      { x: 1560, y: 600, w: 100, h: 460 },
      { x: 1820, y: 620, w: 80, h: 440 },

      // East plateau to the Claw Shrine
      { x: 2080, y: 640, w: 520, h: 55 },

      // Hidden mushroom-bounce ledge
      { x: 1240, y: 340, w: 320, h: 36 },

      // Crystal nook above the lower cave
      { x: 120, y: 870, w: 140, h: 30 },

      // Lower cave staircase back up to the terraces
      { x: 700, y: 930, w: 160, h: 30 },
      { x: 940, y: 800, w: 160, h: 30 },
      { x: 700, y: 670, w: 180, h: 30 },
    ],
    spikes: [
      { x: 1200, y: 1032, w: 120, h: 28, dir: 'up', safeX: 1110, safeY: 520 },
      { x: 1400, y: 1032, w: 160, h: 28, dir: 'up', safeX: 1360, safeY: 560 },
      { x: 1660, y: 1032, w: 160, h: 28, dir: 'up', safeX: 1610, safeY: 600 },
      { x: 1900, y: 1032, w: 180, h: 28, dir: 'up', safeX: 1860, safeY: 620 },
    ],
    bouncyMushrooms: [
      { x: 470, y: 250, r: 30 },  // launches you back up into the Crossroads
      { x: 1150, y: 520, r: 30 }, // to the hidden charm ledge
      { x: 850, y: 670, r: 30 },  // lower cave → terraces
      { x: 330, y: 1060, r: 34 },        // up to the crystal nook in the lower cave
    ],
    benches: [],
    lanterns: [
      { x: 160, y: 250, color: '#5ef2d6', height: 80 },
      { x: 1040, y: 520, color: '#7ef7a4', height: 90 },
      { x: 2220, y: 640, color: '#5ef2d6', height: 95 },
      { x: 560, y: 1060, color: '#7ef7a4', height: 85 },
    ],
    props: [
      { id: 'charm_purr', type: 'charm', charmId: 'purr_charm', x: 1460, y: 340 },
      { id: 'r3_c1', type: 'crystal', x: 1310, y: 340, shards: 22 },
      { id: 'r3_c2', type: 'crystal', x: 190, y: 870, shards: 14 },
    ],
    loreTablets: [],
    enemies: [
      { type: 'spore_spitter', x: 800, y: 346 },
      { type: 'moth', x: 1500, y: 470 },
      { type: 'moth', x: 1740, y: 520 },
      { type: 'shield_guard', x: 2300, y: 595, patrolMin: 2120, patrolMax: 2460 },
      { type: 'crawler', x: 600, y: 1028, patrolMin: 420, patrolMax: 1150 },
    ],
    transitions: [
      { x: 260, y: 0, w: 260, h: 45, targetRoom: 'crossroads', targetX: 780, targetY: 1120 },
      { x: 2555, y: 420, w: 45, h: 220, targetRoom: 'claw_shrine', targetX: 115, targetY: 640 },
    ],
  },

  // 4. Shrine of Mantis-Claws — drop into the altar hall; the only way back out (and up to the
  //    bench) is to use the claws you just found.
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
      { x: 1380, y: 0, w: 60, h: 920 },
      { x: 0, y: 840, w: 1440, h: 80 },

      // Entrance bluff: its 200px face is the first wall to climb
      { x: 0, y: 640, w: 280, h: 200 },
      { x: 520, y: 760, w: 340, h: 80 },   // altar dais
      { x: 900, y: 400, w: 60, h: 440 },   // tall pillar to scale
      { x: 1080, y: 540, w: 300, h: 40 },  // bench ledge
    ],
    spikes: [],
    benches: [
      { id: 'bench_claw_shrine', x: 1220, y: 540, label: 'Лежанка Изумрудного Мха' },
    ],
    relics: [
      {
        id: 'wall_claw',
        ability: 'wallClaw',
        x: 690,
        y: 760,
        title: 'ЦЕПКИЕ КОГТИ ТЕНИ',
        desc: 'Цепляйся за стены! Держи К стене и прыгай — карабкаешься вверх; ОТ стены — дальний отскок; ↓ — быстрое скольжение. Путь в Башню Дождя открыт.',
        color: '#64f5d8',
      },
    ],
    lanterns: [
      { x: 580, y: 760, color: '#64f5d8', height: 105 },
      { x: 800, y: 760, color: '#64f5d8', height: 105 },
      { x: 1160, y: 540, color: '#ffcf7d', height: 90 },
    ],
    props: [
      { id: 'r4_c1', type: 'crystal', x: 1310, y: 840, shards: 25 },
      { id: 'r4_c2', type: 'crystal', x: 930, y: 400, shards: 16 },
    ],
    loreTablets: [
      {
        x: 400,
        y: 840,
        title: 'Завет Охотников',
        text: 'Отсюда не выйти без когтей. Прижмись к утёсу и прыгай, держа направление к стене — так кошки взбираются на любые стены.',
      },
    ],
    enemies: [
      { type: 'moth', x: 1100, y: 330 },
    ],
    transitions: [
      { x: 0, y: 420, w: 45, h: 220, targetRoom: 'fungal_grotto', targetX: 2460, targetY: 640 },
    ],
  },

  // 5. Spire of Rain & Thorns — a vertical zig-zag: warm-up steps, a narrow chimney,
  //    a thorn-bed crossing, a second chimney, and a free-standing pillar to scale before the exit.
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
      { x: 0, y: 1640, w: 560, h: 80 },
      { x: 760, y: 1640, w: 740, h: 80 },

      // Stage 1: warm-up steps over the thorn floor
      { x: 1060, y: 1510, w: 160, h: 30 },
      { x: 1300, y: 1390, w: 135, h: 30 },

      // Stage 2: right chimney (right wall ↔ hanging pillar), exits left onto the ledge
      { x: 1220, y: 900, w: 60, h: 440 },
      { x: 960, y: 900, w: 260, h: 36 },

      // Stage 3: thorn bed with floating stones
      { x: 420, y: 1020, w: 520, h: 30 },
      { x: 760, y: 860, w: 80, h: 26 },
      { x: 560, y: 820, w: 80, h: 26 },
      { x: 65, y: 800, w: 355, h: 36 },

      // Stage 4: left chimney (left wall ↔ hanging pillar), exits right
      { x: 240, y: 380, w: 60, h: 360 },
      { x: 300, y: 380, w: 300, h: 36 },

      // Stage 5: free-standing pillar to scale, then the exit landing
      { x: 820, y: 200, w: 60, h: 260 },
      { x: 1080, y: 380, w: 355, h: 40 },
    ],
    spikes: [
      { x: 1000, y: 1612, w: 435, h: 28, dir: 'up', safeX: 880, safeY: 1640 },
      { x: 440, y: 992, w: 480, h: 28, dir: 'up', safeX: 1000, safeY: 900 },
    ],
    bouncyMushrooms: [],
    benches: [],
    lanterns: [
      { x: 300, y: 1640, color: '#9ed8ff', height: 90 },
      { x: 1100, y: 900, color: '#9ed8ff', height: 90 },
      { x: 360, y: 800, color: '#9ed8ff', height: 80 },
      { x: 1160, y: 380, color: '#c98cff', height: 105 },
    ],
    props: [
      { id: 'r5_c1', type: 'crystal', x: 540, y: 380, shards: 24 },
      { id: 'r5_c2', type: 'crystal', x: 200, y: 1640, shards: 10 },
    ],
    loreTablets: [],
    enemies: [
      { type: 'moth', x: 700, y: 1300 },
      { type: 'crawler', x: 1080, y: 868, patrolMin: 980, patrolMax: 1200 },
      { type: 'moth', x: 680, y: 700 },
      { type: 'moth', x: 1000, y: 260 },
      { type: 'shield_guard', x: 1260, y: 335, patrolMin: 1120, patrolMax: 1400 },
    ],
    transitions: [
      { x: 560, y: 1675, w: 200, h: 45, targetRoom: 'crossroads', targetX: 1320, targetY: 110 },
      { x: 1455, y: 180, w: 45, h: 200, targetRoom: 'void_sanctum', targetX: 120, targetY: 580 },
    ],
  },

  // 6. Sanctum of the Void — cross the thorn moat to the relic; the cloak opens the sealed vault,
  //    and a high alcove rewards climbing the vault wall.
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

      { x: 60, y: 580, w: 360, h: 45 },    // entry ledge with bench
      { x: 540, y: 660, w: 80, h: 26 },    // moat stepping stones
      { x: 740, y: 620, w: 80, h: 26 },
      { x: 920, y: 580, w: 420, h: 50 },   // relic dais
      { x: 1120, y: 300, w: 220, h: 30 },  // high alcove
      { x: 1380, y: 670, w: 60, h: 24 },   // step back up from the floor

      // Sealed vault
      { x: 1460, y: 55, w: 40, h: 345 },
      { x: 1460, y: 580, w: 440, h: 50 },
      { x: 1460, y: 630, w: 40, h: 130 },
    ],
    spikes: [
      { x: 440, y: 732, w: 460, h: 28, dir: 'up', safeX: 380, safeY: 580 },
    ],
    shadowGates: [
      { id: 'gate_sanctum_test', x: 1460, y: 400, w: 40, h: 180 },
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
      { id: 'r6_c2', type: 'crystal', x: 1200, y: 300, shards: 20 },
    ],
    loreTablets: [],
    enemies: [
      { type: 'shield_guard', x: 1200, y: 715, patrolMin: 960, patrolMax: 1420 },
      { type: 'moth', x: 680, y: 480 },
    ],
    transitions: [
      { x: 0, y: 380, w: 45, h: 200, targetRoom: 'rain_spire', targetX: 1350, targetY: 380 },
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
