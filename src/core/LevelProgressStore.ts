import { ENDLESS_AFFIXES } from '../config/affixes';
import { CAMPAIGN_LEVELS } from '../config/levels';
import { getSkinById, SLEIGH_SKINS } from '../config/skins';
import type {
  EndlessAffixId,
  LevelProgressRecord,
  SleighSkinConfig,
  SleighSkinId
} from '../types/game';

const STORAGE_LEVEL_PROGRESS_KEY = 'santa_gift_drop_level_progress_v1';
const STORAGE_SKIN_KEY = 'santa_gift_drop_selected_skin_v1';
const STORAGE_META_KEY = 'santa_gift_drop_meta_v2';

type ProgressMap = Record<string, LevelProgressRecord>;

interface MetaProfile {
  tutorialCompleted: boolean;
  bossDefeated: boolean;
  cheatUnlockedAllSkins: boolean;
  endlessAffixes: EndlessAffixId[];
}

export class LevelProgressStore {
  private records: ProgressMap;
  private selectedSkinId: SleighSkinId;
  private meta: MetaProfile;

  constructor() {
    this.records = this.loadRecords();
    this.meta = this.loadMeta();
    this.selectedSkinId = this.loadSelectedSkin();
  }

  public isTutorialCompleted(): boolean {
    return this.meta.tutorialCompleted;
  }

  public isBossDefeated(): boolean {
    return this.meta.bossDefeated || this.getRecord('stage-6').cleared;
  }

  public isCheatUnlockedAllSkins(): boolean {
    return this.meta.cheatUnlockedAllSkins;
  }

  public redeemCheatCode(rawCode: string): { success: boolean; message: string } {
    const normalized = rawCode.trim().toLowerCase();
    if (!normalized) {
      return { success: false, message: '请输入作弊码后再兑换' };
    }
    if (normalized === 'taylor') {
      if (this.meta.cheatUnlockedAllSkins) {
        return {
          success: true,
          message: '✨ 作弊码 Taylor 已生效，全部 7 款雪橇均可自由装备！'
        };
      }
      this.meta.cheatUnlockedAllSkins = true;
      this.saveMeta();
      return {
        success: true,
        message: '🎉 作弊码 Taylor 生效！已解锁全部 7 款雪橇涂装与专属绝技！'
      };
    }
    return { success: false, message: '❌ 无效的作弊码，请检查拼写' };
  }

  public getSelectedAffixes(): EndlessAffixId[] {
    return [...this.meta.endlessAffixes];
  }

  public toggleEndlessAffix(affixId: EndlessAffixId): EndlessAffixId[] {
    const idx = this.meta.endlessAffixes.indexOf(affixId);
    if (idx >= 0) {
      this.meta.endlessAffixes.splice(idx, 1);
    } else {
      this.meta.endlessAffixes.push(affixId);
    }
    this.saveMeta();
    return this.getSelectedAffixes();
  }

  public getRecord(levelId: string): LevelProgressRecord {
    return (
      this.records[levelId] ?? {
        cleared: false,
        stars: 0,
        bestScore: 0
      }
    );
  }

  public recordResult(
    levelId: string,
    cleared: boolean,
    stars: number,
    score: number,
    options?: { tutorialCompleted?: boolean; bossDefeated?: boolean }
  ): { isNewBest: boolean; newlyUnlockedSkins: SleighSkinConfig[] } {
    const unlockedBefore = new Set(
      SLEIGH_SKINS.filter((s) => this.isSkinUnlocked(s.id)).map((s) => s.id)
    );

    const prev = this.getRecord(levelId);
    const isNewBest = score > prev.bestScore;

    this.records[levelId] = {
      cleared: prev.cleared || cleared,
      stars: Math.max(prev.stars, stars),
      bestScore: Math.max(prev.bestScore, score)
    };
    this.saveRecords();

    let metaChanged = false;
    if (options?.tutorialCompleted && !this.meta.tutorialCompleted) {
      this.meta.tutorialCompleted = true;
      metaChanged = true;
    }
    if (options?.bossDefeated && !this.meta.bossDefeated) {
      this.meta.bossDefeated = true;
      metaChanged = true;
    }
    if (metaChanged) {
      this.saveMeta();
    }

    const newlyUnlockedSkins = SLEIGH_SKINS.filter(
      (skin) => !unlockedBefore.has(skin.id) && this.isSkinUnlocked(skin.id)
    );

    // Auto-equip gifted Gingerbread Sleigh when completing Tutorial for the first time
    if (
      options?.tutorialCompleted &&
      newlyUnlockedSkins.some((s) => s.id === 'gingerbread') &&
      this.selectedSkinId === 'classic'
    ) {
      this.selectSkin('gingerbread');
    }

    return { isNewBest, newlyUnlockedSkins };
  }

