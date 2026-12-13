import type { LevelConfig } from '../types/game';

export const TUTORIAL_LEVEL: LevelConfig = {
  id: 'tutorial',
  stageNumber: null,
  isTutorial: true,
  name: '驯鹿飞行学院（教学）',
  subtitle: '按提示体验移动、空投及 Shift/Q/E/右键四项绝技，完成即赠「姜饼驯鹿雪橇」！',
  featureTag: '非强制教学 · 完成赠雪橇',
  durationSec: 120,
  targetDeliveries: null,
  bossMaxHp: null,
  initialHearts: 5,
  scrollSpeed: { start: 135, end: 145 },
  wind: { minAbs: 0, maxAbs: 4, changeIntervalSec: 12 },
  chimney: {
    goldenChance: 0.35,
    smokingChance: 0,
    smokeCycleSpeed: 1.8,
    widthScale: 1.24
  },
  houseStyles: ['cottage', 'gingerbread', 'bakeryShop', 'apartment', 'plazaTree'],
  hazards: {
    enabled: false,
    minInterval: 99,
    maxInterval: 99,
    pool: ['owl'],
    patrolRatio: 0,
    speedBonus: 0,
    canShootOrbs: false
  },
  threeStarScore: 1000,
  skyTheme: {
    top: '#091832',
    mid: '#14325B',
    bottom: '#20527A',
    auroraTop: 'rgba(134, 239, 172, 0.18)',
    auroraBottom: 'rgba(255, 224, 102, 0.12)',
    hillFar: '#163856',
    hillNear: '#214F70'
  }
};

