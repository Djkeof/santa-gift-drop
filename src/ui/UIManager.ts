import type { AssetLoader } from '../assets/AssetLoader';
import {
  computeAffixMultiplier,
  ENDLESS_AFFIXES,
  resolveAffixes
} from '../config/affixes';
import { ASSET_MANIFEST } from '../config/constants';
import {
  ALL_SELECTABLE_LEVELS,
  ENDLESS_LEVEL,
  TUTORIAL_LEVEL
} from '../config/levels';
import { SLEIGH_SKINS } from '../config/skins';
import type { LevelProgressStore } from '../core/LevelProgressStore';
import type { InputController } from '../input/InputController';
import type {
  GameSnapshot,
  GameStatsSummary,
  LevelConfig,
  SleighSkinConfig,
  SleighSkinId
} from '../types/game';
import { CardGenerator } from './CardGenerator';
import { VirtualJoystick } from './JoystickControl';

export interface UIActions {
  onSelectLevel: (levelId: string) => LevelConfig;
  onSelectSkin: (skinId: SleighSkinId) => SleighSkinConfig;
  onRedeemCheatCode: (code: string) => { success: boolean; message: string };
  onStartLevel: (levelId: string) => void;
  onResumeGame: () => void;
  onRestartCurrentLevel: () => void;
  onReturnToLevelSelect: () => void;
  onResetProgress: () => void;
  onTogglePause: () => void;
  onToggleMute: () => boolean;
}

export class UIManager {
  private readonly hudBar = this.mustGet('hud-bar');
  private readonly joystickZone = this.mustGet('joystick-zone');
  private readonly rightActionDock = this.mustGet('right-action-dock');
  private readonly rotateOverlay = this.mustGet('rotate-overlay');
  private readonly joystick: VirtualJoystick;
  private readonly hudStagePill = this.mustGet('hud-stage-pill');
  private readonly hudStageProgress = this.mustGet('hud-stage-progress');
  private readonly hudScore = this.mustGet('hud-score');
  private readonly hudMultPill = this.mustGet('hud-mult-pill');
  private readonly hudMult = this.mustGet('hud-mult');
  private readonly hudComboPill = this.mustGet('hud-combo-pill');
  private readonly hudCombo = this.mustGet('hud-combo');
  private readonly hudFeverPill = this.mustGet('hud-fever-pill');
  private readonly hudFever = this.mustGet('hud-fever');
  private readonly hudTimer = this.mustGet('hud-timer');
  private readonly hudWind = this.mustGet('hud-wind');
  private readonly hudHearts = this.mustGet('hud-hearts');

  // 4-Skill Dock elements
  private readonly btnSkillDash = this.mustGet('btn-skill-dash') as HTMLButtonElement;
  private readonly btnSkillShield = this.mustGet('btn-skill-shield') as HTMLButtonElement;
  private readonly btnSkillElf = this.mustGet('btn-skill-elf') as HTMLButtonElement;
  private readonly btnSkillRight = this.mustGet('btn-skill-right') as HTMLButtonElement;
  private readonly cdDash = this.mustGet('cd-dash');
  private readonly cdShield = this.mustGet('cd-shield');
  private readonly cdElf = this.mustGet('cd-elf');
  private readonly cdRight = this.mustGet('cd-right');
  private readonly labelRightSkill = this.mustGet('label-right-skill');

  private readonly btnMute = this.mustGet('btn-mute') as HTMLButtonElement;
  private readonly btnPause = this.mustGet('btn-pause') as HTMLButtonElement;
  private readonly btnStart = this.mustGet('btn-start-game') as HTMLButtonElement;
  private readonly btnResetProgress = this.mustGet(
    'btn-reset-progress'
  ) as HTMLButtonElement;
  private readonly btnTutorial = this.mustGet('btn-tutorial') as HTMLButtonElement;
  private readonly tutorialSubText = this.mustGet('tutorial-sub-text');
  private readonly tutorialBadge = this.mustGet('tutorial-badge');
  private readonly startBestScore = this.mustGet('start-best-score');
  private readonly heroSleighImg = this.mustGet('hero-sleigh-img') as HTMLImageElement;
  private readonly heroSkinSubtitle = this.mustGet('hero-skin-subtitle');

  private readonly tabLevels = this.mustGet('tab-levels') as HTMLButtonElement;
  private readonly tabHangar = this.mustGet('tab-hangar') as HTMLButtonElement;
  private readonly panelLevels = this.mustGet('panel-levels');
  private readonly panelHangar = this.mustGet('panel-hangar');

