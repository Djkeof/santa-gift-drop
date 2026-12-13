import type { GiftSpriteKey } from '../types/game';

export const STORAGE_HIGH_SCORE_KEY = 'santa_gift_drop_high_score_v1';

export const GAME_CONFIG = {
  initialDurationSec: 75,
  maxDurationSec: 120,
  initialHearts: 3,
  maxHearts: 5,

  // Sleigh physics & bounds
  sleighWidth: 146,
  sleighHeight: 64,
  sleighAccel: 1650,
  sleighFriction: 7.5,
  sleighMaxSpeedX: 445,
  sleighMaxSpeedY: 295,
  reloadCooldownNormal: 0.42,
  reloadCooldownFever: 0.21,
  invulnerableDuration: 1.35,

  // Active skill cooldowns & durations
  dashCooldownSec: 4.5,
  dashDurationSec: 0.28,
  dashImpulseSpeed: 980,
  shieldCooldownSec: 11.0,
  shieldDurationSec: 4.5,
  elfCooldownSec: 16.0,
  elfDurationSec: 9.0,

  // Gift projectile physics
  gravity: 690,
  giftRadius: 17,
  giftInheritVelFactor: 0.35,
  giftBaseForwardVx: 45,

  // World scrolling
  baseScrollSpeed: 175,
  maxScrollSpeed: 330,
  groundHeightRatio: 0.11,

  // Scoring & bonuses
  scoreNormalChimney: 100,
  scoreSmokingChimney: 185,
  scoreGoldenChimney: 260,
  scoreGingerbreadHouse: 160,
  scoreClocktowerHouse: 220,
  scorePlazaTreeHouse: 240,
  scoreBossDirectHit: 240,
  scoreBossDefeatBonus: 1200,
  scoreCookie: 150,
  feverDuration: 8.0,
  timeBonusGolden: 4.0,
  timeBonusComboStep: 3.0,
  timeBonusCookie: 2.5
} as const;

export const ASSET_MANIFEST = {
  sprites: {
    santaSleigh: './assets/sprites/santa-sleigh.svg',
    santaSleighGingerbread: './assets/sprites/santa-sleigh-gingerbread.svg',
    santaSleighAurora: './assets/sprites/santa-sleigh-aurora.svg',
    santaSleighCandy: './assets/sprites/santa-sleigh-candy.svg',
    santaSleighRoyal: './assets/sprites/santa-sleigh-royal.svg',
    santaSleighFrostBreaker: './assets/sprites/santa-sleigh-frostbreaker.svg',
    santaSleighLegend: './assets/sprites/santa-sleigh-legend.svg',
    elfHelper: './assets/sprites/elf-helper.svg',
    bossAirship: './assets/sprites/boss-airship.svg',
    frostOrb: './assets/sprites/frost-orb.svg',
    goblinGlider: './assets/sprites/goblin-glider.svg',
    yetiBalloon: './assets/sprites/yeti-balloon.svg',
    iceBat: './assets/sprites/ice-bat.svg',
    santa: './assets/sprites/santa.svg',
    reindeer: './assets/sprites/reindeer.svg',
    sled: './assets/sprites/sled.svg',
    giftGold: './assets/sprites/gift.svg',
    giftRed: './assets/sprites/gift-red.svg',
    giftGreen: './assets/sprites/gift-green.svg',
    giftBlue: './assets/sprites/gift-blue.svg',
    tree: './assets/sprites/tree.svg',
    snowman: './assets/sprites/snowman.svg',
    snowflake: './assets/sprites/snowflake.svg',
    bell: './assets/sprites/bell.svg',
    star: './assets/sprites/star.svg',
    heart: './assets/sprites/heart.svg',
    cookie: './assets/sprites/cookie.svg',
    candy: './assets/sprites/candy.svg',
    smoke: './assets/sprites/smoke.svg',
    owl: './assets/sprites/owl.svg',
    snowCloud: './assets/sprites/cloud-snow.svg'
  },
  audio: {
    bgm: './assets/audio/bgm.mp3'
  }
} as const;

export type SpriteName = keyof typeof ASSET_MANIFEST.sprites;

export const GIFT_SPRITE_POOL: readonly GiftSpriteKey[] = [
  'giftRed',
  'giftGreen',
  'giftBlue',
  'giftGold'
];

export const HOUSE_PALETTES = [
  { wall: '#3B2D4A', roof: '#6A4C7D' },
  { wall: '#2C3E55', roof: '#4F6D8E' },
  { wall: '#4E2A35', roof: '#824658' },
  { wall: '#2E463B', roof: '#4D7563' },
  { wall: '#4A392C', roof: '#7C604B' }
] as const;

export function evaluateRank(score: number): { rank: string; rankTitle: string } {
  if (score >= 7500) return { rank: 'SSS', rankTitle: '极光传奇圣诞老人' };
  if (score >= 5000) return { rank: 'SS', rankTitle: '皇家雪橇王牌领航员' };
  if (score >= 3200) return { rank: 'S', rankTitle: '平安夜奇迹派送官' };
  if (score >= 1700) return { rank: 'A', rankTitle: '暖冬烟囱神投手' };
  if (score >= 800) return { rank: 'B', rankTitle: '见习驯鹿雪橇手' };
  return { rank: 'C', rankTitle: '雪夜热身快递员' };
}
