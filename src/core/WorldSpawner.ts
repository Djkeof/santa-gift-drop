import { HOUSE_PALETTES } from '../config/constants';
import type {
  BossAirshipState,
  ChimneyKind,
  CollectibleEntity,
  CollectibleKind,
  GroundPropEntity,
  GroundPropKind,
  HazardBehavior,
  HazardEntity,
  HazardKind,
  HouseStyle,
  HouseWithChimney,
  LevelConfig,
  Snowflake,
  TownsfolkEntity
} from '../types/game';

const COAT_COLORS = ['#DC2626', '#16A34A', '#2563EB', '#D97706', '#9333EA', '#E11D48', '#0D9488'];
const HAT_COLORS = ['#FFE066', '#FFFFFF', '#FF4D6D', '#38BDF8', '#4ADE80'];
const CHEER_EMOTES = ['🎁!', '❤️', '🎄', '♪', '✨'];

export class WorldSpawner {
  private nextId = 1;

  public reset(): void {
    this.nextId = 1;
  }

  public createInitialSnowflakes(width: number, height: number, count = 85): Snowflake[] {
    const flakes: Snowflake[] = [];
    for (let i = 0; i < count; i += 1) {
      flakes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 1.4 + Math.random() * 2.8,
        speedY: 26 + Math.random() * 54,
        driftFactor: 0.35 + Math.random() * 0.8,
        alpha: 0.35 + Math.random() * 0.6
      });
    }
    return flakes;
  }

  public spawnHouse(
    spawnX: number,
    level: LevelConfig,
    difficulty: number,
    isCompactViewport: boolean,
    extraSmokingBonus = 0,
    heightScale = 1
  ): HouseWithChimney {
    const stylePool =
      level.houseStyles.length > 0 ? level.houseStyles : ['cottage' as HouseStyle];
    // Pick uniformly across the level's diverse architecture pool (not mostly villas!)
    const style = stylePool[Math.floor(Math.random() * stylePool.length)];

    const palette = HOUSE_PALETTES[Math.floor(Math.random() * HOUSE_PALETTES.length)];
    const screenScale = isCompactViewport ? 0.84 : 1;

    let width = Math.round((130 + Math.random() * 54) * screenScale);
    let bodyHeight = Math.round(78 + Math.random() * 44);
    let roofHeight = Math.round(36 + Math.random() * 18);
    let wallColor: string = palette.wall;
    let roofColor: string = palette.roof;

    if (style === 'gingerbread') {
      width = Math.round(142 * screenScale);
      bodyHeight = 84;
      roofHeight = 40;
      wallColor = '#9A4E22';
      roofColor = '#D94862';
    } else if (style === 'clocktower') {
      width = Math.round(112 * screenScale);
      bodyHeight = 142;
      roofHeight = 52;
      wallColor = '#313B5E';
      roofColor = '#51608F';
    } else if (style === 'plazaTree') {
      width = Math.round(154 * screenScale);
      bodyHeight = 54;
      roofHeight = 88;
      wallColor = '#1E3A5F';
      roofColor = '#15803D';
    } else if (style === 'apartment') {
      const floors = Math.random() < 0.5 ? 3 : 4;
      width = Math.round((148 + Math.random() * 34) * screenScale);
      bodyHeight = floors === 4 ? 156 : 128;
      roofHeight = 14;
      wallColor = floors === 4 ? '#334155' : '#4B384C';
      roofColor = '#1E293B';
    } else if (style === 'bakeryShop') {
      width = Math.round(166 * screenScale);
      bodyHeight = 96;
      roofHeight = 16;
      wallColor = '#6B2D38';
      roofColor = '#8F3D4B';
    } else if (style === 'cathedral') {
      width = Math.round(176 * screenScale);
      bodyHeight = 118;
      roofHeight = 64;
      wallColor = '#3B425E';
      roofColor = '#58628A';
    } else if (style === 'toyFactory') {
      width = Math.round(172 * screenScale);
      bodyHeight = 104;
      roofHeight = 32;
      wallColor = '#2A4A43';
      roofColor = '#B93738';
    }

    const roll = Math.random();
    const goldenChance = Math.min(0.46, level.chimney.goldenChance + difficulty * 0.05);
    const baseSmoke = level.chimney.smokingChance + extraSmokingBonus;
    const smokingChance =
      baseSmoke > 0 ? Math.min(0.65, baseSmoke + difficulty * 0.08) : 0;

    let chimneyKind: ChimneyKind = 'normal';
    if (style === 'plazaTree' || style === 'cathedral') {
      chimneyKind = Math.random() < 0.7 ? 'golden' : 'normal';
    } else if (roll < goldenChance) {
      chimneyKind = 'golden';
    } else if (roll < goldenChance + smokingChance) {
      chimneyKind = 'smoking';
    }

    const baseChimneyW =
      style === 'plazaTree'
        ? 56
        : style === 'clocktower'
          ? 36
          : chimneyKind === 'golden'
            ? 40
            : 44;

    const chimneyWidth = Math.round(
      baseChimneyW * screenScale * level.chimney.widthScale + 3
    );
    const chimneyHeight =
      style === 'plazaTree'
        ? 18
        : style === 'toyFactory'
          ? 38
          : Math.round(26 + Math.random() * 12);

    let offsetX: number;
    if (style === 'clocktower' || style === 'plazaTree' || style === 'cathedral') {
      offsetX = Math.round((width - chimneyWidth) * 0.5);
    } else if (style === 'toyFactory') {
      offsetX = Math.round(width * 0.72 - chimneyWidth * 0.5);
    } else {
      const margin = Math.max(16, chimneyWidth * 0.4);
      const usableSpan = Math.max(10, width - margin * 2 - chimneyWidth);
      offsetX = Math.round(margin + Math.random() * usableSpan);
    }

    return {
      id: this.nextId++,
      style,
      x: spawnX,
      width,
      bodyHeight: Math.round(bodyHeight * heightScale),
      roofHeight: Math.round(roofHeight * heightScale),
      wallColor,
      roofColor,
      delivered: false,
      deliveryGlow: 0,
      hasDecorTree: (style === 'cottage' || style === 'apartment') && Math.random() < 0.48,
      hasSnowman: style !== 'plazaTree' && Math.random() < 0.3,
      chimney: {
        offsetX,
        width: chimneyWidth,
        height: chimneyHeight,
        kind: chimneyKind,
        smokePhase: Math.random() * Math.PI * 2,
        isSmokingNow: false
      }
    };
  }

  public spawnGroundProp(spawnX: number): GroundPropEntity {
    const roll = Math.random();
    let kind: GroundPropKind = 'lampPost';
    let width = 18;
    let height = 56;
    let speedOffset = 0;

    if (roll < 0.34) {
      kind = 'lampPost';
      width = 18;
      height = 56;
    } else if (roll < 0.58) {
      kind = 'marketStall';
      width = 68;
      height = 50;
    } else if (roll < 0.74) {
      kind = 'bench';
      width = 40;
      height = 20;
    } else if (roll < 0.89) {
      kind = 'postbox';
      width = 18;
      height = 30;
    } else {
      kind = 'festiveTram';
      width = 96;
      height = 46;
      speedOffset = Math.random() < 0.5 ? -42 : 46;
    }

    return {
      id: this.nextId++,
      kind,
      x: spawnX,
      width,
      height,
      speedOffset,
      variant: Math.floor(Math.random() * 3)
    };
  }

  public spawnTownsfolk(spawnX: number): TownsfolkEntity {
    const isKid = Math.random() < 0.35;
    return {
      id: this.nextId++,
      x: spawnX,
      walkSpeed: (Math.random() < 0.5 ? -1 : 1) * (14 + Math.random() * 22),
      walkPhase: Math.random() * Math.PI * 2,
      scale: isKid ? 0.76 : 0.96 + Math.random() * 0.14,
      coatColor: COAT_COLORS[Math.floor(Math.random() * COAT_COLORS.length)],
      hatColor: HAT_COLORS[Math.floor(Math.random() * HAT_COLORS.length)],
      hasLantern: !isKid && Math.random() < 0.38,
      cheerTimer: 0,
      emote: CHEER_EMOTES[Math.floor(Math.random() * CHEER_EMOTES.length)]
    };
  }

  public spawnCollectible(
    worldWidth: number,
    worldHeight: number,
    needsHeart: boolean
  ): CollectibleEntity {
    const roll = Math.random();
    let kind: CollectibleKind = 'cookie';
    if (needsHeart && roll < 0.32) {
      kind = 'heart';
    } else if (roll < 0.54) {
      kind = 'star';
    } else {
      kind = 'cookie';
    }

    const minY = 72;
    const maxY = Math.max(140, worldHeight * 0.46);
    const baseY = minY + Math.random() * (maxY - minY);

    return {
      id: this.nextId++,
      kind,
      x: worldWidth + 45,
      y: baseY,
      baseY,
      radius: 20,
      speedX: 120 + Math.random() * 55,
      phase: Math.random() * Math.PI * 2,
      active: true
    };
  }

  public spawnHazard(
    worldWidth: number,
    worldHeight: number,
    level: LevelConfig,
    difficulty: number
  ): HazardEntity {
    const pool = level.hazards.pool.length > 0 ? level.hazards.pool : ['owl' as HazardKind];
    const kind = pool[Math.floor(Math.random() * pool.length)];

    const minY = 76;
    const maxY = Math.max(175, worldHeight * 0.54);
    const baseY = minY + Math.random() * (maxY - minY);

    let width = 48;
    let height = 46;
    let baseSpeed = 185;
    let behavior: HazardBehavior = 'swoop';

    if (kind === 'snowCloud') {
      width = 66;
      height = 50;
      baseSpeed = 148;
      behavior = Math.random() < level.hazards.patrolRatio ? 'patrol' : 'zigzag';
    } else if (kind === 'goblinGlider') {
      width = 64;
      height = 52;
      baseSpeed = 195;
      behavior = 'giftHunter';
    } else if (kind === 'yetiBalloon') {
      width = 58;
      height = 64;
      baseSpeed = 142;
      behavior = 'bouncer';
    } else if (kind === 'iceBat') {
      width = 54;
      height = 34;
      baseSpeed = 230;
      behavior = 'batDart';
    } else {
      behavior = Math.random() < level.hazards.patrolRatio * 0.6 ? 'patrol' : 'swoop';
    }

    const speedX =
      baseSpeed +
      level.hazards.speedBonus +
      difficulty * 65 +
      Math.random() * 35;

    const isPatrolLike = behavior === 'patrol' || behavior === 'bouncer';

    return {
      id: this.nextId++,
      kind,
      behavior,
      x: worldWidth + 70,
      y: baseY,
      vx: -speedX,
      vy: 0,
      baseY,
      width,
      height,
      speedX,
      phase: Math.random() * Math.PI * 2,
      patrolDir: -1,
      patrolBouncesLeft: isPatrolLike ? 2 + (Math.random() < 0.4 ? 1 : 0) : 0,
      swoopTriggered: false,
      shootCooldown: 1.5 + Math.random() * 1.0,
      active: true
    };
  }

  public spawnFrostOrb(x: number, y: number, vx: number, vy: number): HazardEntity {
    return {
      id: this.nextId++,
      kind: 'frostOrb',
      behavior: 'orb',
      x,
      y,
      vx,
      vy,
      baseY: y,
      width: 30,
      height: 30,
      speedX: Math.hypot(vx, vy),
      phase: 0,
      patrolDir: -1,
      patrolBouncesLeft: 0,
      swoopTriggered: false,
      shootCooldown: 99,
      active: true
    };
  }

  public spawnBossAirship(
    worldWidth: number,
    worldHeight: number,
    maxHp: number
  ): BossAirshipState {
    const isNarrow = worldWidth < 540;
    const scale = isNarrow ? 0.78 : 1;
    return {
      active: true,
      x: worldWidth + 130,
      y: Math.max(170, worldHeight * 0.36),
      vx: -180,
      vy: 0,
      width: Math.round(176 * scale),
      height: Math.round(104 * scale),
      hp: maxHp,
      maxHp,
      phaseTimer: 0,
      dashTimer: 0,
      fireCooldown: 2.0,
      hitFlashTimer: 0,
      patrolDirX: -1,
      patrolDirY: 1,
      enraged: false
    };
  }
}
