import {
  computeAffixMultiplier,
  resolveAffixes
} from '../config/affixes';
import {
  evaluateRank,
  GAME_CONFIG,
  GIFT_SPRITE_POOL,
  STORAGE_HIGH_SCORE_KEY
} from '../config/constants';
import { getLevelById, getNextCampaignLevel } from '../config/levels';
import type {
  BossAirshipState,
  CollectibleEntity,
  DashGhost,
  ElfHelperState,
  EndlessAffixConfig,
  EndlessAffixId,
  EndReason,
  FloatingText,
  GamePhase,
  GameSnapshot,
  GameStatsSummary,
  GiftEntity,
  GroundPropEntity,
  HazardEntity,
  HomingFirework,
  HouseWithChimney,
  IGameAudio,
  LevelConfig,
  Particle,
  SleighSkinConfig,
  SleighSkinId,
  SleighState,
  Snowflake,
  TownsfolkEntity,
  TutorialChecklist,
  Vector2
} from '../types/game';
import { updateBossAirshipAI, updateHazardAI } from './EnemyAI';
import { LevelProgressStore } from './LevelProgressStore';
import { WorldSpawner } from './WorldSpawner';

export interface PlayerControlInput {
  moveX: number;
  moveY: number;
  dropRequested: boolean;
  dashRequested: boolean;
  shieldRequested: boolean;
  elfRequested: boolean;
  rightSkillRequested: boolean;
  pointerTargetX?: number | null;
  pointerTargetY?: number | null;
}

export class GameEngine {
  private readonly spawner = new WorldSpawner();
  private readonly progressStore: LevelProgressStore;
  private readonly audio: IGameAudio;
  private readonly onGameEnd?: (summary: GameStatsSummary) => void;

  private currentLevel: LevelConfig;
  private currentSkin: SleighSkinConfig;
  private activeAffixes: EndlessAffixConfig[] = [];
  private affixSet = new Set<EndlessAffixId>();
  private scoreMultiplier = 1.0;
  private tutorial: TutorialChecklist | null = null;

  private phase: GamePhase = 'loading';
  private introBannerTimer = 0;
  private freezeTimer = 0;

  private worldWidth = 960;
  private worldHeight = 600;
  private groundY = 534;

  private elapsed = 0;
  private timeLeft: number = GAME_CONFIG.initialDurationSec;
  private score = 0;
  private highScore = 0;
  private isNewRecord = false;
  private hearts = 3;
  private readonly maxHearts = GAME_CONFIG.maxHearts;
  private combo = 0;
  private maxCombo = 0;
  private deliveredCount = 0;
  private goldenCount = 0;
  private feverTimer = 0;
  private windX = 0;
  private windTargetX = 0;
  private windChangeTimer = 4;
  private scrollSpeed: number = GAME_CONFIG.baseScrollSpeed;
  private screenShake = 0;
  private nextGiftId = 1;
  private nextRocketId = 1;
  private giftColorIndex = 0;

  private collectibleTimer = 4.2;
  private hazardTimer = 4.0;

  private sleigh: SleighState = {
    x: 180,
    y: 110,
    vx: 0,
    vy: 0,
    width: GAME_CONFIG.sleighWidth,
    height: GAME_CONFIG.sleighHeight,
    tilt: 0,
    reloadCooldown: 0,
    dashCooldown: 0,
    dashActiveTimer: 0,
    shieldCooldown: 0,
    shieldActiveTimer: 0,
    elfCooldown: 0,
    rightSkillCooldown: 0,
    invulnerableTimer: 0,
    bobPhase: 0
  };

  private elf: ElfHelperState = {
    active: false,
    timer: 0,
    maxTimer: GAME_CONFIG.elfDurationSec,
    x: 0,
    y: 0,
    bobPhase: 0,
    actionCooldown: 0
  };

  private dashGhosts: DashGhost[] = [];
  private boss: BossAirshipState | null = null;
  private rockets: HomingFirework[] = [];
  private gifts: GiftEntity[] = [];
  private houses: HouseWithChimney[] = [];
  private groundProps: GroundPropEntity[] = [];
  private townsfolk: TownsfolkEntity[] = [];
  private collectibles: CollectibleEntity[] = [];
  private hazards: HazardEntity[] = [];
  private particles: Particle[] = [];
  private snowflakes: Snowflake[] = [];
  private floatingTexts: FloatingText[] = [];

  constructor(
    audio: IGameAudio,
    progressStore: LevelProgressStore,
    onGameEnd?: (summary: GameStatsSummary) => void
  ) {
    this.audio = audio;
    this.progressStore = progressStore;
    this.onGameEnd = onGameEnd;
    this.highScore = this.loadHighScore();
    this.currentLevel = getLevelById(this.progressStore.getRecommendedLevelId());
    this.currentSkin = this.progressStore.getSelectedSkin();
  }

  public getProgressStore(): LevelProgressStore {
    return this.progressStore;
  }

  public getCurrentLevel(): LevelConfig {
    return this.currentLevel;
  }

  public getCurrentSkin(): SleighSkinConfig {
    return this.currentSkin;
  }

  public selectSkin(skinId: SleighSkinId): SleighSkinConfig {
    this.currentSkin = this.progressStore.selectSkin(skinId);
    return this.currentSkin;
  }

  public redeemCheatCode(rawCode: string): { success: boolean; message: string } {
    const result = this.progressStore.redeemCheatCode(rawCode);
    if (result.success) {
      this.audio.unlock();
      this.audio.playElfSummon();
    }
    return result;
  }

  public selectLevel(levelId: string): LevelConfig {
    this.currentLevel = getLevelById(levelId);
    if (this.phase === 'menu' || this.phase === 'ended') {
      this.resetWorldEntities();
    }
    return this.currentLevel;
  }

  public setViewport(width: number, height: number): void {
    const prevWidth = this.worldWidth;
    this.worldWidth = Math.max(320, width);
    this.worldHeight = Math.max(300, height);
    const groundRatio = this.worldHeight < 460 ? 0.095 : GAME_CONFIG.groundHeightRatio;
    this.groundY = Math.round(this.worldHeight * (1 - groundRatio));

    const isCompact = this.worldWidth < 540 || this.worldHeight < 460;
    const scale = isCompact ? 0.78 : 1;
    this.sleigh.width = Math.round(GAME_CONFIG.sleighWidth * scale);
    this.sleigh.height = Math.round(GAME_CONFIG.sleighHeight * scale);

    if (this.snowflakes.length === 0 || Math.abs(this.worldWidth - prevWidth) > 140) {
      const count = isCompact ? 56 : 95;
      this.snowflakes = this.spawner.createInitialSnowflakes(
        this.worldWidth,
        this.worldHeight,
        count
      );
    }

    this.clampSleighBounds();
  }

  public getPhase(): GamePhase {
    return this.phase;
  }

  public prepareMenuScene(): void {
    this.resetWorldEntities();
    this.phase = 'menu';
  }

  public returnToMenu(): void {
    this.audio.pauseBgm();
    this.currentSkin = this.progressStore.getSelectedSkin();
    this.resetWorldEntities();
    this.phase = 'menu';
  }

  public resetAllProgress(): void {
    this.progressStore.resetAll();
    this.highScore = 0;
    this.score = 0;
    this.isNewRecord = false;
    this.activeAffixes = [];
    this.affixSet.clear();
    this.scoreMultiplier = 1.0;
    try {
      window.localStorage.removeItem(STORAGE_HIGH_SCORE_KEY);
    } catch {
      // Ignore storage errors
    }
    this.currentSkin = this.progressStore.getSelectedSkin();
    this.currentLevel = getLevelById(this.progressStore.getRecommendedLevelId());
    this.resetWorldEntities();
    this.phase = 'menu';
  }

