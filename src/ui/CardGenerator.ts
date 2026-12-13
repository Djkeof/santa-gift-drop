import type { AssetLoader } from '../assets/AssetLoader';
import type { GameStatsSummary } from '../types/game';

export class CardGenerator {
  public static generatePostcardDataUrl(
    summary: GameStatsSummary,
    assets: AssetLoader
  ): string {
    const W = 760;
    const H = 1040;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    const theme = summary.level.skyTheme;

    // 1. Festive Night Sky Gradient
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, theme.top);
    bg.addColorStop(0.55, theme.mid);
    bg.addColorStop(1, '#091124');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // 2. Soft Aurora Ribbon
    const aurora = ctx.createLinearGradient(0, 120, W, 380);
    aurora.addColorStop(0, 'rgba(255, 224, 102, 0.05)');
    aurora.addColorStop(0.45, theme.auroraTop);
    aurora.addColorStop(0.85, theme.auroraBottom);
    aurora.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = aurora;
    ctx.beginPath();
    ctx.moveTo(0, 190);
    ctx.bezierCurveTo(220, 110, 520, 290, W, 170);
    ctx.lineTo(W, 380);
    ctx.bezierCurveTo(500, 440, 240, 290, 0, 360);
    ctx.closePath();
    ctx.fill();

