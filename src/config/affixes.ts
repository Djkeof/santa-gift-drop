import type { EndlessAffixConfig, EndlessAffixId } from '../types/game';

export const ENDLESS_AFFIXES: readonly EndlessAffixConfig[] = [
  {
    id: 'gale',
    icon: '🌪️',
    name: '极夜狂风',
    description: '风力翻倍且高频突变，极致考验提前量',
    scoreDelta: 0.25
  },
  {
    id: 'owlSwarm',
    icon: '🦉',
    name: '双倍敌潮',
    description: '机动敌群刷新提速 40%，夜枭与冰蝠蜂拥而至',
    scoreDelta: 0.3
  },
  {
    id: 'smokyTown',
    icon: '💨',
    name: '浓烟围城',
    description: '超半数烟囱剧烈喷烟，精准抓隙方能连击',
    scoreDelta: 0.2
  },
  {
    id: 'glassCannon',
    icon: '💔',
    name: '一击必破',
    description: '初始仅 1 颗守护爱心，护盾与冲刺决定生死',
    scoreDelta: 0.5
  },
  {
    id: 'rapidSkills',
    icon: '⚡',
    name: '极速狂飙',
    description: '所有主动技能冷却减半，但卷轴速度 +20%',
    scoreDelta: 0.15
  },
  {
    id: 'eternalFever',
    icon: '🔥',
    name: '无限狂热',
    description: '娱乐词缀：全程金色狂热与极速装填（得分 -15%）',
    scoreDelta: -0.15
  }
];

export function resolveAffixes(ids: readonly EndlessAffixId[]): EndlessAffixConfig[] {
  const idSet = new Set(ids);
  return ENDLESS_AFFIXES.filter((a) => idSet.has(a.id));
}

export function computeAffixMultiplier(affixes: readonly EndlessAffixConfig[]): number {
  const raw = affixes.reduce((acc, item) => acc + item.scoreDelta, 1.0);
  return Math.max(0.5, Math.round(raw * 100) / 100);
}