  public startNewGame(levelId?: string): void {
    if (levelId) {
      this.currentLevel = getLevelById(levelId);
    }
    this.currentSkin = this.progressStore.getSelectedSkin();

    const lvl = this.currentLevel;
    const isEndless = lvl.id === 'endless';
    this.activeAffixes = isEndless
      ? resolveAffixes(this.progressStore.getSelectedAffixes())
      : [];
    this.affixSet = new Set(this.activeAffixes.map((a) => a.id));
    this.scoreMultiplier =
      Math.round(
        computeAffixMultiplier(this.activeAffixes) *
          this.currentSkin.scoreBonusMultiplier *
          100
      ) / 100;

    this.tutorial = lvl.isTutorial
      ? {
          moved: false,
          delivered: 0,
          requiredDeliveries: 2,
          dashed: false,
          shielded: false,
          summonedElf: false,
          usedRightSkill: false
        }
      : null;

    this.resetWorldEntities();
    this.elapsed = 0;
    this.introBannerTimer = 2.6;
    this.freezeTimer = 0;
    this.timeLeft = lvl.durationSec;
    this.score = 0;
    this.isNewRecord = false;
    this.hearts = this.affixSet.has('glassCannon')
      ? 1
      : Math.min(this.maxHearts, lvl.initialHearts + this.currentSkin.bonusHearts);
    this.combo = 0;
    this.maxCombo = 0;
    this.deliveredCount = 0;
    this.goldenCount = 0;
    this.feverTimer = this.affixSet.has('eternalFever') ? 999 : 0;

    const windMult = this.affixSet.has('gale') ? 1.85 : 1;
    const initialWindSign = Math.random() < 0.5 ? 1 : -1;
    this.windX = initialWindSign * lvl.wind.minAbs * windMult;
    this.windTargetX =
      initialWindSign *
      (lvl.wind.minAbs + (lvl.wind.maxAbs - lvl.wind.minAbs) * 0.5) *
      windMult;
    this.windChangeTimer =
      lvl.wind.changeIntervalSec * (this.affixSet.has('gale') ? 0.65 : 1);

    this.scrollSpeed = lvl.scrollSpeed.start;
    this.screenShake = 0;
    this.collectibleTimer = 3.6;
    this.hazardTimer = lvl.hazards.enabled ? Math.max(1.5, lvl.hazards.minInterval) : 99;

    if (lvl.bossMaxHp !== null) {
      this.boss = this.spawner.spawnBossAirship(
        this.worldWidth,
        this.worldHeight,
        lvl.bossMaxHp
      );
    } else {
      this.boss = null;
    }

    this.audio.unlock();
    this.audio.startBgm();
    this.phase = 'playing';
  }