  private readonly levelGrid = this.mustGet('level-grid');
  private readonly affixPanel = this.mustGet('affix-panel');
  private readonly affixGrid = this.mustGet('affix-grid');
  private readonly affixMultBadge = this.mustGet('affix-mult-badge');
  private readonly skinGrid = this.mustGet('skin-grid');
  private readonly inputCheatCode = this.mustGet(
    'input-cheat-code'
  ) as HTMLInputElement;
  private readonly btnRedeemCheat = this.mustGet(
    'btn-redeem-cheat'
  ) as HTMLButtonElement;
  private readonly cheatFeedback = this.mustGet('cheat-feedback');
  private readonly totalStarsBadge = this.mustGet('total-stars-badge');
  private readonly briefTitle = this.mustGet('brief-title');
  private readonly briefTag = this.mustGet('brief-tag');
  private readonly briefDesc = this.mustGet('brief-desc');
  private readonly briefMeta = this.mustGet('brief-meta');

  private readonly modalStart = this.mustGet('modal-start');
  private readonly modalPause = this.mustGet('modal-pause');
  private readonly pauseStageLabel = this.mustGet('pause-stage-label');
  private readonly modalEnd = this.mustGet('modal-end');

  private readonly endStarsRow = this.mustGet('end-stars-row');
  private readonly endBadge = this.mustGet('end-badge');
  private readonly endTitle = this.mustGet('end-title');
  private readonly endRankTitle = this.mustGet('end-rank-title');
  private readonly endBonusLine = this.mustGet('end-bonus-line');
  private readonly endUnlockBanner = this.mustGet('end-unlock-banner');
  private readonly endScore = this.mustGet('end-score');
  private readonly endBest = this.mustGet('end-best');
  private readonly endDelivered = this.mustGet('end-delivered');
  private readonly endCombo = this.mustGet('end-combo');
  private readonly endNewRecord = this.mustGet('end-new-record');

  private readonly btnNextLevel = this.mustGet('btn-next-level') as HTMLButtonElement;
  private readonly btnOpenCard = this.mustGet('btn-open-card') as HTMLButtonElement;
  private readonly btnPlayAgain = this.mustGet('btn-play-again') as HTMLButtonElement;
  private readonly btnBackLevels = this.mustGet('btn-back-levels') as HTMLButtonElement;

  // Christmas Postcard Modal
  private readonly modalCard = this.mustGet('modal-card');
  private readonly postcardImg = this.mustGet('postcard-preview-img') as HTMLImageElement;
  private readonly btnSaveCard = this.mustGet('btn-save-card') as HTMLButtonElement;
  private readonly btnShareCard = this.mustGet('btn-share-card') as HTMLButtonElement;
  private readonly btnCloseCard = this.mustGet('btn-close-card') as HTMLButtonElement;
  private readonly cardFeedback = this.mustGet('card-feedback-tip');

  private readonly actions: UIActions;
  private readonly progressStore: LevelProgressStore;
  private readonly assets: AssetLoader;
  private selectedLevelId: string;
  private nextTargetLevelId: string | null = null;
  private lastSummary: GameStatsSummary | null = null;
  private currentCardDataUrl = '';
  private assetsReady = false;

  private lastRenderedHearts = -1;
  private lastRenderedMaxHearts = -1;
  private resetConfirmTimer: number | null = null;

