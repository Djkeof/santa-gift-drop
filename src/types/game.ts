export type GamePhase = 'loading' | 'menu' | 'playing' | 'paused' | 'ended';

export type EndReason =
  | 'tutorial-complete'
  | 'boss-defeated'
  | 'stage-clear'
  | 'dawn'
  | 'time-up'
  | 'no-hearts';

export type ChimneyKind = 'normal' | 'golden' | 'smoking';

export type HouseStyle =
  | 'cottage'
  | 'gingerbread'
  | 'clocktower'
  | 'plazaTree'
  | 'apartment'
  | 'bakeryShop'
  | 'cathedral'
  | 'toyFactory';

export type GroundPropKind =
  | 'lampPost'
  | 'marketStall'
  | 'postbox'
  | 'bench'
  | 'festiveTram';

export interface GroundPropEntity {
  id: number;
  kind: GroundPropKind;
  x: number;
  width: number;
  height: number;
  speedOffset: number; // e.g., festiveTram drives gently along the avenue
  variant: number;
}

export interface TownsfolkEntity {
  id: number;
  x: number;
  walkSpeed: number; // relative to street (-28..+28)
  walkPhase: number;
  scale: number; // adults vs kids
  coatColor: string;
  hatColor: string;
  hasLantern: boolean;
  cheerTimer: number;
  emote: string;
}

export type GiftSpriteKey = 'giftRed' | 'giftGreen' | 'giftBlue' | 'giftGold';

export type CollectibleKind = 'star' | 'cookie' | 'heart';

export type HazardKind =
  | 'owl'
  | 'snowCloud'
  | 'frostOrb'
  | 'goblinGlider'
  | 'yetiBalloon'
  | 'iceBat';

export type HazardBehavior =
  | 'swoop'
  | 'patrol'
  | 'zigzag'
  | 'orb'
  | 'giftHunter'
  | 'bouncer'
  | 'batDart';

export type SleighSkinId =
  | 'classic'
  | 'gingerbread'
  | 'aurora'
  | 'candyRocket'
  | 'royal'
  | 'frostBreaker'
  | 'legend';

export type SleighSpriteKey =
  | 'santaSleigh'
  | 'santaSleighGingerbread'
  | 'santaSleighAurora'
  | 'santaSleighCandy'
  | 'santaSleighRoyal'
  | 'santaSleighFrostBreaker'
  | 'santaSleighLegend';

export type RightClickSkillId =
  | 'pierceDrop'
  | 'frostingTwin'
  | 'frostPulse'
  | 'candyBarrage'
  | 'twinScatter'
  | 'auroraBombard'
  | 'tripleStar';

export type EndlessAffixId =
  | 'gale'
  | 'owlSwarm'
  | 'eternalFever'
  | 'glassCannon'
  | 'smokyTown'
  | 'rapidSkills';

export interface EndlessAffixConfig {
  id: EndlessAffixId;
  icon: string;
  name: string;
  description: string;
  scoreDelta: number; // e.g. +0.25 means +25% score multiplier
}

export interface SleighSkinConfig {
  id: SleighSkinId;
  name: string;
  unlockType: 'default' | 'tutorial' | 'stars' | 'boss';
  requiredStars: number;
  unlockHint: string;
  sprite: SleighSpriteKey;
  perkSummary: string;
  rightSkillId: RightClickSkillId;
  rightSkillName: string;
  rightSkillDesc: string;
  rightSkillCooldownSec: number;
  speedMultiplier: number;
  reloadMultiplier: number;
  dashCooldownMultiplier: number;
  elfBonusDurationSec: number;
  scoreBonusMultiplier: number;
  bonusHearts: number;
  trailColor: string;
  accentColor: string;
}

export interface SkyTheme {
  top: string;
  mid: string;
  bottom: string;
  auroraTop: string;
  auroraBottom: string;
  hillFar: string;
  hillNear: string;
}

export interface LevelConfig {
  id: string;
  stageNumber: number | null; // 1..6 for campaign, null for tutorial/endless
  isTutorial?: boolean;
  name: string;
  subtitle: string;
  featureTag: string;
  durationSec: number;
  targetDeliveries: number | null;
  bossMaxHp: number | null;
  initialHearts: number;
  scrollSpeed: {
    start: number;
    end: number;
  };
  wind: {
    minAbs: number;
    maxAbs: number;
    changeIntervalSec: number;
  };
  chimney: {
    goldenChance: number;
    smokingChance: number;
    smokeCycleSpeed: number;
    widthScale: number;
  };
  houseStyles: readonly HouseStyle[];
  hazards: {
    enabled: boolean;
    minInterval: number;
    maxInterval: number;
    pool: readonly HazardKind[];
    patrolRatio: number;
    speedBonus: number;
    canShootOrbs: boolean;
  };
  threeStarScore: number;
  skyTheme: SkyTheme;
}

export interface LevelProgressRecord {
  cleared: boolean;
  stars: number; // 0..3
  bestScore: number;
}

export interface Vector2 {
  x: number;
  y: number;
}

export interface DashGhost {
  x: number;
  y: number;
  tilt: number;
  alpha: number;
}