export const CAMPAIGN_LEVELS: readonly LevelConfig[] = [
  {
    id: 'stage-1',
    stageNumber: 1,
    name: '宁静雪村',
    subtitle: '轻风初起，含姜饼糖果屋与游走夜枭，抓紧节奏点亮 6 栋暖屋',
    featureTag: '入门进阶 · 巡逻夜枭',
    durationSec: 45,
    targetDeliveries: 6,
    bossMaxHp: null,
    initialHearts: 3,
    scrollSpeed: { start: 168, end: 205 },
    wind: { minAbs: 8, maxAbs: 22, changeIntervalSec: 5.5 },
    chimney: {
      goldenChance: 0.2,
      smokingChance: 0.14,
      smokeCycleSpeed: 2.0,
      widthScale: 1.06
    },
    houseStyles: ['cottage', 'gingerbread', 'bakeryShop', 'apartment', 'plazaTree'],
    hazards: {
      enabled: true,
      minInterval: 3.6,
      maxInterval: 5.0,
      pool: ['owl', 'goblinGlider'],
      patrolRatio: 0.35,
      speedBonus: 14,
      canShootOrbs: false
    },
    threeStarScore: 1700,
    skyTheme: {
      top: '#071026',
      mid: '#102548',
      bottom: '#1D3E63',
      auroraTop: 'rgba(100, 223, 223, 0.16)',
      auroraBottom: 'rgba(128, 255, 219, 0.10)',
      hillFar: '#16304E',
      hillNear: '#1D3E5E'
    }
  },
  {
    id: 'stage-2',
    stageNumber: 2,
    name: '壁炉小镇',
    subtitle: '高密度冒烟壁炉与钟楼礼堂登场，警惕偷礼哥布林与巡航雪云',
    featureTag: '浓烟封锁 · 哥布林抢礼',
    durationSec: 50,
    targetDeliveries: 9,
    bossMaxHp: null,
    initialHearts: 3,
    scrollSpeed: { start: 185, end: 232 },
    wind: { minAbs: 16, maxAbs: 40, changeIntervalSec: 4.8 },
    chimney: {
      goldenChance: 0.2,
      smokingChance: 0.44,
      smokeCycleSpeed: 2.55,
      widthScale: 0.98
    },
    houseStyles: ['cottage', 'gingerbread', 'bakeryShop', 'clocktower', 'apartment'],
    hazards: {
      enabled: true,
      minInterval: 2.7,
      maxInterval: 4.0,
      pool: ['snowCloud', 'goblinGlider', 'owl'],
      patrolRatio: 0.62,
      speedBonus: 26,
      canShootOrbs: true
    },
    threeStarScore: 2600,
    skyTheme: {
      top: '#12132E',
      mid: '#262147',
      bottom: '#42304B',
      auroraTop: 'rgba(255, 183, 107, 0.17)',
      auroraBottom: 'rgba(255, 122, 162, 0.11)',
      hillFar: '#2A2342',
      hillNear: '#392F4E'
    }
  },
  {
    id: 'stage-3',
    stageNumber: 3,
    name: '夜枭松林',
    subtitle: '俯冲夜枭与高速寒冰蝙蝠穿梭林海，善用 Shift 冲刺与 Q 护盾突围',
    featureTag: '夜枭冰蝠 · 极速围猎',
    durationSec: 55,
    targetDeliveries: 12,
    bossMaxHp: null,
    initialHearts: 3,
    scrollSpeed: { start: 204, end: 262 },
    wind: { minAbs: 20, maxAbs: 52, changeIntervalSec: 4.3 },
    chimney: {
      goldenChance: 0.22,
      smokingChance: 0.28,
      smokeCycleSpeed: 2.6,
      widthScale: 0.94
    },
    houseStyles: ['cottage', 'clocktower', 'cathedral', 'plazaTree', 'bakeryShop'],
    hazards: {
      enabled: true,
      minInterval: 1.95,
      maxInterval: 3.0,
      pool: ['owl', 'iceBat', 'goblinGlider'],
      patrolRatio: 0.45,
      speedBonus: 44,
      canShootOrbs: false
    },
    threeStarScore: 3500,
    skyTheme: {
      top: '#06191F',
      mid: '#0E2F38',
      bottom: '#184A4B',
      auroraTop: 'rgba(114, 239, 178, 0.18)',
      auroraBottom: 'rgba(86, 207, 225, 0.11)',
      hillFar: '#0F3338',
      hillNear: '#164548'
    }
  },
  {
    id: 'stage-4',
    stageNumber: 4,
    name: '凛风峡谷',
    subtitle: '暴走雪怪气球与狂风切变双重封锁，召唤 E 圣诞精灵协助派送！',
    featureTag: '狂风切变 · 雪怪弹幕',
    durationSec: 60,
    targetDeliveries: 14,
    bossMaxHp: null,
    initialHearts: 3,
    scrollSpeed: { start: 220, end: 288 },
    wind: { minAbs: 42, maxAbs: 98, changeIntervalSec: 3.6 },
    chimney: {
      goldenChance: 0.24,
      smokingChance: 0.34,
      smokeCycleSpeed: 2.8,
      widthScale: 0.9
    },
    houseStyles: ['apartment', 'clocktower', 'toyFactory', 'gingerbread', 'cathedral'],
    hazards: {
      enabled: true,
      minInterval: 1.75,
      maxInterval: 2.75,
      pool: ['yetiBalloon', 'snowCloud', 'iceBat'],
      patrolRatio: 0.7,
      speedBonus: 54,
      canShootOrbs: true
    },
    threeStarScore: 4300,
    skyTheme: {
      top: '#081430',
      mid: '#142D5E',
      bottom: '#245085',
      auroraTop: 'rgba(72, 202, 228, 0.22)',
      auroraBottom: 'rgba(144, 224, 239, 0.13)',
      hillFar: '#163560',
      hillNear: '#1F4678'
    }
  },
  {
    id: 'stage-5',
    stageNumber: 5,
    name: '极光王城',
    subtitle: '全类型房屋与全敌种协同封锁王城上空，展现全套主动技能掌控力',
    featureTag: '全敌协同 · 极速王城',
    durationSec: 68,
    targetDeliveries: 18,
    bossMaxHp: null,
    initialHearts: 3,
    scrollSpeed: { start: 236, end: 324 },
    wind: { minAbs: 32, maxAbs: 96, changeIntervalSec: 3.4 },
    chimney: {
      goldenChance: 0.3,
      smokingChance: 0.36,
      smokeCycleSpeed: 3.0,
      widthScale: 0.86
    },
    houseStyles: [
      'apartment',
      'bakeryShop',
      'cathedral',
      'toyFactory',
      'clocktower',
      'gingerbread',
      'plazaTree',
      'cottage'
    ],
    hazards: {
      enabled: true,
      minInterval: 1.4,
      maxInterval: 2.3,
      pool: ['owl', 'snowCloud', 'goblinGlider', 'yetiBalloon', 'iceBat'],
      patrolRatio: 0.6,
      speedBonus: 68,
      canShootOrbs: true
    },
    threeStarScore: 5800,
    skyTheme: {
      top: '#15092B',
      mid: '#2B1552',
      bottom: '#3E2670',
      auroraTop: 'rgba(255, 209, 102, 0.20)',
      auroraBottom: 'rgba(247, 37, 133, 0.14)',
      hillFar: '#251545',
      hillNear: '#331F5C'
    }
  },
  {
    id: 'stage-6',
    stageNumber: 6,
    name: '暗影飞艇决战',
    subtitle: 'BOSS 关！礼盒轰炸飞艇顶盖、圣诞精灵协战或点亮礼台发射礼花弹击落飞艇！',
    featureTag: 'BOSS 终战 · 击败赠战橇',
    durationSec: 80,
    targetDeliveries: null,
    bossMaxHp: 12,
    initialHearts: 3,
    scrollSpeed: { start: 215, end: 270 },
    wind: { minAbs: 20, maxAbs: 64, changeIntervalSec: 4.5 },
    chimney: {
      goldenChance: 0.42,
      smokingChance: 0.22,
      smokeCycleSpeed: 2.6,
      widthScale: 0.94
    },
    houseStyles: ['cathedral', 'toyFactory', 'apartment', 'clocktower', 'plazaTree', 'bakeryShop'],
    hazards: {
      enabled: true,
      minInterval: 3.0,
      maxInterval: 4.5,
      pool: ['iceBat', 'goblinGlider', 'yetiBalloon'],
      patrolRatio: 0.5,
      speedBonus: 48,
      canShootOrbs: false
    },
    threeStarScore: 4800,
    skyTheme: {
      top: '#1A0618',
      mid: '#340E33',
      bottom: '#56183D',
      auroraTop: 'rgba(255, 77, 109, 0.24)',
      auroraBottom: 'rgba(255, 209, 102, 0.16)',
      hillFar: '#2D0D2B',
      hillNear: '#45153B'
    }
  }
];