  constructor(
    actions: UIActions,
    input: InputController,
    progressStore: LevelProgressStore,
    assets: AssetLoader,
    initialLevel: LevelConfig
  ) {
    this.actions = actions;
    this.progressStore = progressStore;
    this.assets = assets;
    this.selectedLevelId = initialLevel.id;

    this.tabLevels.addEventListener('click', () => this.switchStartTab('levels'));
    this.tabHangar.addEventListener('click', () => this.switchStartTab('hangar'));

    this.btnTutorial.addEventListener('click', () => {
      this.actions.onStartLevel(TUTORIAL_LEVEL.id);
    });

    const handleRedeem = () => {
      const res = this.actions.onRedeemCheatCode(this.inputCheatCode.value);
      this.cheatFeedback.textContent = res.message;
      this.cheatFeedback.className = `cheat-feedback ${res.success ? 'success' : 'error'}`;
      if (res.success) {
        this.inputCheatCode.value = '';
        this.renderHangar();
      }
    };
    this.btnRedeemCheat.addEventListener('click', handleRedeem);
    this.inputCheatCode.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleRedeem();
      }
    });

    this.btnStart.addEventListener('click', () => {
      this.actions.onStartLevel(this.selectedLevelId);
    });

    this.btnResetProgress.addEventListener('click', () => {
      if (!this.btnResetProgress.classList.contains('confirming')) {
        this.btnResetProgress.classList.add('confirming');
        this.btnResetProgress.textContent = '⚠️ 确认清空全部积分与星级?';
        if (this.resetConfirmTimer !== null) {
          window.clearTimeout(this.resetConfirmTimer);
        }
        this.resetConfirmTimer = window.setTimeout(() => {
          this.clearResetConfirmState();
        }, 3500);
        return;
      }
      this.clearResetConfirmState();
      this.actions.onResetProgress();
    });

    this.mustGet('btn-resume').addEventListener('click', () =>
      this.actions.onResumeGame()
    );
    this.mustGet('btn-restart-from-pause').addEventListener('click', () =>
      this.actions.onRestartCurrentLevel()
    );
    this.mustGet('btn-menu-from-pause').addEventListener('click', () =>
      this.actions.onReturnToLevelSelect()
    );

    this.btnNextLevel.addEventListener('click', () => {
      if (this.nextTargetLevelId) {
        this.selectedLevelId = this.nextTargetLevelId;
        this.actions.onStartLevel(this.nextTargetLevelId);
      }
    });

    this.btnPlayAgain.addEventListener('click', () =>
      this.actions.onRestartCurrentLevel()
    );
    this.btnBackLevels.addEventListener('click', () =>
      this.actions.onReturnToLevelSelect()
    );

    this.btnOpenCard.addEventListener('click', () => this.openPostcardModal());
    this.btnCloseCard.addEventListener('click', () => {
      this.modalCard.classList.add('hidden');
    });
    this.btnSaveCard.addEventListener('click', () => {
      if (!this.currentCardDataUrl || !this.lastSummary) return;
      const file = `santa-card-${this.lastSummary.level.id}-${this.lastSummary.score}.png`;
      CardGenerator.downloadDataUrl(this.currentCardDataUrl, file);
      this.showCardFeedback('✅ 已保存圣诞成绩贺卡到本地！');
    });
    this.btnShareCard.addEventListener('click', () => {
      if (!this.currentCardDataUrl || !this.lastSummary) return;
      void CardGenerator.shareOrDownload(this.currentCardDataUrl, this.lastSummary).then(
        (res) => {
          this.showCardFeedback(
            res === 'shared'
              ? '✅ 已唤起系统分享面板！'
              : '✅ 当前浏览器不支持直分享，已为你保存 PNG 贺卡图片！'
          );
        }
      );
    });

    this.btnPause.addEventListener('click', () => this.actions.onTogglePause());
    this.btnMute.addEventListener('click', () => {
      const muted = this.actions.onToggleMute();
      this.syncMuteIcon(muted);
    });

    this.mustGet('btn-dismiss-rotate').addEventListener('click', () => {
      this.rotateOverlay.classList.add('dismissed');
    });

    this.joystick = new VirtualJoystick(
      this.mustGet('virtual-joystick'),
      this.mustGet('joystick-knob'),
      (nx, ny) => input.setJoystickVector(nx, ny)
    );

    this.bindSkillButtons(input);
    this.bindTouchDropButton(input);
    this.syncEquippedSkinHeader(this.progressStore.getSelectedSkin());
    this.renderTutorialBanner();
    this.renderLevelSelector();
    this.renderAffixes();
    this.renderHangar();
  }

  public setLoadingProgress(loaded: number, total: number): void {
    this.btnStart.disabled = true;
    this.btnStart.textContent = `正在装载圣诞资源 (${loaded}/${total})...`;
  }

  public markReady(highScore: number): void {
    this.assetsReady = true;
    this.startBestScore.textContent = String(highScore);
    this.btnStart.disabled = false;
    this.updateStartButtonLabel();
  }

  public showStartModal(highScore: number, recommendedLevelId?: string): void {
    if (recommendedLevelId) {
      this.selectedLevelId = recommendedLevelId;
      this.actions.onSelectLevel(this.selectedLevelId);
    }
    this.startBestScore.textContent = String(highScore);
    this.syncEquippedSkinHeader(this.progressStore.getSelectedSkin());
    this.renderTutorialBanner();
    this.renderLevelSelector();
    this.renderAffixes();
    this.renderHangar();
    this.updateStartButtonLabel();

    this.hudBar.classList.add('hidden');
    this.joystickZone.classList.add('hidden');
    this.rightActionDock.classList.add('hidden');
    this.joystick.reset();
    this.modalPause.classList.add('hidden');
    this.modalEnd.classList.add('hidden');
    this.modalCard.classList.add('hidden');
    this.modalStart.classList.remove('hidden');
  }

  public syncMuteIcon(isMuted: boolean): void {
    this.btnMute.textContent = isMuted ? '🔇' : '🔊';
  }

  public showGameplayUI(level: LevelConfig, skin: SleighSkinConfig): void {
    if (!level.isTutorial) {
      this.selectedLevelId = level.id;
    }
    this.modalStart.classList.add('hidden');
    this.modalPause.classList.add('hidden');
    this.modalEnd.classList.add('hidden');
    this.modalCard.classList.add('hidden');
    this.hudBar.classList.remove('hidden');
    this.joystickZone.classList.remove('hidden');
    this.rightActionDock.classList.remove('hidden');
    this.joystick.reset();
    this.tryLockLandscapeOnMobile();
    this.btnPause.textContent = '⏸️';

    this.labelRightSkill.textContent = `✨ ${skin.rightSkillName}`;
    this.hudStagePill.classList.toggle('boss-pill', level.bossMaxHp !== null);
    this.pauseStageLabel.textContent = level.isTutorial
      ? '当前模式：🎓 驯鹿飞行学院（教学）'
      : level.stageNumber !== null
        ? `当前关卡：第 ${level.stageNumber} 关 · ${level.name}`
        : `当前模式：${level.name}`;
  }

  public setPausedModalVisible(visible: boolean): void {
    if (visible) {
      this.joystick.reset();
    }
    this.modalPause.classList.toggle('hidden', !visible);
    this.btnPause.textContent = visible ? '▶️' : '⏸️';
  }

  public showEndModal(summary: GameStatsSummary): void {
    this.lastSummary = summary;
    this.joystickZone.classList.add('hidden');
    this.rightActionDock.classList.add('hidden');
    this.joystick.reset();
    this.modalPause.classList.add('hidden');
    this.modalCard.classList.add('hidden');
    this.modalEnd.classList.remove('hidden');

    const { level, nextLevel, cleared, starsEarned, newlyUnlockedSkins } = summary;
    const isTutorial = Boolean(level.isTutorial);
    const isCampaign = level.stageNumber !== null;
    const levelRecord = this.progressStore.getRecord(level.id);

    if (isTutorial) {
      this.endStarsRow.classList.add('hidden');
      this.endBonusLine.classList.add('hidden');
      this.endBadge.classList.remove('hidden');
      this.endBadge.textContent = '🎓';
      this.endTitle.textContent = '🎉 新手教学毕业！';
      this.endRankTitle.textContent = '已全面掌握四项主动绝技，准备迎接平安夜挑战！';
    } else if (isCampaign) {
      this.endBadge.classList.add('hidden');
      this.endStarsRow.classList.remove('hidden');
      this.renderEndStars(starsEarned);

      if (cleared) {
        this.endTitle.textContent = summary.bossDefeated
          ? '💥 暗影飞艇已击落 · 平安夜大捷！'
          : nextLevel === null
            ? '🎄 平安夜全六关通关！'
            : `🎉 第 ${level.stageNumber} 关通关！`;
        this.endRankTitle.textContent = `${level.name} · 称号：${summary.rankTitle}`;
        this.endBonusLine.classList.remove('hidden');
        this.endBonusLine.textContent = `⏱️ 剩余时间奖励 +${summary.timeBonusScore} · ❤️ 守护奖励 +${summary.heartsBonusScore}`;
      } else {
        this.endTitle.textContent =
          summary.endReason === 'time-up'
            ? level.bossMaxHp !== null
              ? '⏰ 暗影飞艇趁黎明逃脱！'
              : '⏰ 破晓已至 · 未达目标栋数'
            : '❄️ 雪橇受损 · 挑战未完成';
        this.endRankTitle.textContent =
          level.bossMaxHp !== null
            ? '提示：善用 Shift 冲刺、Q 护盾与 E 精灵协助击落飞艇！'
            : `本关目标：点亮 ${level.targetDeliveries} 栋（已完成 ${summary.deliveredCount} 栋）`;
        this.endBonusLine.classList.add('hidden');
      }
    } else {
      this.endStarsRow.classList.add('hidden');
      this.endBonusLine.classList.add('hidden');
      this.endBadge.classList.remove('hidden');
      this.endBadge.textContent = summary.rank;
      this.endTitle.textContent =
        summary.endReason === 'dawn'
          ? '🌅 无尽极光破晓 · 派送凯旋！'
          : '❄️ 雪橇受损 · 提前返航';
      const affixSummary =
        summary.activeAffixes.length > 0
          ? ` · 词缀倍率 x${summary.scoreMultiplier.toFixed(2)}`
          : '';
      this.endRankTitle.textContent = `称号：${summary.rankTitle}${affixSummary}`;
    }

    if (newlyUnlockedSkins.length > 0) {
      const names = newlyUnlockedSkins.map((s) => `「${s.name}」`).join('、');
      this.endUnlockBanner.textContent = `🎁 恭喜获得新座驾：${names}（已解锁可在雪橇机库切换）`;
      this.endUnlockBanner.classList.remove('hidden');
    } else {
      this.endUnlockBanner.classList.add('hidden');
    }

    this.endScore.textContent = String(summary.score);
    this.endBest.textContent = String(
      isCampaign ? levelRecord.bestScore : summary.highScore
    );
    this.endDelivered.textContent =
      level.bossMaxHp !== null
        ? summary.bossDefeated
          ? `击落飞艇 + ${summary.deliveredCount} 栋`
          : `${summary.deliveredCount} 栋`
        : level.targetDeliveries !== null
          ? `${summary.deliveredCount} / ${level.targetDeliveries} 栋`
          : `${summary.deliveredCount} 栋`;
    this.endCombo.textContent = `x${summary.maxCombo}`;
    this.endNewRecord.classList.toggle('hidden', !summary.isNewRecord);

    if ((isCampaign || isTutorial) && cleared) {
      this.btnNextLevel.classList.remove('hidden');
      if (nextLevel) {
        this.nextTargetLevelId = nextLevel.id;
        this.btnNextLevel.textContent =
          nextLevel.bossMaxHp !== null
            ? `🛸 决战第 ${nextLevel.stageNumber} 关 · ${nextLevel.name}`
            : `🚀 出发：第 ${nextLevel.stageNumber} 关 · ${nextLevel.name}`;
      } else {
        this.nextTargetLevelId = ENDLESS_LEVEL.id;
        this.btnNextLevel.textContent = '🌌 挑战自定义词缀无尽夜';
      }
      this.btnPlayAgain.className = 'secondary-cta';
      this.btnPlayAgain.textContent = isTutorial ? '🔄 再练一次教学' : '🔄 重刷本关冲三星';
    } else {
      this.nextTargetLevelId = null;
      this.btnNextLevel.classList.add('hidden');
      this.btnPlayAgain.className = 'primary-cta';
      this.btnPlayAgain.textContent = isCampaign ? '🔄 重新挑战本关' : '🎁 再飞一趟';
    }

    this.syncEquippedSkinHeader(this.progressStore.getSelectedSkin());
    this.renderTutorialBanner();
    this.renderLevelSelector();
    this.renderHangar();
  }

  public syncHUD(snap: GameSnapshot): void {
    if (snap.phase !== 'playing' && snap.phase !== 'paused') return;

    if (snap.level.isTutorial) {
      this.hudStageProgress.textContent = '🎓 飞行学院教学';
    } else if (snap.boss) {
      this.hudStageProgress.textContent = `🛸 BOSS · ${snap.boss.hp}/${snap.boss.maxHp} HP`;
    } else if (snap.targetDeliveries !== null) {
      this.hudStageProgress.textContent = `第${snap.level.stageNumber}关 · 🏠 ${snap.deliveredCount}/${snap.targetDeliveries}`;
    } else {
      this.hudStageProgress.textContent = `无尽夜 · 🏠 ${snap.deliveredCount}`;
    }

    this.hudScore.textContent = String(snap.score);

    if (snap.scoreMultiplier !== 1) {
      this.hudMultPill.classList.remove('hidden');
      this.hudMult.textContent = `x${snap.scoreMultiplier.toFixed(2)}`;
    } else {
      this.hudMultPill.classList.add('hidden');
    }

    if (snap.combo >= 2) {
      this.hudComboPill.classList.remove('hidden');
      this.hudCombo.textContent = `🔥 连击 x${snap.combo}`;
    } else {
      this.hudComboPill.classList.add('hidden');
    }

    if (snap.feverTimer > 0) {
      this.hudFeverPill.classList.remove('hidden');
      this.hudFever.textContent =
        snap.feverTimer > 90 ? '🔥 无限狂热' : `⭐ 狂热 ${Math.ceil(snap.feverTimer)}s`;
    } else {
      this.hudFeverPill.classList.add('hidden');
    }

    if (snap.level.isTutorial) {
      this.hudTimer.textContent = '无限时';
    } else {
      const totalSec = Math.ceil(snap.timeLeft);
      const mins = Math.floor(totalSec / 60);
      const secs = totalSec % 60;
      this.hudTimer.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }

    const absWind = Math.round(Math.abs(snap.windX));
    if (absWind < 5) {
      this.hudWind.textContent = '🍃 无风 · 0';
    } else if (snap.windX > 0) {
      this.hudWind.textContent = `🌬️ 顺风 → ${absWind}`;
    } else {
      this.hudWind.textContent = `🌬️ 逆风 ← ${absWind}`;
    }

    this.syncSkillButton(
      this.btnSkillDash,
      this.cdDash,
      snap.sleigh.dashCooldown,
      snap.sleigh.dashActiveTimer > 0 ? '冲刺中' : null
    );
    this.syncSkillButton(
      this.btnSkillShield,
      this.cdShield,
      snap.sleigh.shieldCooldown,
      snap.sleigh.shieldActiveTimer > 0
        ? `生效 ${Math.ceil(snap.sleigh.shieldActiveTimer)}s`
        : null
    );
    this.syncSkillButton(
      this.btnSkillElf,
      this.cdElf,
      snap.sleigh.elfCooldown,
      snap.elf.active ? `助战 ${Math.ceil(snap.elf.timer)}s` : null
    );
    this.syncSkillButton(
      this.btnSkillRight,
      this.cdRight,
      snap.sleigh.rightSkillCooldown,
      null
    );

    if (
      snap.hearts !== this.lastRenderedHearts ||
      snap.maxHearts !== this.lastRenderedMaxHearts
    ) {
      this.renderHearts(snap.hearts, snap.maxHearts);
      this.lastRenderedHearts = snap.hearts;
      this.lastRenderedMaxHearts = snap.maxHearts;
    }
  }

  private syncSkillButton(
    btn: HTMLButtonElement,
    cdEl: HTMLElement,
    cooldown: number,
    activeLabel: string | null
  ): void {
    if (activeLabel) {
      btn.classList.remove('cooling');
      btn.classList.add('active-buff');
      cdEl.textContent = activeLabel;
      return;
    }
    btn.classList.remove('active-buff');
    if (cooldown > 0.05) {
      btn.classList.add('cooling');
      cdEl.textContent = `${cooldown.toFixed(1)}s`;
    } else {
      btn.classList.remove('cooling');
      cdEl.textContent = '就绪';
    }
  }

  private openPostcardModal(): void {
    if (!this.lastSummary) return;
    this.currentCardDataUrl = CardGenerator.generatePostcardDataUrl(
      this.lastSummary,
      this.assets
    );
    this.postcardImg.src = this.currentCardDataUrl;
    this.cardFeedback.classList.add('hidden');
    this.modalCard.classList.remove('hidden');
  }

  private showCardFeedback(msg: string): void {
    this.cardFeedback.textContent = msg;
    this.cardFeedback.classList.remove('hidden');
  }

  private clearResetConfirmState(): void {
    if (this.resetConfirmTimer !== null) {
      window.clearTimeout(this.resetConfirmTimer);
      this.resetConfirmTimer = null;
    }
    this.btnResetProgress.classList.remove('confirming');
    this.btnResetProgress.textContent = '🗑️ 重置积分';
  }

  private switchStartTab(tab: 'levels' | 'hangar'): void {
    const isLevels = tab === 'levels';
    this.tabLevels.classList.toggle('active', isLevels);
    this.tabLevels.setAttribute('aria-selected', String(isLevels));
    this.tabHangar.classList.toggle('active', !isLevels);
    this.tabHangar.setAttribute('aria-selected', String(!isLevels));

    this.panelLevels.classList.toggle('hidden', !isLevels);
    this.panelHangar.classList.toggle('hidden', isLevels);
  }

  private syncEquippedSkinHeader(skin: SleighSkinConfig): void {
    this.heroSleighImg.src = ASSET_MANIFEST.sprites[skin.sprite];
    this.heroSkinSubtitle.textContent = `当前座驾：${skin.name} · 右键【${skin.rightSkillName}】`;
  }

  private renderTutorialBanner(): void {
    const done = this.progressStore.isTutorialCompleted();
    if (done) {
      this.tutorialSubText.textContent = '已获得「🍪 姜饼驯鹿雪橇」，可随时重温四技能练习';
      this.tutorialBadge.textContent = '✅ 已完成';
    } else {
      this.tutorialSubText.textContent = '1分钟上手 Shift/Q/E/右键技能，完成免费赠「🍪 姜饼驯鹿雪橇」';
      this.tutorialBadge.textContent = '🎁 赠雪橇';
    }
  }

  private renderAffixes(): void {
    const isEndless = this.selectedLevelId === ENDLESS_LEVEL.id;
    this.affixPanel.classList.toggle('hidden', !isEndless);
    if (!isEndless) return;

    const selectedIds = new Set(this.progressStore.getSelectedAffixes());
    const activeObjs = resolveAffixes(this.progressStore.getSelectedAffixes());
    const mult = computeAffixMultiplier(activeObjs);
    this.affixMultBadge.textContent = `词缀倍率 x${mult.toFixed(2)}`;

    this.affixGrid.innerHTML = '';
    for (const affix of ENDLESS_AFFIXES) {
      const isOn = selectedIds.has(affix.id);
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.dataset.affixId = affix.id;
      chip.className = `affix-chip${isOn ? ' active' : ''}`;

      const pct = Math.round(affix.scoreDelta * 100);
      const pctStr = pct >= 0 ? `+${pct}%` : `${pct}%`;

      chip.innerHTML = `
        <div class="affix-chip-top">
          <span>${affix.icon} ${affix.name}</span>
          <span class="affix-delta${pct < 0 ? ' neg' : ''}">${pctStr}</span>
        </div>
        <span class="affix-chip-desc">${affix.description}</span>
      `;

      chip.addEventListener('click', () => {
        this.progressStore.toggleEndlessAffix(affix.id);
        this.renderAffixes();
        this.updateBriefBox(ENDLESS_LEVEL);
      });

      this.affixGrid.appendChild(chip);
    }
  }

  private renderHangar(): void {
    const equipped = this.progressStore.getSelectedSkin();
    this.skinGrid.innerHTML = '';

    for (const skin of SLEIGH_SKINS) {
      const unlocked = this.progressStore.isSkinUnlocked(skin.id);
      const isEquipped = equipped.id === skin.id;

      const card = document.createElement('button');
      card.type = 'button';
      card.dataset.skinId = skin.id;
      card.disabled = !unlocked;
      card.className = `skin-card${skin.id === 'legend' ? ' flagship-skin' : ''}${
        isEquipped ? ' equipped' : ''
      }${unlocked ? '' : ' locked'}`;

      const top = document.createElement('div');
      top.className = 'skin-preview-row';

      const thumb = document.createElement('img');
      thumb.src = ASSET_MANIFEST.sprites[skin.sprite];
      thumb.alt = skin.name;
      thumb.className = 'skin-thumb';

      const pill = document.createElement('span');
      pill.className = `skin-status-pill ${
        isEquipped ? 'equipped' : unlocked ? 'unlocked' : 'locked'
      }`;
      pill.textContent = isEquipped
        ? '✓ 已装备'
        : unlocked
          ? '点击装备'
          : `🔒 ${skin.unlockHint}`;

      top.append(thumb, pill);

      const name = document.createElement('div');
      name.className = 'skin-name';
      name.textContent = skin.name;

      const perk = document.createElement('div');
      perk.className = 'skin-perk';
      perk.textContent = skin.perkSummary;

      card.append(top, name, perk);

      if (unlocked) {
        card.addEventListener('click', () => {
          const nextSkin = this.actions.onSelectSkin(skin.id);
          this.syncEquippedSkinHeader(nextSkin);
          this.renderHangar();
        });
      }

      this.skinGrid.appendChild(card);
    }
  }

  private renderLevelSelector(): void {
    const totals = this.progressStore.getTotalCampaignStars();
    this.totalStarsBadge.textContent = `⭐ ${totals.earned} / ${totals.max}`;

    this.levelGrid.innerHTML = '';
    for (const lvl of ALL_SELECTABLE_LEVELS) {
      const record = this.progressStore.getRecord(lvl.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.levelId = lvl.id;
      const isBoss = lvl.bossMaxHp !== null;
      const isEndless = lvl.stageNumber === null;
      btn.className = `level-card${isBoss ? ' boss-card' : ''}${
        isEndless ? ' endless-card' : ''
      }${lvl.id === this.selectedLevelId ? ' selected' : ''}`;

      const topRow = document.createElement('div');
      topRow.className = 'level-card-top';

      const numTag = document.createElement('span');
      numTag.className = 'level-num-tag';
      numTag.textContent = isBoss
        ? `第 ${lvl.stageNumber} 关 · BOSS`
        : lvl.stageNumber !== null
          ? `第 ${lvl.stageNumber} 关`
          : '词缀挑战模式';

      const starsSpan = document.createElement('span');
      starsSpan.className = 'level-stars-mini';
      if (lvl.stageNumber !== null) {
        starsSpan.innerHTML = [1, 2, 3]
          .map((n) => (n <= record.stars ? '★' : '<span class="dim">★</span>'))
          .join('');
      } else {
        starsSpan.textContent = record.bestScore > 0 ? `🏆 ${record.bestScore}` : '⚙️ 自定义词缀';
      }

      topRow.append(numTag, starsSpan);

      const nameEl = document.createElement('div');
      nameEl.className = 'level-card-name';
      nameEl.textContent = lvl.name;

      const goalEl = document.createElement('div');
      goalEl.className = 'level-card-goal';
      goalEl.textContent = isBoss
        ? `🛸 击落 ${lvl.bossMaxHp} HP · ${lvl.durationSec}s`
        : lvl.targetDeliveries !== null
          ? `🏠 目标 ${lvl.targetDeliveries} 栋 · ${lvl.durationSec}s`
          : '🔥 自由组合词缀倍率冲高分';

      btn.append(topRow, nameEl, goalEl);

      btn.addEventListener('click', () => {
        this.selectedLevelId = lvl.id;
        const selected = this.actions.onSelectLevel(lvl.id);
        this.renderLevelSelector();
        this.renderAffixes();
        this.updateBriefBox(selected);
        this.updateStartButtonLabel();
      });

      this.levelGrid.appendChild(btn);
    }

    const activeLevel =
      ALL_SELECTABLE_LEVELS.find((l) => l.id === this.selectedLevelId) ??
      ALL_SELECTABLE_LEVELS[0];
    this.updateBriefBox(activeLevel);
  }

  private updateBriefBox(lvl: LevelConfig): void {
    const rec = this.progressStore.getRecord(lvl.id);
    this.briefTitle.textContent =
      lvl.bossMaxHp !== null
        ? `🛸 第 ${lvl.stageNumber} 关 · ${lvl.name}`
        : lvl.stageNumber !== null
          ? `第 ${lvl.stageNumber} 关 · ${lvl.name}`
          : `🌌 ${lvl.name}`;
    this.briefTag.textContent = lvl.featureTag;
    this.briefDesc.textContent = lvl.subtitle;

    const bestText = rec.bestScore > 0 ? ` · 最高：${rec.bestScore} 分` : '';
    if (lvl.bossMaxHp !== null) {
      this.briefMeta.textContent = `🎯 限时 ${lvl.durationSec}s 击落 ${lvl.bossMaxHp} HP 飞艇 · 击败解锁「破晓极光战橇」${bestText}`;
    } else if (lvl.targetDeliveries !== null) {
      this.briefMeta.textContent = `🎯 ${lvl.durationSec}s 内点亮 ${lvl.targetDeliveries} 栋小屋 · ⭐⭐⭐ 三星线：${lvl.threeStarScore} 分${bestText}`;
    } else {
      const affixes = resolveAffixes(this.progressStore.getSelectedAffixes());
      const mult = computeAffixMultiplier(affixes);
      this.briefMeta.textContent = `🎯 已启 ${affixes.length} 个词缀 · 当前积分倍率 x${mult.toFixed(2)}${bestText}`;
    }
  }

  private updateStartButtonLabel(): void {
    if (!this.assetsReady) return;
    const lvl =
      ALL_SELECTABLE_LEVELS.find((l) => l.id === this.selectedLevelId) ??
      ALL_SELECTABLE_LEVELS[0];
    this.btnStart.textContent =
      lvl.bossMaxHp !== null
        ? `🛸 迎战 BOSS！第 ${lvl.stageNumber} 关 · ${lvl.name}`
        : lvl.stageNumber !== null
          ? `🎅 出发！第 ${lvl.stageNumber} 关 · ${lvl.name}`
          : '🌌 开启自定义词缀无尽夜!';
  }

  private renderEndStars(earned: number): void {
    this.endStarsRow.innerHTML = '';
    for (let i = 1; i <= 3; i += 1) {
      const span = document.createElement('span');
      span.className = i <= earned ? 'end-star' : 'end-star empty';
      span.style.animationDelay = `${(i - 1) * 0.12}s`;
      span.textContent = '⭐';
      this.endStarsRow.appendChild(span);
    }
  }

  private renderHearts(current: number, max: number): void {
    this.hudHearts.innerHTML = '';
    for (let i = 0; i < max; i += 1) {
      const img = document.createElement('img');
      img.src = './assets/sprites/heart.svg';
      img.alt = i < current ? '爱心' : '已损失爱心';
      img.className = i < current ? 'heart-icon' : 'heart-icon lost';
      this.hudHearts.appendChild(img);
    }
  }

  private bindSkillButtons(input: InputController): void {
    const wire = (btn: HTMLButtonElement, fn: () => void) => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        fn();
      });
    };
    wire(this.btnSkillDash, () => input.requestDash());
    wire(this.btnSkillShield, () => input.requestShield());
    wire(this.btnSkillElf, () => input.requestElf());
    wire(this.btnSkillRight, () => input.requestRightSkill());
  }

  private bindTouchDropButton(input: InputController): void {
    const dropBtn = this.mustGet('btn-touch-drop');
    dropBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      input.requestDrop();
    });
  }

  private tryLockLandscapeOnMobile(): void {
    const isTouchDevice =
      window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 960;
    if (!isTouchDevice) return;
    try {
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (mode: string) => Promise<void>;
      };
      if (orientation && typeof orientation.lock === 'function') {
        void orientation.lock('landscape').catch(() => {});
      }
    } catch {
      // Orientation lock is not supported on all mobile browsers (e.g., iOS Safari)
    }
  }

  private mustGet(id: string): HTMLElement {
    const el = document.getElementById(id);
    if (!el) {
      throw new Error(`找不到关键 UI 元素: #${id}`);
    }
    return el;
  }
}