    // 3. Decorative Snowflakes & Stars
    for (let i = 0; i < 72; i += 1) {
      const sx = ((i * 197) % (W - 40)) + 20;
      const sy = ((i * 311) % (H - 60)) + 20;
      const r = 1.4 + (i % 4) * 0.9;
      ctx.fillStyle = `rgba(255, 250, 225, ${(0.25 + (i % 5) * 0.14).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Ornate Golden Double Border
    ctx.strokeStyle = 'rgba(255, 224, 102, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(24, 24, W - 48, H - 48, 30);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(36, 36, W - 72, H - 72, 24);
    ctx.stroke();

    // 5. Header Title
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFE066';
    ctx.font = '700 20px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('MERRY CHRISTMAS · 平安夜极光派送战绩', W * 0.5, 92);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 42px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('圣诞老人空投礼物', W * 0.5, 148);

    // 6. Moonlit Sleigh Emblem
    const emblemCx = W * 0.5;
    const emblemCy = 278;
    const halo = ctx.createRadialGradient(emblemCx, emblemCy, 20, emblemCx, emblemCy, 128);
    halo.addColorStop(0, 'rgba(255, 246, 209, 0.34)');
    halo.addColorStop(0.65, 'rgba(255, 224, 102, 0.10)');
    halo.addColorStop(1, 'rgba(255, 224, 102, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(emblemCx, emblemCy, 128, 0, Math.PI * 2);
    ctx.fill();

    const sleighSprite = assets.getSprite(summary.skin.sprite);
    if (sleighSprite) {
      ctx.drawImage(sleighSprite, emblemCx - 135, emblemCy - 60, 270, 118);
    }

    ctx.fillStyle = '#BAE6FD';
    ctx.font = '700 20px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`座驾：${summary.skin.name}`, W * 0.5, 370);

    // 7. Stage & Stars / Rank Banner
    const stageLine = summary.level.isTutorial
      ? '🎓 驯鹿飞行学院 · 毕业认证'
      : summary.level.bossMaxHp !== null
        ? `🛸 第 ${summary.level.stageNumber} 关 · ${summary.level.name}`
        : summary.level.stageNumber !== null
          ? `🗺️ 第 ${summary.level.stageNumber} 关 · ${summary.level.name}`
          : `🌌 ${summary.level.name}`;

    ctx.fillStyle = '#FFF3B0';
    ctx.font = '800 28px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(stageLine, W * 0.5, 424);

    if (summary.level.stageNumber !== null) {
      const starsStr = [1, 2, 3]
        .map((n) => (n <= summary.starsEarned ? '⭐' : '☆'))
        .join('  ');
      ctx.font = '900 42px "Segoe UI", sans-serif';
      ctx.fillStyle = '#FFE066';
      ctx.fillText(starsStr, W * 0.5, 484);
    } else {
      ctx.font = '900 34px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillStyle = '#FFE066';
      ctx.fillText(`评级 ${summary.rank} · ${summary.rankTitle}`, W * 0.5, 480);
    }

    // 8. Active Affixes Badges (if Endless)
    let gridTopY = 524;
    if (summary.activeAffixes.length > 0) {
      const affixLabel = summary.activeAffixes
        .map((a) => `${a.icon}${a.name}`)
        .join('  ·  ');
      ctx.fillStyle = 'rgba(255, 224, 102, 0.14)';
      ctx.beginPath();
      ctx.roundRect(70, 504, W - 140, 38, 19);
      ctx.fill();
      ctx.fillStyle = '#FDE68A';
      ctx.font = '700 18px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(`挑战词缀：${affixLabel}`, W * 0.5, 529);
      gridTopY = 562;
    }

    // 9. Stats 2x2 Glass Grid
    const cells = [
      { label: '本局总得分', value: `${summary.score}`, highlight: true },
      {
        label: summary.bossDefeated ? 'BOSS 战果' : '点亮温暖小屋',
        value: summary.bossDefeated
          ? `击落飞艇 + ${summary.deliveredCount}栋`
          : `${summary.deliveredCount} 栋`,
        highlight: false
      },
      { label: '最高连击', value: `x${summary.maxCombo}`, highlight: false },
      {
        label: '称号 / 得分倍率',
        value: `${summary.rank} · x${summary.scoreMultiplier.toFixed(2)}`,
        highlight: false
      }
    ];

    const cardW = 304;
    const cardH = 112;
    const gap = 22;
    const startX = (W - (cardW * 2 + gap)) * 0.5;

    cells.forEach((cell, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = startX + col * (cardW + gap);
      const y = gridTopY + row * (cardH + gap);

      ctx.fillStyle = cell.highlight
        ? 'rgba(255, 224, 102, 0.16)'
        : 'rgba(255, 255, 255, 0.08)';
      ctx.strokeStyle = cell.highlight
        ? 'rgba(255, 224, 102, 0.55)'
        : 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, cardW, cardH, 20);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#CBD5E1';
      ctx.font = '600 19px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(cell.label, x + cardW * 0.5, y + 38);

      ctx.fillStyle = cell.highlight ? '#FFE066' : '#FFFFFF';
      ctx.font = '900 32px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(cell.value, x + cardW * 0.5, y + 84);
    });

    // 10. Festive Greeting Footer
    const footerY = gridTopY + cardH * 2 + gap + 58;
    const blessing = summary.bossDefeated
      ? '“寒霜飞艇已被星光击碎，愿你的圣诞夜满载欢笑与奇迹！”'
      : summary.cleared
        ? '“每一扇被点亮的暖窗，都藏着送给你的冬日好运。圣诞快乐！”'
        : '“风雪虽大，驯鹿仍为你闪耀！祝你平安喜乐，再接再厉！”';

    ctx.fillStyle = '#FCE7F3';
    ctx.font = '700 22px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(blessing, W * 0.5, footerY);

    const today = new Date();
    const dateStr = `${today.getFullYear()}.${String(today.getMonth() + 1).padStart(
      2,
      '0'
    )}.${String(today.getDate()).padStart(2, '0')}`;
    ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
    ctx.font = '600 17px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(
      `🎄 Santa Gift Drop · 圣诞限定成绩贺卡 · ${dateStr}`,
      W * 0.5,
      H - 64
    );

    return canvas.toDataURL('image/png');
  }

  public static downloadDataUrl(dataUrl: string, filename: string): void {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  public static async shareOrDownload(
    dataUrl: string,
    summary: GameStatsSummary
  ): Promise<'shared' | 'downloaded'> {
    const filename = `santa-card-${summary.level.id}-${summary.score}.png`;
    try {
      if (navigator.share && navigator.canShare) {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const file = new File([blob], filename, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: '圣诞老人空投礼物 · 我的圣诞成绩贺卡',
            text: `我在《圣诞老人空投礼物》拿下了 ${summary.score} 分（${summary.rankTitle}）！祝你圣诞快乐！`,
            files: [file]
          });
          return 'shared';
        }
      }
    } catch {
      // User cancelled share sheet or unsupported: fallback to direct download
    }
    CardGenerator.downloadDataUrl(dataUrl, filename);
    return 'downloaded';
  }
}