  public getTotalCampaignStars(): { earned: number; max: number } {
    let earned = 0;
    for (const lvl of CAMPAIGN_LEVELS) {
      earned += this.getRecord(lvl.id).stars;
    }
    return {
      earned,
      max: CAMPAIGN_LEVELS.length * 3
    };
  }

  public isSkinUnlocked(skinId: SleighSkinId): boolean {
    if (this.meta.cheatUnlockedAllSkins) return true;
    const skin = getSkinById(skinId);
    if (skin.unlockType === 'default') return true;
    if (skin.unlockType === 'tutorial') return this.meta.tutorialCompleted;
    if (skin.unlockType === 'boss') {
      return (
        this.isBossDefeated() ||
        this.getTotalCampaignStars().earned >= skin.requiredStars
      );
    }
    return this.getTotalCampaignStars().earned >= skin.requiredStars;
  }

  public getSelectedSkin(): SleighSkinConfig {
    if (!this.isSkinUnlocked(this.selectedSkinId)) {
      this.selectedSkinId = 'classic';
    }
    return getSkinById(this.selectedSkinId);
  }

  public selectSkin(skinId: SleighSkinId): SleighSkinConfig {
    if (this.isSkinUnlocked(skinId)) {
      this.selectedSkinId = skinId;
      try {
        window.localStorage.setItem(STORAGE_SKIN_KEY, skinId);
      } catch {
        // Ignore storage write errors
      }
    }
    return this.getSelectedSkin();
  }

  public getRecommendedLevelId(): string {
    for (const lvl of CAMPAIGN_LEVELS) {
      if (!this.getRecord(lvl.id).cleared) {
        return lvl.id;
      }
    }
    return CAMPAIGN_LEVELS[0].id;
  }

  public resetAll(): void {
    this.records = {};
    this.meta = {
      tutorialCompleted: false,
      bossDefeated: false,
      cheatUnlockedAllSkins: false,
      endlessAffixes: []
    };
    this.selectedSkinId = 'classic';
    try {
      window.localStorage.removeItem(STORAGE_LEVEL_PROGRESS_KEY);
      window.localStorage.removeItem(STORAGE_SKIN_KEY);
      window.localStorage.removeItem(STORAGE_META_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  private loadRecords(): ProgressMap {
    try {
      const raw = window.localStorage.getItem(STORAGE_LEVEL_PROGRESS_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw) as ProgressMap;
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  private saveRecords(): void {
    try {
      window.localStorage.setItem(
        STORAGE_LEVEL_PROGRESS_KEY,
        JSON.stringify(this.records)
      );
    } catch {
      // Ignore storage failures
    }
  }

  private loadMeta(): MetaProfile {
    const fallback: MetaProfile = {
      tutorialCompleted: false,
      bossDefeated: false,
      cheatUnlockedAllSkins: false,
      endlessAffixes: []
    };
    try {
      const raw = window.localStorage.getItem(STORAGE_META_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<MetaProfile>;
      const validIds = new Set(ENDLESS_AFFIXES.map((a) => a.id));
      const affixes = Array.isArray(parsed.endlessAffixes)
        ? parsed.endlessAffixes.filter((id): id is EndlessAffixId => validIds.has(id))
        : [];
      return {
        tutorialCompleted: Boolean(parsed.tutorialCompleted),
        bossDefeated: Boolean(parsed.bossDefeated),
        cheatUnlockedAllSkins: Boolean(parsed.cheatUnlockedAllSkins),
        endlessAffixes: affixes
      };
    } catch {
      return fallback;
    }
  }

  private saveMeta(): void {
    try {
      window.localStorage.setItem(STORAGE_META_KEY, JSON.stringify(this.meta));
    } catch {
      // Ignore storage failures
    }
  }

  private loadSelectedSkin(): SleighSkinId {
    try {
      const raw = window.localStorage.getItem(STORAGE_SKIN_KEY) as SleighSkinId | null;
      if (raw && SLEIGH_SKINS.some((s) => s.id === raw)) {
        return raw;
      }
    } catch {
      // Ignore storage errors
    }
    return 'classic';
  }
}