  public togglePause(): GamePhase {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.audio.pauseBgm();
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.audio.startBgm();
    }
    return this.phase;
  }

  public update(rawDt: number, input: PlayerControlInput): void {
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    this.updateSnowflakes(dt);

    if (this.phase === 'menu' || this.phase === 'loading') {
      this.sleigh.bobPhase += dt * 2.4;
      this.scrollMenuPreview(dt);
      return;
    }

    if (this.phase !== 'playing') {
      return;
    }

    this.elapsed += dt;
    if (this.introBannerTimer > 0) {
      this.introBannerTimer = Math.max(0, this.introBannerTimer - dt);
    }
    if (this.freezeTimer > 0) {
      this.freezeTimer = Math.max(0, this.freezeTimer - dt);
    }
    if (!this.currentLevel.isTutorial) {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
    }
    if (this.affixSet.has('eternalFever')) {
      this.feverTimer = 99;
    } else if (this.feverTimer > 0) {
      this.feverTimer = Math.max(0, this.feverTimer - dt);
    }
    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - dt * 22);
    }

    const lvl = this.currentLevel;
    const rampDuration = lvl.stageNumber !== null ? lvl.durationSec : 90;
    const difficulty = Math.min(1, this.elapsed / rampDuration);
    const mobileSpeedFactor = this.worldWidth < 540 ? 0.88 : 1;
    const affixSpeedMult = this.affixSet.has('rapidSkills') ? 1.2 : 1.0;
    this.scrollSpeed =
      (lvl.scrollSpeed.start +
        (lvl.scrollSpeed.end - lvl.scrollSpeed.start) * difficulty) *
      mobileSpeedFactor *
      affixSpeedMult;

    this.updateWind(dt, difficulty);
    this.updateSleigh(dt, input);

    // Process 4 Active Skills + Basic Gift Drop
    if (input.dashRequested && this.sleigh.dashCooldown <= 0) {
      this.triggerDash(input.moveX, input.moveY);
    }
    if (input.shieldRequested && this.sleigh.shieldCooldown <= 0) {
      this.triggerShield();
    }
    if (input.elfRequested && this.sleigh.elfCooldown <= 0) {
      this.triggerSummonElf();
    }
    if (input.rightSkillRequested && this.sleigh.rightSkillCooldown <= 0) {
      this.triggerRightClickSkill();
    } else if (input.dropRequested && this.sleigh.reloadCooldown <= 0) {
      this.dropGift();
    }

    this.updateElfHelper(dt);
    this.updateHouses(dt, difficulty);
    this.updateStreetLife(dt, this.scrollSpeed);
    this.updateCollectibles(dt);
    this.updateBoss(dt);
    this.updateHazards(dt, difficulty);
    this.updateRockets(dt);
    this.updateGifts(dt);
    this.updateDashGhosts(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    if (this.phase !== 'playing') {
      return;
    }

    if (this.tutorial && this.isTutorialFinished(this.tutorial)) {
      this.finishGame('tutorial-complete');
      return;
    }

    if (this.hearts <= 0) {
      this.finishGame('no-hearts');
      return;
    }

    if (this.timeLeft <= 0 && !this.currentLevel.isTutorial) {
      const isObjectiveStage =
        lvl.targetDeliveries !== null || lvl.bossMaxHp !== null;
      this.finishGame(isObjectiveStage ? 'time-up' : 'dawn');
    }
  }

  public computeTrajectoryPreview(steps = 11, stepDt = 0.065): Vector2[] {
    const points: Vector2[] = [];
    let x = this.sleigh.x + this.sleigh.width * 0.44;
    let y = this.sleigh.y + this.sleigh.height * 0.86;
    let vx =
      GAME_CONFIG.giftBaseForwardVx +
      this.sleigh.vx * GAME_CONFIG.giftInheritVelFactor;
    let vy = Math.max(25, this.sleigh.vy * 0.25 + 35);

    for (let i = 0; i < steps; i += 1) {
      points.push({ x, y });
      vx += this.windX * 1.45 * stepDt;
      vy += GAME_CONFIG.gravity * stepDt;
      x += vx * stepDt;
      y += vy * stepDt;
      if (y > this.groundY) break;
    }
    return points;
  }

  public getChimneyWorldRect(house: HouseWithChimney): {
    x: number;
    y: number;
    width: number;
    height: number;
  } {
    const roofBaseY = this.groundY - house.bodyHeight;
    if (house.style === 'plazaTree') {
      return {
        x: house.x + house.chimney.offsetX,
        y: this.groundY - 56,
        width: house.chimney.width,
        height: 44
      };
    }
    if (
      house.style === 'apartment' ||
      house.style === 'bakeryShop' ||
      house.style === 'toyFactory'
    ) {
      const flatTopY = roofBaseY - house.roofHeight;
      return {
        x: house.x + house.chimney.offsetX,
        y: flatTopY - house.chimney.height,
        width: house.chimney.width,
        height: house.chimney.height + 16
      };
    }
    const centerRatio =
      (house.chimney.offsetX + house.chimney.width * 0.5) / house.width;
    const distFromCenter = Math.abs(centerRatio - 0.5) * 2;
    const roofSurfaceY = roofBaseY - house.roofHeight * (1 - distFromCenter * 0.72);
    return {
      x: house.x + house.chimney.offsetX,
      y: roofSurfaceY - house.chimney.height,
      width: house.chimney.width,
      height: house.chimney.height + 16
    };
  }

  public getSnapshot(): GameSnapshot {
    return {
      phase: this.phase,
      level: this.currentLevel,
      skin: this.currentSkin,
      activeAffixes: this.activeAffixes,
      scoreMultiplier: this.scoreMultiplier,
      tutorial: this.tutorial,
      introBannerTimer: this.introBannerTimer,
      freezeTimer: this.freezeTimer,
      worldWidth: this.worldWidth,
      worldHeight: this.worldHeight,
      groundY: this.groundY,
      elapsed: this.elapsed,
      timeLeft: this.timeLeft,
      score: this.score,
      highScore: this.highScore,
      hearts: this.hearts,
      maxHearts: this.maxHearts,
      combo: this.combo,
      maxCombo: this.maxCombo,
      deliveredCount: this.deliveredCount,
      targetDeliveries: this.currentLevel.targetDeliveries,
      goldenCount: this.goldenCount,
      feverTimer: this.feverTimer,
      windX: this.windX,
      scrollSpeed: this.scrollSpeed,
      screenShake: this.screenShake,
      sleigh: this.sleigh,
      dashGhosts: this.dashGhosts,
      elf: this.elf,
      boss: this.boss,
      rockets: this.rockets,
      gifts: this.gifts,
      houses: this.houses,
      groundProps: this.groundProps,
      townsfolk: this.townsfolk,
      collectibles: this.collectibles,
      hazards: this.hazards,
      particles: this.particles,
      snowflakes: this.snowflakes,
      floatingTexts: this.floatingTexts
    };
  }

  private getCooldownFactor(): number {
    if (this.currentLevel.isTutorial) return 0.35;
    if (this.affixSet.has('rapidSkills')) return 0.5;
    return 1.0;
  }

  private isTutorialFinished(t: TutorialChecklist): boolean {
    return (
      t.moved &&
      t.delivered >= t.requiredDeliveries &&
      t.dashed &&
      t.shielded &&
      t.summonedElf &&
      t.usedRightSkill
    );
  }

  private resetWorldEntities(): void {
    this.spawner.reset();
    this.boss = null;
    this.rockets = [];
    this.gifts = [];
    this.houses = [];
    this.groundProps = [];
    this.townsfolk = [];
    this.collectibles = [];
    this.hazards = [];
    this.particles = [];
    this.floatingTexts = [];
    this.dashGhosts = [];

    this.elf = {
      active: false,
      timer: 0,
      maxTimer: GAME_CONFIG.elfDurationSec + this.currentSkin.elfBonusDurationSec,
      x: 0,
      y: 0,
      bobPhase: 0,
      actionCooldown: 0
    };

    this.sleigh.x = Math.round(Math.min(200, this.worldWidth * 0.18));
    this.sleigh.y = Math.round(Math.max(64, this.worldHeight * 0.14));
    this.sleigh.vx = 0;
    this.sleigh.vy = 0;
    this.sleigh.tilt = 0;
    this.sleigh.reloadCooldown = 0;
    this.sleigh.dashCooldown = 0;
    this.sleigh.dashActiveTimer = 0;
    this.sleigh.shieldCooldown = 0;
    this.sleigh.shieldActiveTimer = 0;
    this.sleigh.elfCooldown = 0;
    this.sleigh.rightSkillCooldown = 0;
    this.sleigh.invulnerableTimer = 0;
    this.sleigh.bobPhase = 0;

    const isCompact = this.worldWidth < 540 || this.worldHeight < 460;
    const heightScale = this.worldHeight < 460 ? 0.68 : 1;
    let cursorX = Math.round(this.worldWidth * 0.35);
    while (cursorX < this.worldWidth + 320) {
      const house = this.spawner.spawnHouse(
        cursorX,
        this.currentLevel,
        0,
        isCompact,
        this.affixSet.has('smokyTown') ? 0.35 : 0,
        heightScale
      );
      this.houses.push(house);
      cursorX += house.width + Math.round(52 + Math.random() * 76);
    }

    // Populate lively snowy avenue props (lamps, market stalls, benches, trams) & festive crowds
    let propX = 40;
    while (propX < this.worldWidth + 240) {
      const prop = this.spawner.spawnGroundProp(propX);
      this.groundProps.push(prop);
      propX += prop.width + Math.round(85 + Math.random() * 125);
    }

    let folkX = 35;
    while (folkX < this.worldWidth + 220) {
      this.townsfolk.push(this.spawner.spawnTownsfolk(folkX));
      folkX += Math.round(55 + Math.random() * 95);
    }
  }

  private scrollMenuPreview(dt: number): void {
    const previewSpeed = 60;
    const isNarrow = this.worldWidth < 540;
    for (const house of this.houses) {
      house.x -= previewSpeed * dt;
    }
    this.houses = this.houses.filter((h) => h.x + h.width > -80);
    this.ensureHousesPopulated(0, isNarrow);
    this.updateStreetLife(dt, previewSpeed);
  }

  private updateStreetLife(dt: number, baseScrollSpeed: number): void {
    for (const prop of this.groundProps) {
      prop.x -= (baseScrollSpeed + prop.speedOffset) * dt;
    }
    this.groundProps = this.groundProps.filter(
      (p) => p.x + p.width > -140 && p.x < this.worldWidth + 320
    );

    let rightmostProp = 100;
    for (const p of this.groundProps) {
      rightmostProp = Math.max(rightmostProp, p.x + p.width);
    }
    while (rightmostProp < this.worldWidth + 220) {
      const gap = Math.round(82 + Math.random() * 130);
      const nextProp = this.spawner.spawnGroundProp(rightmostProp + gap);
      this.groundProps.push(nextProp);
      rightmostProp = nextProp.x + nextProp.width;
    }

    for (const person of this.townsfolk) {
      person.x += (person.walkSpeed - baseScrollSpeed) * dt;
      person.walkPhase += dt * (person.cheerTimer > 0 ? 11 : 6.2);
      if (person.cheerTimer > 0) {
        person.cheerTimer = Math.max(0, person.cheerTimer - dt);
      }
    }
    this.townsfolk = this.townsfolk.filter(
      (p) => p.x > -70 && p.x < this.worldWidth + 260
    );

    let rightmostFolk = 90;
    for (const p of this.townsfolk) {
      rightmostFolk = Math.max(rightmostFolk, p.x);
    }
    const maxCrowd = this.worldWidth < 540 ? 11 : 18;
    while (rightmostFolk < this.worldWidth + 180 && this.townsfolk.length < maxCrowd) {
      const gap = Math.round(52 + Math.random() * 98);
      const nextPerson = this.spawner.spawnTownsfolk(rightmostFolk + gap);
      this.townsfolk.push(nextPerson);
      rightmostFolk = nextPerson.x;
    }
  }

  private updateWind(dt: number, difficulty: number): void {
    const { minAbs, maxAbs, changeIntervalSec } = this.currentLevel.wind;
    const galeMult = this.affixSet.has('gale') ? 1.85 : 1.0;

    this.windChangeTimer -= dt;
    if (this.windChangeTimer <= 0) {
      this.windChangeTimer =
        (changeIntervalSec + Math.random() * 2.0) *
        (this.affixSet.has('gale') ? 0.6 : 1.0);
      const currentCap = (minAbs + (maxAbs - minAbs) * (0.45 + 0.55 * difficulty)) * galeMult;
      const minW = minAbs * galeMult;
      const magnitude = minW + Math.random() * Math.max(0, currentCap - minW);
      const dir = Math.random() < 0.5 ? -1 : 1;
      this.windTargetX = dir * magnitude;
    }
    this.windX += (this.windTargetX - this.windX) * Math.min(1, dt * 1.45);
  }

  private updateSleigh(dt: number, input: PlayerControlInput): void {
    const speedMult = this.currentSkin.speedMultiplier;
    this.sleigh.bobPhase += dt * 3.5;

    if (this.sleigh.reloadCooldown > 0) {
      this.sleigh.reloadCooldown = Math.max(0, this.sleigh.reloadCooldown - dt);
    }
    if (this.sleigh.dashCooldown > 0) {
      this.sleigh.dashCooldown = Math.max(0, this.sleigh.dashCooldown - dt);
    }
    if (this.sleigh.dashActiveTimer > 0) {
      this.sleigh.dashActiveTimer = Math.max(0, this.sleigh.dashActiveTimer - dt);
      if (Math.random() < 0.85) {
        this.dashGhosts.push({
          x: this.sleigh.x,
          y: this.sleigh.y,
          tilt: this.sleigh.tilt,
          alpha: 0.65
        });
      }
    }
    if (this.sleigh.shieldCooldown > 0) {
      this.sleigh.shieldCooldown = Math.max(0, this.sleigh.shieldCooldown - dt);
    }
    if (this.sleigh.shieldActiveTimer > 0) {
      this.sleigh.shieldActiveTimer = Math.max(0, this.sleigh.shieldActiveTimer - dt);
    }
    if (this.sleigh.elfCooldown > 0) {
      this.sleigh.elfCooldown = Math.max(0, this.sleigh.elfCooldown - dt);
    }
    if (this.sleigh.rightSkillCooldown > 0) {
      this.sleigh.rightSkillCooldown = Math.max(0, this.sleigh.rightSkillCooldown - dt);
    }
    if (this.sleigh.invulnerableTimer > 0) {
      this.sleigh.invulnerableTimer = Math.max(0, this.sleigh.invulnerableTimer - dt);
    }

    let moveX = input.moveX;
    let moveY = input.moveY;

    if (
      input.pointerTargetX !== null &&
      input.pointerTargetX !== undefined &&
      input.pointerTargetY !== null &&
      input.pointerTargetY !== undefined
    ) {
      const centerX = this.sleigh.x + this.sleigh.width * 0.5;
      const centerY = this.sleigh.y + this.sleigh.height * 0.5;
      const dx = input.pointerTargetX - centerX;
      const dy = input.pointerTargetY - centerY;
      if (Math.abs(dx) > 8) moveX = Math.max(-1, Math.min(1, dx / 72));
      if (Math.abs(dy) > 8) moveY = Math.max(-1, Math.min(1, dy / 62));
    }

    if (this.tutorial && !this.tutorial.moved && (Math.abs(moveX) > 0.2 || Math.abs(moveY) > 0.2)) {
      this.tutorial.moved = true;
      this.addFloatingText(
        this.sleigh.x + this.sleigh.width * 0.5,
        this.sleigh.y - 10,
        '✅ 完成：自由飞行移动!',
        undefined,
        '#86EFAC',
        1.05
      );
    }

    const accel = GAME_CONFIG.sleighAccel * speedMult;
    const isDashing = this.sleigh.dashActiveTimer > 0;
    const maxVx = (isDashing ? GAME_CONFIG.dashImpulseSpeed : GAME_CONFIG.sleighMaxSpeedX) * speedMult;
    const maxVy = (isDashing ? GAME_CONFIG.dashImpulseSpeed * 0.8 : GAME_CONFIG.sleighMaxSpeedY) * speedMult;

    if (!isDashing) {
      if (Math.abs(moveX) > 0.01) {
        this.sleigh.vx += moveX * accel * dt;
      } else {
        this.sleigh.vx -= this.sleigh.vx * Math.min(1, GAME_CONFIG.sleighFriction * dt);
      }

      if (Math.abs(moveY) > 0.01) {
        this.sleigh.vy += moveY * accel * 0.82 * dt;
      } else {
        this.sleigh.vy -= this.sleigh.vy * Math.min(1, GAME_CONFIG.sleighFriction * dt);
      }
    } else {
      this.sleigh.vx *= 0.94;
      this.sleigh.vy *= 0.94;
    }

    this.sleigh.vx = Math.max(-maxVx, Math.min(maxVx, this.sleigh.vx));
    this.sleigh.vy = Math.max(-maxVy, Math.min(maxVy, this.sleigh.vy));

    this.sleigh.x += this.sleigh.vx * dt;
    this.sleigh.y += this.sleigh.vy * dt;
    this.clampSleighBounds();

    const targetTilt =
      (this.sleigh.vx / (GAME_CONFIG.sleighMaxSpeedX * speedMult)) * 0.11 +
      (this.sleigh.vy / (GAME_CONFIG.sleighMaxSpeedY * speedMult)) * 0.08;
    this.sleigh.tilt += (Math.max(-0.26, Math.min(0.26, targetTilt)) - this.sleigh.tilt) * Math.min(1, dt * 10);

    if (Math.random() < (this.feverTimer > 0 || isDashing ? 0.9 : 0.42)) {
      this.particles.push({
        x: this.sleigh.x + 14,
        y: this.sleigh.y + this.sleigh.height * 0.72 + (Math.random() - 0.5) * 10,
        vx: -62 - Math.random() * 52,
        vy: (Math.random() - 0.5) * 24,
        size: isDashing ? 4.2 : this.feverTimer > 0 ? 3.5 : 2.2,
        alpha: 0.92,
        decay: 1.5,
        color: isDashing ? '#67E8F9' : this.feverTimer > 0 ? '#FFE066' : this.currentSkin.trailColor,
        kind: 'spark'
      });
    }
  }

  private triggerDash(moveX: number, moveY: number): void {
    const dirX = Math.abs(moveX) > 0.05 || Math.abs(moveY) > 0.05 ? moveX : 1;
    const dirY = moveY;
    const len = Math.max(0.01, Math.hypot(dirX, dirY));

    this.sleigh.dashCooldown =
      GAME_CONFIG.dashCooldownSec *
      this.currentSkin.dashCooldownMultiplier *
      this.getCooldownFactor();
    this.sleigh.dashActiveTimer = GAME_CONFIG.dashDurationSec;
    this.sleigh.invulnerableTimer = Math.max(
      this.sleigh.invulnerableTimer,
      GAME_CONFIG.dashDurationSec + 0.14
    );

    const speed = GAME_CONFIG.dashImpulseSpeed * this.currentSkin.speedMultiplier;
    this.sleigh.vx = (dirX / len) * speed;
    this.sleigh.vy = (dirY / len) * speed * 0.78;

    this.audio.playDash();
    this.spawnBurst(
      this.sleigh.x + this.sleigh.width * 0.3,
      this.sleigh.y + this.sleigh.height * 0.5,
      '#67E8F9',
      16
    );
    this.addFloatingText(
      this.sleigh.x + this.sleigh.width * 0.5,
      this.sleigh.y - 8,
      '💨 极光冲刺!',
      '短暂无敌闪避',
      '#67E8F9',
      1.06
    );

    if (this.tutorial && !this.tutorial.dashed) {
      this.tutorial.dashed = true;
    }
  }

  private triggerShield(): void {
    this.sleigh.shieldCooldown = GAME_CONFIG.shieldCooldownSec * this.getCooldownFactor();
    this.sleigh.shieldActiveTimer = GAME_CONFIG.shieldDurationSec;
    this.audio.playShield(false);
    this.spawnBurst(
      this.sleigh.x + this.sleigh.width * 0.5,
      this.sleigh.y + this.sleigh.height * 0.5,
      '#38BDF8',
      18
    );
    this.addFloatingText(
      this.sleigh.x + this.sleigh.width * 0.5,
      this.sleigh.y - 10,
      '🛡️ 圣诞护盾展开!',
      '抵挡 1 次致命撞击',
      '#7DD3FC',
      1.08
    );

    if (this.tutorial && !this.tutorial.shielded) {
      this.tutorial.shielded = true;
    }
  }

  private triggerSummonElf(): void {
    const duration = GAME_CONFIG.elfDurationSec + this.currentSkin.elfBonusDurationSec;
    this.sleigh.elfCooldown = GAME_CONFIG.elfCooldownSec * this.getCooldownFactor();
    this.elf = {
      active: true,
      timer: duration,
      maxTimer: duration,
      x: this.sleigh.x + this.sleigh.width + 18,
      y: this.sleigh.y + 18,
      bobPhase: 0,
      actionCooldown: 0.45
    };

    this.audio.playElfSummon();
    this.spawnBurst(this.elf.x, this.elf.y, '#86EFAC', 22);
    this.addFloatingText(
      this.elf.x,
      this.elf.y - 14,
      '🧝 召唤圣诞精灵!',
      '自动补投烟囱 & 魔弹护航',
      '#86EFAC',
      1.12
    );

    if (this.tutorial && !this.tutorial.summonedElf) {
      this.tutorial.summonedElf = true;
    }
  }

  private triggerRightClickSkill(): void {
    const skin = this.currentSkin;
    this.sleigh.rightSkillCooldown = skin.rightSkillCooldownSec * this.getCooldownFactor();
    this.sleigh.reloadCooldown = 0.24;

    const cx = this.sleigh.x + this.sleigh.width * 0.5;
    const cy = this.sleigh.y - 8;

    switch (skin.rightSkillId) {
      case 'pierceDrop': {
        this.spawnSingleGift(0, 220, true, true);
        this.addFloatingText(cx, cy, '🎯 破风直坠弹!', '无视风偏高速直坠', '#FFE066', 1.12);
        break;
      }
      case 'frostingTwin': {
        this.spawnSingleGift(-32, 30, false, false);
        this.spawnSingleGift(38, -10, true, false);
        this.addFloatingText(cx, cy, '🍪 糖霜双发!', undefined, '#FDE68A', 1.12);
        break;
      }
      case 'frostPulse': {
        this.freezeTimer = 3.5;
        this.spawnSingleGift(0, 80, true, true);
        this.spawnBurst(cx, this.sleigh.y + 30, '#67E8F9', 26);
        this.addFloatingText(cx, cy, '❄️ 寒霜时停脉冲!', '全屏敌人减速 3.5s', '#67E8F9', 1.15);
        break;
      }
      case 'candyBarrage': {
        for (const dx of [-130, -45, 45, 130]) {
          this.spawnSingleGift(dx, -14, false, false);
        }
        this.addFloatingText(cx, cy, '🍬 糖果四连礼雨!', undefined, '#F472B6', 1.16);
        break;
      }
      case 'twinScatter': {
        this.spawnSingleGift(-72, -16, true, false);
        this.spawnSingleGift(72, -16, true, false);
        this.addFloatingText(cx, cy, '✨ 双礼盒散射!', undefined, '#FFE066', 1.15);
        break;
      }
      case 'auroraBombard': {
        for (const dx of [-85, 0, 85]) {
          this.spawnSingleGift(dx, -12, true, false);
        }
        this.launchSmartFirework(cx, this.sleigh.y + 36, 2, '#38BDF8');
        this.addFloatingText(cx, cy, '🚀 极光礼花轰炸!', '三连投 + 追踪礼花弹', '#38BDF8', 1.18);
        break;
      }
      case 'tripleStar': {
        for (const dx of [-96, 0, 96]) {
          this.spawnSingleGift(dx, -20, true, true);
        }
        this.addFloatingText(cx, cy, '🌟 三连星光齐射!', '狂热金礼盒齐发', '#E879F9', 1.18);
        break;
      }
    }

    this.audio.playSignatureSkill();
    this.spawnBurst(
      this.sleigh.x + this.sleigh.width * 0.44,
      this.sleigh.y + this.sleigh.height * 0.85,
      skin.trailColor,
      16
    );

    if (this.tutorial && !this.tutorial.usedRightSkill) {
      this.tutorial.usedRightSkill = true;
    }
  }

  private updateElfHelper(dt: number): void {
    if (!this.elf.active) return;

    this.elf.timer -= dt;
    if (this.elf.timer <= 0) {
      this.elf.active = false;
      this.spawnBurst(this.elf.x, this.elf.y, '#86EFAC', 14);
      return;
    }

    this.elf.bobPhase += dt * 5.2;
    const anchorX = Math.min(
      this.worldWidth - 36,
      this.sleigh.x + this.sleigh.width + 24
    );
    const anchorY = this.sleigh.y + this.sleigh.height * 0.55 + Math.sin(this.elf.bobPhase) * 14;
    this.elf.x += (anchorX - this.elf.x) * Math.min(1, dt * 6);
    this.elf.y += (anchorY - this.elf.y) * Math.min(1, dt * 6);

    this.elf.actionCooldown -= dt;
    if (this.elf.actionCooldown > 0) return;

    // Priority 1: Auto-drop accurate gift onto an undelivered chimney below!
    for (const house of this.houses) {
      if (house.delivered) continue;
      if (house.chimney.kind === 'smoking' && house.chimney.isSmokingNow) continue;
      const rect = this.getChimneyWorldRect(house);
      const chimneyCx = rect.x + rect.width * 0.5;
      const distX = chimneyCx - this.elf.x;
      if (distX > -40 && distX < 135) {
        this.elf.actionCooldown = 1.25;
        this.gifts.push({
          id: this.nextGiftId++,
          x: this.elf.x,
          y: this.elf.y + 12,
          vx: Math.max(-70, Math.min(110, distX * 1.15 - this.scrollSpeed * 0.48)),
          vy: 120,
          radius: 14,
          rotation: 0,
          angularVelocity: 5,
          sprite: 'giftGreen',
          isFeverGift: this.feverTimer > 0,
          ignoreWind: true,
          fromElf: true,
          active: true
        });
        this.spawnBurst(this.elf.x, this.elf.y + 10, '#86EFAC', 8);
        this.audio.playDrop();
        return;
      }
    }

    // Priority 2: Shoot homing star bolt at Boss Airship or nearby threatening enemy!
    if (this.boss && this.boss.active) {
      this.elf.actionCooldown = 1.65;
      this.launchSmartFirework(this.elf.x, this.elf.y, 1, '#86EFAC');
      return;
    }

    const nearbyHazard = this.hazards.find(
      (h) => h.active && h.kind !== 'frostOrb' && Math.hypot(h.x - this.elf.x, h.y - this.elf.y) < 380
    );
    if (nearbyHazard) {
      this.elf.actionCooldown = 1.4;
      this.rockets.push({
        id: this.nextRocketId++,
        x: this.elf.x,
        y: this.elf.y,
        vx: 140,
        vy: -40,
        damage: 1,
        targetHazardId: nearbyHazard.id,
        color: '#86EFAC',
        active: true
      });
      this.spawnBurst(this.elf.x, this.elf.y, '#86EFAC', 8);
    }
  }

  private launchSmartFirework(x: number, y: number, damage: number, color: string): void {
    let targetHazardId: number | null = null;
    if (!this.boss || !this.boss.active) {
      const hz = this.hazards.find((h) => h.active && h.kind !== 'frostOrb');
      if (hz) targetHazardId = hz.id;
    }

    this.rockets.push({
      id: this.nextRocketId++,
      x,
      y,
      vx: 60,
      vy: -260,
      damage,
      targetHazardId,
      color,
      active: true
    });
  }

  private reduceAllSkillCooldowns(seconds: number): void {
    this.sleigh.dashCooldown = Math.max(0, this.sleigh.dashCooldown - seconds);
    this.sleigh.shieldCooldown = Math.max(0, this.sleigh.shieldCooldown - seconds);
    this.sleigh.elfCooldown = Math.max(0, this.sleigh.elfCooldown - seconds);
    this.sleigh.rightSkillCooldown = Math.max(
      0,
      this.sleigh.rightSkillCooldown - seconds
    );
  }

  private clampSleighBounds(): void {
    const minX = 16;
    const maxX = Math.max(minX + 20, this.worldWidth - this.sleigh.width - 16);
    const minY = this.worldHeight < 460 ? 44 : 58;
    const maxY = Math.max(minY + 34, this.worldHeight * 0.48);

    if (this.sleigh.x < minX) {
      this.sleigh.x = minX;
      this.sleigh.vx = Math.max(0, this.sleigh.vx);
    } else if (this.sleigh.x > maxX) {
      this.sleigh.x = maxX;
      this.sleigh.vx = Math.min(0, this.sleigh.vx);
    }

    if (this.sleigh.y < minY) {
      this.sleigh.y = minY;
      this.sleigh.vy = Math.max(0, this.sleigh.vy);
    } else if (this.sleigh.y > maxY) {
      this.sleigh.y = maxY;
      this.sleigh.vy = Math.min(0, this.sleigh.vy);
    }
  }

  private spawnSingleGift(
    extraVx = 0,
    extraVy = 0,
    forceGolden = false,
    ignoreWind = false
  ): void {
    const isFever = this.feverTimer > 0 || forceGolden;
    const sprite = isFever
      ? 'giftGold'
      : GIFT_SPRITE_POOL[this.giftColorIndex++ % GIFT_SPRITE_POOL.length];

    const dropX = this.sleigh.x + this.sleigh.width * 0.44;
    const dropY = this.sleigh.y + this.sleigh.height * 0.86;

    this.gifts.push({
      id: this.nextGiftId++,
      x: dropX,
      y: dropY,
      vx:
        GAME_CONFIG.giftBaseForwardVx +
        this.sleigh.vx * GAME_CONFIG.giftInheritVelFactor +
        extraVx,
      vy: Math.max(25, this.sleigh.vy * 0.25 + 35) + extraVy,
      radius: GAME_CONFIG.giftRadius,
      rotation: 0,
      angularVelocity: (Math.random() - 0.5) * 5.8,
      sprite,
      isFeverGift: isFever,
      ignoreWind,
      fromElf: false,
      active: true
    });
  }

  private dropGift(): void {
    const baseCd =
      this.feverTimer > 0
        ? GAME_CONFIG.reloadCooldownFever
        : GAME_CONFIG.reloadCooldownNormal;
    this.sleigh.reloadCooldown = baseCd * this.currentSkin.reloadMultiplier;
    this.spawnSingleGift();
    this.audio.playDrop();
  }

  private updateHouses(dt: number, difficulty: number): void {
    const isNarrow = this.worldWidth < 540;
    const smokeSpeed =
      this.currentLevel.chimney.smokeCycleSpeed *
      (this.affixSet.has('smokyTown') ? 1.25 : 1.0);

    for (const house of this.houses) {
      house.x -= this.scrollSpeed * dt;
      if (house.delivered && house.deliveryGlow < 1) {
        house.deliveryGlow = Math.min(1, house.deliveryGlow + dt * 3.2);
      }

      if (house.chimney.kind === 'smoking' && !house.delivered) {
        house.chimney.smokePhase += dt * smokeSpeed;
        house.chimney.isSmokingNow = Math.sin(house.chimney.smokePhase) > 0.16;

        if (house.chimney.isSmokingNow && Math.random() < 0.38) {
          const rect = this.getChimneyWorldRect(house);
          this.particles.push({
            x: rect.x + rect.width * 0.5 + (Math.random() - 0.5) * 10,
            y: rect.y - 4,
            vx: -this.scrollSpeed * 0.35 + this.windX * 0.4,
            vy: -44 - Math.random() * 28,
            size: 7 + Math.random() * 7,
            alpha: 0.68,
            decay: 0.85,
            color: '#CBD5E1',
            kind: 'smoke'
          });
        }
      } else {
        house.chimney.isSmokingNow = false;
      }
    }

    this.houses = this.houses.filter((h) => h.x + h.width > -100);
    this.ensureHousesPopulated(difficulty, isNarrow);
  }

  private ensureHousesPopulated(difficulty: number, isCompact: boolean): void {
    const heightScale = this.worldHeight < 460 ? 0.68 : 1;
    let rightmost = 160;
    for (const h of this.houses) {
      rightmost = Math.max(rightmost, h.x + h.width);
    }

    while (rightmost < this.worldWidth + 280) {
      const gap = Math.round((44 + Math.random() * 82) * (isCompact ? 0.85 : 1));
      const nextHouse = this.spawner.spawnHouse(
        rightmost + gap,
        this.currentLevel,
        difficulty,
        isCompact,
        this.affixSet.has('smokyTown') ? 0.35 : 0,
        heightScale
      );
      this.houses.push(nextHouse);
      rightmost = nextHouse.x + nextHouse.width;
    }
  }

  private updateCollectibles(dt: number): void {
    this.collectibleTimer -= dt;
    if (this.collectibleTimer <= 0) {
      this.collectibleTimer = 5.0 + Math.random() * 4.0;
      this.collectibles.push(
        this.spawner.spawnCollectible(
          this.worldWidth,
          this.worldHeight,
          !this.affixSet.has('glassCannon') && this.hearts < this.maxHearts
        )
      );
    }

    const sleighCx = this.sleigh.x + this.sleigh.width * 0.52;
    const sleighCy = this.sleigh.y + this.sleigh.height * 0.52;
    const sleighPickRadius = this.sleigh.width * 0.42;

    for (const item of this.collectibles) {
      if (!item.active) continue;
      item.x -= item.speedX * dt;
      item.phase += dt * 3.2;
      item.y = item.baseY + Math.sin(item.phase) * 14;

      if (Math.hypot(item.x - sleighCx, item.y - sleighCy) < sleighPickRadius + item.radius) {
        this.applyCollectible(item);
      }
    }

    this.collectibles = this.collectibles.filter((c) => c.active && c.x > -60);
  }

  private applyCollectible(item: CollectibleEntity): void {
    item.active = false;
    this.audio.playPickup(item.kind);
    this.spawnBurst(item.x, item.y, '#FFE066', 16);

    if (item.kind === 'star') {
      this.feverTimer = Math.max(this.feverTimer, GAME_CONFIG.feverDuration);
      this.addFloatingText(item.x, item.y, '⭐ 极光狂热!', '双倍得分 + 极速空投', '#FFE066', 1.2);
    } else if (item.kind === 'heart') {
      if (!this.affixSet.has('glassCannon')) {
        this.hearts = Math.min(this.maxHearts, this.hearts + 1);
      }
      this.addFloatingText(item.x, item.y, '❤️ 圣诞守护 +1', undefined, '#FF6B8B', 1.15);
    } else {
      const pts = Math.round(
        GAME_CONFIG.scoreCookie * (this.feverTimer > 0 ? 2 : 1) * this.scoreMultiplier
      );
      this.addScore(pts);
      this.extendTime(GAME_CONFIG.timeBonusCookie);
      this.sleigh.reloadCooldown = 0;
      this.addFloatingText(
        item.x,
        item.y,
        `🍪 +${pts}`,
        `时间 +${GAME_CONFIG.timeBonusCookie.toFixed(1)}s`,
        '#FFD166',
        1.1
      );
    }
  }

  private updateBoss(dt: number): void {
    if (!this.boss || !this.boss.active) return;

    updateBossAirshipAI(this.boss, dt, {
      worldWidth: this.worldWidth,
      worldHeight: this.worldHeight,
      groundY: this.groundY,
      sleigh: this.sleigh,
      gifts: this.gifts,
      level: this.currentLevel,
      timeScale: this.freezeTimer > 0 ? 0.38 : 1.0,
      spawnOrb: (x, y, vx, vy) => {
        this.hazards.push(this.spawner.spawnFrostOrb(x, y, vx, vy));
      }
    });

    if (this.sleigh.invulnerableTimer <= 0) {
      const sx = this.sleigh.x + this.sleigh.width * 0.16;
      const sy = this.sleigh.y + this.sleigh.height * 0.22;
      const sw = this.sleigh.width * 0.68;
      const sh = this.sleigh.height * 0.58;

      const bx = this.boss.x - this.boss.width * 0.4;
      const by = this.boss.y - this.boss.height * 0.34;
      const bw = this.boss.width * 0.8;
      const bh = this.boss.height * 0.68;

      if (sx < bx + bw && sx + sw > bx && sy < by + bh && sy + sh > by) {
        this.damageSleigh(this.boss.x, this.boss.y, '🛸 撞上暗影飞艇! -1 ❤️');
      }
    }
  }

  private damageBoss(damage: number, hitX: number, hitY: number, sourceLabel: string): void {
    if (!this.boss || !this.boss.active) return;

    this.boss.hp = Math.max(0, this.boss.hp - damage);
    this.boss.hitFlashTimer = 0.25;
    this.screenShake = Math.max(this.screenShake, 7);

    const defeated = this.boss.hp <= 0;
    this.audio.playBossHit(defeated);
    this.spawnBurst(hitX, hitY, defeated ? '#FFE066' : '#FF5C77', defeated ? 44 : 22);

    const rawPts = defeated
      ? GAME_CONFIG.scoreBossDirectHit + GAME_CONFIG.scoreBossDefeatBonus
      : GAME_CONFIG.scoreBossDirectHit * damage;
    const pts = Math.round(rawPts * this.scoreMultiplier);
    this.addScore(pts);

    this.addFloatingText(
      hitX,
      hitY - 12,
      defeated ? `💥 击落飞艇! +${pts}` : `💥 飞艇 -${damage} HP! +${pts}`,
      defeated ? '平安夜危机解除！' : sourceLabel,
      defeated ? '#FFE066' : '#FF8FA3',
      defeated ? 1.38 : 1.18
    );

    if (defeated) {
      this.boss.active = false;
      this.finishGame('boss-defeated');
    }
  }

  private updateRockets(dt: number): void {
    if (this.rockets.length === 0) return;

    for (const rocket of this.rockets) {
      if (!rocket.active) continue;

      let targetX: number | null = null;
      let targetY: number | null = null;
      let targetHazard: HazardEntity | undefined;

      if (rocket.targetHazardId !== null) {
        targetHazard = this.hazards.find(
          (h) => h.active && h.id === rocket.targetHazardId
        );
        if (targetHazard) {
          targetX = targetHazard.x;
          targetY = targetHazard.y;
        }
      }

      if (targetX === null && this.boss && this.boss.active) {
        targetX = this.boss.x;
        targetY = this.boss.y;
      }

      if (targetX === null || targetY === null) {
        rocket.active = false;
        continue;
      }

      const dx = targetX - rocket.x;
      const dy = targetY - rocket.y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const desiredVx = (dx / dist) * 480;
      const desiredVy = (dy / dist) * 480;
      rocket.vx += (desiredVx - rocket.vx) * Math.min(1, dt * 8.5);
      rocket.vy += (desiredVy - rocket.vy) * Math.min(1, dt * 8.5);

      rocket.x += rocket.vx * dt;
      rocket.y += rocket.vy * dt;

      if (Math.random() < 0.75) {
        this.particles.push({
          x: rocket.x,
          y: rocket.y,
          vx: (Math.random() - 0.5) * 40,
          vy: (Math.random() - 0.5) * 40,
          size: 3.2,
          alpha: 0.9,
          decay: 2.2,
          color: rocket.color,
          kind: 'spark'
        });
      }

      if (targetHazard && dist < Math.max(targetHazard.width, targetHazard.height) * 0.55) {
        rocket.active = false;
        targetHazard.active = false;
        const pts = Math.round(90 * this.scoreMultiplier);
        this.addScore(pts);
        this.audio.playPickup('cookie');
        this.spawnBurst(targetHazard.x, targetHazard.y, rocket.color, 18);
        this.addFloatingText(
          targetHazard.x,
          targetHazard.y - 8,
          `✨ 驱散敌人! +${pts}`,
          undefined,
          '#86EFAC',
          1.05
        );
      } else if (
        !targetHazard &&
        this.boss &&
        this.boss.active &&
        dist < Math.max(this.boss.width, this.boss.height) * 0.42
      ) {
        rocket.active = false;
        this.damageBoss(
          rocket.damage,
          rocket.x,
          rocket.y,
          rocket.damage >= 2 ? '🌟 许愿礼花弹重击!' : '🎆 暖屋/精灵魔弹命中!'
        );
        if (this.phase !== 'playing') return;
      }
    }

    this.rockets = this.rockets.filter((r) => r.active);
  }

  private updateHazards(dt: number, difficulty: number): void {
    const hzCfg = this.currentLevel.hazards;
    if (hzCfg.enabled) {
      const swarmFactor = this.affixSet.has('owlSwarm') ? 0.6 : 1.0;
      this.hazardTimer -= dt;
      if (this.hazardTimer <= 0) {
        const span = Math.max(0.35, hzCfg.maxInterval - hzCfg.minInterval);
        this.hazardTimer =
          (hzCfg.minInterval + span * (1 - difficulty * 0.5) * Math.random() + 0.22) *
          swarmFactor;
        this.hazards.push(
          this.spawner.spawnHazard(
            this.worldWidth,
            this.worldHeight,
            this.currentLevel,
            difficulty
          )
        );
      }
    }

    const sx = this.sleigh.x + this.sleigh.width * 0.16;
    const sy = this.sleigh.y + this.sleigh.height * 0.22;
    const sw = this.sleigh.width * 0.68;
    const sh = this.sleigh.height * 0.6;
    const timeScale = this.freezeTimer > 0 ? 0.35 : 1.0;

    const spawnedOrbs: HazardEntity[] = [];

    for (const hz of this.hazards) {
      if (!hz.active) continue;

      updateHazardAI(hz, dt, {
        worldWidth: this.worldWidth,
        worldHeight: this.worldHeight,
        groundY: this.groundY,
        sleigh: this.sleigh,
        gifts: this.gifts,
        level: this.currentLevel,
        timeScale,
        spawnOrb: (x, y, vx, vy) => {
          spawnedOrbs.push(this.spawner.spawnFrostOrb(x, y, vx, vy));
        }
      });

      if (!hz.active) continue;

      if (this.sleigh.invulnerableTimer <= 0) {
        const hx = hz.x - hz.width * 0.36;
        const hy = hz.y - hz.height * 0.36;
        const hw = hz.width * 0.72;
        const hh = hz.height * 0.72;

        if (sx < hx + hw && sx + sw > hx && sy < hy + hh && sy + sh > hy) {
          hz.active = false;
          const label =
            hz.kind === 'owl'
              ? '🦉 被俯冲夜枭撞击! -1 ❤️'
              : hz.kind === 'goblinGlider'
                ? '👺 撞上哥布林滑翔翼! -1 ❤️'
                : hz.kind === 'yetiBalloon'
                  ? '⛄ 撞上暴走雪怪! -1 ❤️'
                  : hz.kind === 'iceBat'
                    ? '🦇 寒冰蝙蝠突袭! -1 ❤️'
                    : hz.kind === 'frostOrb'
                      ? '❄️ 命中寒霜冰球! -1 ❤️'
                      : '🌨️ 遭遇巡航寒流! -1 ❤️';
          this.damageSleigh(hz.x, hz.y, label);
        }
      }
    }

    if (spawnedOrbs.length > 0) {
      this.hazards.push(...spawnedOrbs);
    }

    this.hazards = this.hazards.filter(
      (h) => h.active && h.x > -110 && h.x < this.worldWidth + 160
    );
  }

  private damageSleigh(x: number, y: number, label: string): void {
    // Q Shield absorbs the hit completely and blasts away nearby hazards!
    if (this.sleigh.shieldActiveTimer > 0) {
      this.sleigh.shieldActiveTimer = 0;
      this.sleigh.invulnerableTimer = 0.8;
      this.screenShake = 6;
      this.audio.playShield(true);
      this.spawnBurst(x, y, '#67E8F9', 26);

      const sleighCx = this.sleigh.x + this.sleigh.width * 0.5;
      const sleighCy = this.sleigh.y + this.sleigh.height * 0.5;
      for (const hz of this.hazards) {
        if (hz.active && Math.hypot(hz.x - sleighCx, hz.y - sleighCy) < 220) {
          hz.active = false;
          this.spawnBurst(hz.x, hz.y, '#BAE6FD', 10);
        }
      }

      this.addFloatingText(x, y, '🛡️ 护盾格挡成功!', '冲击波震飞敌群', '#67E8F9', 1.18);
      return;
    }

    this.hearts = Math.max(0, this.hearts - 1);
    this.combo = 0;
    this.sleigh.invulnerableTimer = GAME_CONFIG.invulnerableDuration;
    this.screenShake = 9.5;
    this.audio.playHit();
    this.spawnBurst(x, y, '#FF5C77', 18);
    this.addFloatingText(x, y, label, '连击中断', '#FF6B8B', 1.15);
  }

  private updateGifts(dt: number): void {
    for (const gift of this.gifts) {
      if (!gift.active) continue;

      const prevY = gift.y;
      if (!gift.ignoreWind) {
        gift.vx += this.windX * 1.45 * dt;
      }
      gift.vy += GAME_CONFIG.gravity * dt;
      gift.x += gift.vx * dt;
      gift.y += gift.vy * dt;
      gift.rotation += gift.angularVelocity * dt;

      for (const item of this.collectibles) {
        if (!item.active) continue;
        if (Math.hypot(gift.x - item.x, gift.y - item.y) < gift.radius + item.radius) {
          this.applyCollectible(item);
        }
      }

      // Direct aerial gift bomb against Stage 6 Boss Airship
      if (this.boss && this.boss.active) {
        const bx = this.boss.x - this.boss.width * 0.44;
        const by = this.boss.y - this.boss.height * 0.46;
        const bw = this.boss.width * 0.88;
        const bh = this.boss.height * 0.72;
        if (
          gift.x >= bx &&
          gift.x <= bx + bw &&
          gift.y >= by &&
          gift.y <= by + bh
        ) {
          gift.active = false;
          const dmg = gift.isFeverGift ? 2 : 1;
          this.damageBoss(
            dmg,
            gift.x,
            gift.y,
            gift.isFeverGift ? '⭐ 狂热礼盒暴击!' : '🎁 空中礼盒轰炸!'
          );
          if (this.phase !== 'playing') return;
          continue;
        }
      }

      // Intercepted by moving hazards
      let blockedByHazard = false;
      for (const hz of this.hazards) {
        if (!hz.active) continue;
        if (
          Math.hypot(gift.x - hz.x, gift.y - hz.y) <
          gift.radius + Math.min(hz.width, hz.height) * 0.42
        ) {
          gift.active = false;
          blockedByHazard = true;
          this.combo = 0;
          this.audio.playMiss();
          this.spawnBurst(gift.x, gift.y, '#E2E8F0', 12);
          this.addFloatingText(
            gift.x,
            gift.y,
            hz.kind === 'goblinGlider' ? '👺 哥布林抢走了礼物!' : '礼物被拦截!',
            '连击中断',
            '#CBD5E1',
            1.0
          );
          break;
        }
      }
      if (blockedByHazard) continue;

      // Chimney delivery
      let handledByChimney = false;
      for (const house of this.houses) {
        if (house.delivered) continue;
        const rect = this.getChimneyWorldRect(house);
        const forgiveness = 9;
        const withinX =
          gift.x >= rect.x - forgiveness && gift.x <= rect.x + rect.width + forgiveness;
        const crossedRim =
          prevY <= rect.y + 24 && gift.y >= rect.y - 6 && gift.y <= rect.y + rect.height;

        if (withinX && crossedRim) {
          handledByChimney = true;
          gift.active = false;

          if (house.chimney.kind === 'smoking' && house.chimney.isSmokingNow) {
            this.combo = 0;
            this.audio.playMiss();
            this.spawnBurst(gift.x, rect.y, '#CBD5E1', 15);
            this.addFloatingText(
              gift.x,
              rect.y - 10,
              '💨 浓烟顶飞了礼物!',
              '等烟雾间隙再投递',
              '#F8FAFC',
              1.05
            );
          } else {
            this.handleSuccessfulDelivery(house, rect.x + rect.width * 0.5, rect.y);
          }
          break;
        }
      }
      if (handledByChimney) {
        if (this.phase !== 'playing') return;
        continue;
      }

      if (gift.y >= this.groundY - 4) {
        gift.active = false;
        const hadCombo = this.combo >= 2 && !gift.fromElf;
        if (!gift.fromElf) {
          this.combo = 0;
        }
        this.audio.playMiss();
        this.spawnSnowSplash(gift.x, this.groundY - 4);
        if (hadCombo) {
          this.addFloatingText(
            gift.x,
            this.groundY - 22,
            '落入雪地',
            '连击中断',
            '#94A3B8',
            0.92
          );
        }
      }
    }

    this.gifts = this.gifts.filter(
      (g) => g.active && g.x > -100 && g.x < this.worldWidth + 140
    );
  }

  private handleSuccessfulDelivery(
    house: HouseWithChimney,
    effectX: number,
    effectY: number
  ): void {
    house.delivered = true;
    this.deliveredCount += 1;
    this.combo += 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);

    if (this.tutorial) {
      this.tutorial.delivered = Math.min(
        this.tutorial.requiredDeliveries,
        this.tutorial.delivered + 1
      );
    }

    const isGolden = house.chimney.kind === 'golden';
    if (isGolden) {
      this.goldenCount += 1;
    }

    let baseScore: number =
      house.chimney.kind === 'golden'
        ? GAME_CONFIG.scoreGoldenChimney
        : house.chimney.kind === 'smoking'
          ? GAME_CONFIG.scoreSmokingChimney
          : GAME_CONFIG.scoreNormalChimney;

    if (house.style === 'gingerbread') {
      baseScore = Math.max(baseScore, GAME_CONFIG.scoreGingerbreadHouse);
    } else if (house.style === 'clocktower') {
      baseScore = Math.max(baseScore, GAME_CONFIG.scoreClocktowerHouse);
    } else if (house.style === 'plazaTree') {
      baseScore = GAME_CONFIG.scorePlazaTreeHouse;
    } else if (house.style === 'apartment') {
      baseScore = Math.max(baseScore, 175);
    } else if (house.style === 'bakeryShop') {
      baseScore = Math.max(baseScore, 155);
    } else if (house.style === 'cathedral') {
      baseScore = Math.max(baseScore, 235);
    } else if (house.style === 'toyFactory') {
      baseScore = Math.max(baseScore, 195);
    }

    const comboMultiplier = 1 + Math.min(3.0, (this.combo - 1) * 0.25);
    const feverMultiplier = this.feverTimer > 0 ? 2 : 1;
    const earned = Math.round(
      baseScore * comboMultiplier * feverMultiplier * this.scoreMultiplier
    );

    this.addScore(earned);
    this.audio.playDeliver(
      this.combo,
      isGolden || house.style === 'plazaTree' || house.style === 'cathedral'
    );

    // Nearby townsfolk jump & cheer excitedly when gifts arrive!
    for (const person of this.townsfolk) {
      if (Math.abs(person.x - effectX) < 250) {
        person.cheerTimer = 2.6;
      }
    }

    let subLabel = this.combo >= 2 ? `连击 x${this.combo}!` : '精准命中!';

    // Specialty Building Perks!
    if (house.style === 'gingerbread') {
      this.reduceAllSkillCooldowns(2.5);
      subLabel = '🍭 姜饼屋 · 全技能冷却 -2.5s!';
    } else if (house.style === 'clocktower') {
      this.extendTime(2.0);
      subLabel = '🏰 钟楼礼堂 · 钟声延时 +2.0s!';
    } else if (house.style === 'plazaTree') {
      this.feverTimer = Math.max(this.feverTimer, 3.5);
      subLabel = '🎄 圣诞广场 · 礼花狂热 +3.5s!';
    } else if (house.style === 'apartment') {
      subLabel = '🏢 暖冬公寓 · 整栋灯火齐亮!';
    } else if (house.style === 'bakeryShop') {
      this.extendTime(1.5);
      subLabel = '🛍️ 圣诞商铺 · 暖心延时 +1.5s!';
    } else if (house.style === 'cathedral') {
      this.reduceAllSkillCooldowns(1.8);
      subLabel = '⛪ 圣夜大教堂 · 圣光减冷却!';
    } else if (house.style === 'toyFactory') {
      this.sleigh.reloadCooldown = 0;
      this.reduceAllSkillCooldowns(2.0);
      subLabel = '🏭 玩具工坊 · 立即装填 + 减冷却!';
    } else if (isGolden) {
      this.extendTime(GAME_CONFIG.timeBonusGolden);
      subLabel = `${subLabel} 许愿屋 +${GAME_CONFIG.timeBonusGolden.toFixed(1)}s`;
    } else if (this.combo > 0 && this.combo % 4 === 0) {
      this.extendTime(GAME_CONFIG.timeBonusComboStep);
      subLabel = `🔥 ${this.combo} 连击奖励 +${GAME_CONFIG.timeBonusComboStep.toFixed(1)}s`;
    }

    if (this.boss && this.boss.active) {
      const rocketDamage = isGolden || house.style === 'plazaTree' ? 2 : 1;
      this.rockets.push({
        id: this.nextRocketId++,
        x: effectX,
        y: effectY - 8,
        vx: 0,
        vy: -320,
        damage: rocketDamage,
        targetHazardId: null,
        color: '#FFE066',
        active: true
      });
      subLabel = rocketDamage >= 2 ? '🎆 发射双倍许愿礼花弹!' : '🎆 发射圣诞礼花反击!';
    }

    this.spawnBurst(
      effectX,
      effectY,
      isGolden || house.style === 'plazaTree' ? '#FFE066' : '#FF8FA3',
      isGolden || house.style === 'plazaTree' ? 26 : 16
    );
    this.addFloatingText(
      effectX,
      effectY - 12,
      `+${earned}`,
      subLabel,
      isGolden || house.style === 'plazaTree' ? '#FFE066' : '#7BF1A8',
      isGolden || house.style === 'plazaTree' ? 1.26 : 1.08
    );

    const target = this.currentLevel.targetDeliveries;
    if (target !== null && this.deliveredCount >= target) {
      this.finishGame('stage-clear');
    }
  }

  private addScore(points: number): void {
    this.score += points;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      this.isNewRecord = true;
      this.saveHighScore(this.highScore);
    }
  }

  private extendTime(seconds: number): void {
    this.timeLeft = Math.min(GAME_CONFIG.maxDurationSec, this.timeLeft + seconds);
  }

  private finishGame(reason: EndReason): void {
    this.phase = 'ended';
    this.audio.pauseBgm();

    const isTutorial = Boolean(this.currentLevel.isTutorial);
    const isCampaign = this.currentLevel.stageNumber !== null;
    const cleared =
      reason === 'tutorial-complete' ||
      reason === 'stage-clear' ||
      reason === 'boss-defeated' ||
      reason === 'dawn';
    this.audio.playGameEnd(cleared);

    let timeBonusScore = 0;
    let heartsBonusScore = 0;
    let starsEarned = 0;

    if (reason === 'stage-clear' || reason === 'boss-defeated') {
      timeBonusScore = Math.round(this.timeLeft) * 25;
      heartsBonusScore = this.hearts * 120;
      this.addScore(timeBonusScore + heartsBonusScore);

      starsEarned = 1;
      if (
        this.score >= Math.round(this.currentLevel.threeStarScore * 0.68) ||
        this.hearts >= 2
      ) {
        starsEarned = 2;
      }
      if (this.score >= this.currentLevel.threeStarScore && this.hearts >= 2) {
        starsEarned = 3;
      }
    }

    const { isNewBest, newlyUnlockedSkins } = this.progressStore.recordResult(
      this.currentLevel.id,
      isCampaign || isTutorial ? cleared : true,
      starsEarned,
      this.score,
      {
        tutorialCompleted: reason === 'tutorial-complete',
        bossDefeated: reason === 'boss-defeated'
      }
    );

    // Sync active skin in case tutorial gifted & auto-equipped Gingerbread Sleigh
    this.currentSkin = this.progressStore.getSelectedSkin();

    const { rank, rankTitle } = evaluateRank(this.score);
    const nextLevel =
      isCampaign || isTutorial ? getNextCampaignLevel(this.currentLevel.id) : null;

    this.onGameEnd?.({
      level: this.currentLevel,
      nextLevel,
      skin: this.currentSkin,
      cleared,
      starsEarned,
      newlyUnlockedSkins,
      activeAffixes: [...this.activeAffixes],
      scoreMultiplier: this.scoreMultiplier,
      timeBonusScore,
      heartsBonusScore,
      score: this.score,
      highScore: this.highScore,
      isNewRecord: this.isNewRecord || isNewBest,
      deliveredCount: this.deliveredCount,
      targetDeliveries: this.currentLevel.targetDeliveries,
      bossDefeated: reason === 'boss-defeated',
      goldenCount: this.goldenCount,
      maxCombo: this.maxCombo,
      endReason: reason,
      rank,
      rankTitle
    });
  }

  private updateDashGhosts(dt: number): void {
    for (const g of this.dashGhosts) {
      g.alpha -= dt * 2.8;
    }
    this.dashGhosts = this.dashGhosts.filter((g) => g.alpha > 0.03);
  }

  private spawnBurst(x: number, y: number, primaryColor: string, count: number): void {
    const palette = [primaryColor, '#FFF3B0', '#FF5C77', '#7BF1A8'];
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 55 + Math.random() * 145;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        size: 2.5 + Math.random() * 3.5,
        alpha: 1,
        decay: 1.35 + Math.random() * 0.5,
        color: palette[i % palette.length],
        kind: 'spark'
      });
    }
  }

  private spawnSnowSplash(x: number, y: number): void {
    for (let i = 0; i < 9; i += 1) {
      this.particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 110,
        vy: -45 - Math.random() * 75,
        size: 2.5 + Math.random() * 2.5,
        alpha: 0.85,
        decay: 1.8,
        color: '#F1F5F9',
        kind: 'snowBurst'
      });
    }
  }

  private addFloatingText(
    x: number,
    y: number,
    text: string,
    subText: string | undefined,
    color: string,
    scale: number
  ): void {
    this.floatingTexts.push({
      x,
      y,
      vy: -52,
      text,
      subText,
      color,
      alpha: 1,
      scale
    });
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'spark' || p.kind === 'snowBurst') {
        p.vy += 220 * dt;
      } else if (p.kind === 'smoke') {
        p.size += 8 * dt;
      }
      p.alpha -= p.decay * dt;
    }
    this.particles = this.particles.filter((p) => p.alpha > 0.02);
  }

  private updateFloatingTexts(dt: number): void {
    for (const ft of this.floatingTexts) {
      ft.y += ft.vy * dt;
      ft.vy *= 0.96;
      ft.alpha -= dt * 0.82;
    }
    this.floatingTexts = this.floatingTexts.filter((ft) => ft.alpha > 0.02);
  }

  private updateSnowflakes(dt: number): void {
    for (const f of this.snowflakes) {
      f.y += f.speedY * dt;
      f.x += (this.windX * f.driftFactor - this.scrollSpeed * 0.16) * dt;

      if (f.y > this.worldHeight + 6) {
        f.y = -6;
        f.x = Math.random() * this.worldWidth;
      }
      if (f.x < -10) {
        f.x = this.worldWidth + 8;
      } else if (f.x > this.worldWidth + 10) {
        f.x = -8;
      }
    }
  }

  private loadHighScore(): number {
    try {
      const raw = window.localStorage.getItem(STORAGE_HIGH_SCORE_KEY);
      const parsed = raw ? Number.parseInt(raw, 10) : 0;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }

  private saveHighScore(value: number): void {
    try {
      window.localStorage.setItem(STORAGE_HIGH_SCORE_KEY, String(value));
    } catch {
      // Ignore storage failures
    }
  }
}