export interface ElfHelperState {
  active: boolean;
  timer: number;
  maxTimer: number;
  x: number;
  y: number;
  bobPhase: number;
  actionCooldown: number;
}

export interface SleighState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  tilt: number;
  reloadCooldown: number;
  dashCooldown: number;
  dashActiveTimer: number;
  shieldCooldown: number;
  shieldActiveTimer: number;
  elfCooldown: number;
  rightSkillCooldown: number;
  invulnerableTimer: number;
  bobPhase: number;
}

export interface GiftEntity {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  rotation: number;
  angularVelocity: number;
  sprite: GiftSpriteKey;
  isFeverGift: boolean;
  ignoreWind: boolean;
  fromElf: boolean;
  active: boolean;
}

export interface ChimneySpec {
  offsetX: number;
  width: number;
  height: number;
  kind: ChimneyKind;
  smokePhase: number;
  isSmokingNow: boolean;
}

export interface HouseWithChimney {
  id: number;
  style: HouseStyle;
  x: number;
  width: number;
  bodyHeight: number;
  roofHeight: number;
  wallColor: string;
  roofColor: string;
  delivered: boolean;
  deliveryGlow: number;
  hasDecorTree: boolean;
  hasSnowman: boolean;
  chimney: ChimneySpec;
}

export interface CollectibleEntity {
  id: number;
  kind: CollectibleKind;
  x: number;
  y: number;
  baseY: number;
  radius: number;
  speedX: number;
  phase: number;
  active: boolean;
}

export interface HazardEntity {
  id: number;
  kind: HazardKind;
  behavior: HazardBehavior;
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseY: number;
  width: number;
  height: number;
  speedX: number;
  phase: number;
  patrolDir: 1 | -1;
  patrolBouncesLeft: number;
  swoopTriggered: boolean;
  shootCooldown: number;
  active: boolean;
}

export interface BossAirshipState {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  phaseTimer: number;
  dashTimer: number;
  fireCooldown: number;
  hitFlashTimer: number;
  patrolDirX: 1 | -1;
  patrolDirY: 1 | -1;
  enraged: boolean;
}

export interface HomingFirework {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  targetHazardId: number | null;
  color: string;
  active: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  decay: number;
  color: string;
  kind: 'spark' | 'smoke' | 'snowBurst';
}

export interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftFactor: number;
  alpha: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  subText?: string;
  color: string;
  alpha: number;
  scale: number;
}

export interface TutorialChecklist {
  moved: boolean;
  delivered: number;
  requiredDeliveries: number;
  dashed: boolean;
  shielded: boolean;
  summonedElf: boolean;
  usedRightSkill: boolean;
}

export interface GameStatsSummary {
  level: LevelConfig;
  nextLevel: LevelConfig | null;
  skin: SleighSkinConfig;
  cleared: boolean;
  starsEarned: number;
  newlyUnlockedSkins: SleighSkinConfig[];
  activeAffixes: EndlessAffixConfig[];
  scoreMultiplier: number;
  timeBonusScore: number;
  heartsBonusScore: number;
  score: number;
  highScore: number;
  isNewRecord: boolean;
  deliveredCount: number;
  targetDeliveries: number | null;
  bossDefeated: boolean;
  goldenCount: number;
  maxCombo: number;
  endReason: EndReason;
  rank: string;
  rankTitle: string;
}

export interface GameSnapshot {
  phase: GamePhase;
  level: LevelConfig;
  skin: SleighSkinConfig;
  activeAffixes: readonly EndlessAffixConfig[];
  scoreMultiplier: number;
  tutorial: TutorialChecklist | null;
  introBannerTimer: number;
  freezeTimer: number;
  worldWidth: number;
  worldHeight: number;
  groundY: number;
  elapsed: number;
  timeLeft: number;
  score: number;
  highScore: number;
  hearts: number;
  maxHearts: number;
  combo: number;
  maxCombo: number;
  deliveredCount: number;
  targetDeliveries: number | null;
  goldenCount: number;
  feverTimer: number;
  windX: number;
  scrollSpeed: number;
  screenShake: number;
  sleigh: SleighState;
  dashGhosts: readonly DashGhost[];
  elf: ElfHelperState;
  boss: BossAirshipState | null;
  rockets: readonly HomingFirework[];
  gifts: readonly GiftEntity[];
  houses: readonly HouseWithChimney[];
  groundProps: readonly GroundPropEntity[];
  townsfolk: readonly TownsfolkEntity[];
  collectibles: readonly CollectibleEntity[];
  hazards: readonly HazardEntity[];
  particles: readonly Particle[];
  snowflakes: readonly Snowflake[];
  floatingTexts: readonly FloatingText[];
}

export interface IGameAudio {
  readonly isMuted: boolean;
  unlock(): void;
  startBgm(): void;
  pauseBgm(): void;
  toggleMute(): boolean;
  playDrop(): void;
  playDash(): void;
  playShield(broken: boolean): void;
  playElfSummon(): void;
  playSignatureSkill(): void;
  playDeliver(combo: number, isGolden: boolean): void;
  playBossHit(defeated: boolean): void;
  playPickup(kind: CollectibleKind): void;
  playMiss(): void;
  playHit(): void;
  playGameEnd(victory: boolean): void;
}