export const ENDLESS_LEVEL: LevelConfig = {
  id: 'endless',
  stageNumber: null,
  name: '无尽极光夜',
  subtitle: '自由组合自定义词缀挑战高倍率积分，用连击与许愿屋不断续秒！',
  featureTag: '词缀挑战 · 街机冲榜',
  durationSec: 70,
  targetDeliveries: null,
  bossMaxHp: null,
  initialHearts: 3,
  scrollSpeed: { start: 185, end: 335 },
  wind: { minAbs: 16, maxAbs: 95, changeIntervalSec: 4.0 },
  chimney: {
    goldenChance: 0.24,
    smokingChance: 0.3,
    smokeCycleSpeed: 2.7,
    widthScale: 0.94
  },
  houseStyles: ['cottage', 'gingerbread', 'clocktower', 'plazaTree'],
  hazards: {
    enabled: true,
    minInterval: 1.5,
    maxInterval: 2.9,
    pool: ['owl', 'snowCloud', 'goblinGlider', 'yetiBalloon', 'iceBat'],
    patrolRatio: 0.58,
    speedBonus: 55,
    canShootOrbs: true
  },
  threeStarScore: 6000,
  skyTheme: {
    top: '#070E22',
    mid: '#102242',
    bottom: '#1B3A5C',
    auroraTop: 'rgba(100, 223, 223, 0.16)',
    auroraBottom: 'rgba(128, 255, 219, 0.10)',
    hillFar: '#16304E',
    hillNear: '#1D3E5E'
  }
};

export const ALL_SELECTABLE_LEVELS: readonly LevelConfig[] = [
  ...CAMPAIGN_LEVELS,
  ENDLESS_LEVEL
];

export const ALL_LEVELS: readonly LevelConfig[] = [
  TUTORIAL_LEVEL,
  ...CAMPAIGN_LEVELS,
  ENDLESS_LEVEL
];

export function getLevelById(id: string): LevelConfig {
  return ALL_LEVELS.find((lvl) => lvl.id === id) ?? CAMPAIGN_LEVELS[0];
}

export function getNextCampaignLevel(currentId: string): LevelConfig | null {
  if (currentId === TUTORIAL_LEVEL.id) {
    return CAMPAIGN_LEVELS[0];
  }
  const idx = CAMPAIGN_LEVELS.findIndex((lvl) => lvl.id === currentId);
  if (idx >= 0 && idx + 1 < CAMPAIGN_LEVELS.length) {
    return CAMPAIGN_LEVELS[idx + 1];
  }
  return null;
}
