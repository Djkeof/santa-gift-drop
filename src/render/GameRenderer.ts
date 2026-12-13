import type { AssetLoader } from '../assets/AssetLoader';
import { GAME_CONFIG } from '../config/constants';
import type { GameEngine } from '../core/GameEngine';
import type {
  BossAirshipState,
  CollectibleEntity,
  ElfHelperState,
  GameSnapshot,
  GiftEntity,
  HazardEntity,
  HomingFirework
} from '../types/game';
import { StreetRenderer } from './StreetRenderer';

interface StarPoint {
  rx: number;
  ry: number;
  size: number;
  twinkleOffset: number;
}

export class GameRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly assets: AssetLoader;
  private readonly streetRenderer: StreetRenderer;
  private readonly stars: StarPoint[] = [];
  private dpr = 1;

  constructor(canvas: HTMLCanvasElement, assets: AssetLoader) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('无法初始化 Canvas 2D 渲染上下文');
    }
    this.ctx = context;
    this.assets = assets;
    this.streetRenderer = new StreetRenderer(assets);

    for (let i = 0; i < 65; i += 1) {
      this.stars.push({
        rx: Math.random(),
        ry: Math.random() * 0.58,
        size: 0.9 + Math.random() * 1.9,
        twinkleOffset: Math.random() * Math.PI * 2
      });
    }
  }

  public resize(width: number, height: number): void {
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(width * this.dpr);
    this.canvas.height = Math.round(height * this.dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
  }

  public render(engine: GameEngine): void {
    const snap = engine.getSnapshot();
    const ctx = this.ctx;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    if (snap.screenShake > 0.2) {
      const dx = (Math.random() - 0.5) * snap.screenShake * 1.4;
      const dy = (Math.random() - 0.5) * snap.screenShake * 1.4;
      ctx.translate(dx, dy);
    }

    this.drawNightSky(snap);
    this.drawParallaxHills(snap);
    this.drawGroundSnow(snap);
    this.streetRenderer.drawBuildings(ctx, snap, engine);
    this.streetRenderer.drawStreetLife(ctx, snap);

    if (snap.phase === 'playing') {
      this.drawTrajectoryGuide(engine, snap.feverTimer > 0, snap.skin.trailColor);
    }

    for (const item of snap.collectibles) {
      this.drawCollectible(item);
    }

    if (snap.boss && snap.boss.active) {
      this.drawBossAirship(snap.boss, snap.elapsed);
    }

    for (const rocket of snap.rockets) {
      this.drawFireworkRocket(rocket);
    }

    for (const hz of snap.hazards) {
      this.drawHazard(hz, snap.elapsed, snap.freezeTimer > 0);
    }

    for (const gift of snap.gifts) {
      this.drawGift(gift);
    }

    this.drawDashGhosts(snap);
    this.drawSleigh(snap);

    if (snap.elf.active) {
      this.drawElfHelper(snap.elf);
    }

    this.drawParticles(snap);
    this.drawSnowflakes(snap);

    if (snap.freezeTimer > 0) {
      ctx.fillStyle = `rgba(56, 189, 248, ${(Math.min(0.16, snap.freezeTimer * 0.06)).toFixed(3)})`;
      ctx.fillRect(0, 0, snap.worldWidth, snap.worldHeight);
    }

    this.drawFloatingTexts(snap);

    if (snap.phase === 'playing' && snap.tutorial) {
      this.drawTutorialChecklist(snap);
    } else if (snap.phase === 'playing' && snap.introBannerTimer > 0) {
      this.drawIntroBanner(snap);
    }

    ctx.restore();
  }

  private drawNightSky(snap: GameSnapshot): void {
    const { ctx } = this;
    const { worldWidth: w, worldHeight: h, elapsed, feverTimer, level } = snap;
    const theme = level.skyTheme;

    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    if (feverTimer > 0) {
      skyGrad.addColorStop(0, '#160D33');
      skyGrad.addColorStop(0.5, '#251C57');
      skyGrad.addColorStop(1, '#1F3E5A');
    } else {
      skyGrad.addColorStop(0, theme.top);
      skyGrad.addColorStop(0.55, theme.mid);
      skyGrad.addColorStop(1, theme.bottom);
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    for (const s of this.stars) {
      const alpha = 0.35 + 0.6 * (0.5 + 0.5 * Math.sin(elapsed * 2.2 + s.twinkleOffset));
      ctx.fillStyle = `rgba(255, 250, 225, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.rx * w, s.ry * h, s.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    const auroraGrad = ctx.createLinearGradient(0, h * 0.08, 0, h * 0.38);
    if (feverTimer > 0) {
      auroraGrad.addColorStop(0, 'rgba(255, 209, 102, 0)');
      auroraGrad.addColorStop(0.35, 'rgba(255, 117, 159, 0.22)');
      auroraGrad.addColorStop(0.7, 'rgba(114, 239, 221, 0.15)');
      auroraGrad.addColorStop(1, 'rgba(114, 239, 221, 0)');
    } else {
      auroraGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      auroraGrad.addColorStop(0.38, theme.auroraTop);
      auroraGrad.addColorStop(0.72, theme.auroraBottom);
      auroraGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    }
    ctx.fillStyle = auroraGrad;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.12);
    for (let x = 0; x <= w; x += 40) {
      const topWave =
        Math.sin(x * 0.006 + elapsed * 0.7) * 18 +
        Math.cos(x * 0.012 - elapsed * 0.45) * 12;
      ctx.lineTo(x, h * 0.13 + topWave);
    }
    for (let x = w; x >= 0; x -= 40) {
      const bottomWave =
        Math.sin(x * 0.005 - elapsed * 0.55) * 20 +
        Math.cos(x * 0.01 + elapsed * 0.35) * 12;
      ctx.lineTo(x, h * 0.33 + bottomWave);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const moonX = w * 0.84;
    const moonY = Math.max(76, h * 0.15);
    const moonR = w < 540 ? 26 : 36;
    const halo = ctx.createRadialGradient(
      moonX,
      moonY,
      moonR * 0.4,
      moonX,
      moonY,
      moonR * 3.1
    );
    halo.addColorStop(0, 'rgba(255, 246, 209, 0.45)');
    halo.addColorStop(0.5, 'rgba(255, 240, 185, 0.12)');
    halo.addColorStop(1, 'rgba(255, 240, 185, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR * 3.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFF8DC';
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawParallaxHills(snap: GameSnapshot): void {
    const { ctx } = this;
    const { worldWidth: w, groundY, elapsed, scrollSpeed, level } = snap;
    const offsetSlow = (elapsed * scrollSpeed * 0.14) % 320;
    const offsetMid = (elapsed * scrollSpeed * 0.28) % 240;

    ctx.fillStyle = level.skyTheme.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    for (let x = -320; x <= w + 320; x += 160) {
      const px = x - offsetSlow;
      ctx.quadraticCurveTo(px + 80, groundY - 125, px + 160, groundY - 68);
    }
    ctx.lineTo(w, groundY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = level.skyTheme.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    for (let x = -240; x <= w + 240; x += 120) {
      const px = x - offsetMid;
      ctx.quadraticCurveTo(px + 60, groundY - 72, px + 120, groundY - 36);
    }
    ctx.lineTo(w, groundY);
    ctx.closePath();
    ctx.fill();
  }

  private drawGroundSnow(snap: GameSnapshot): void {
    const { ctx } = this;
    const { worldWidth: w, worldHeight: h, groundY } = snap;

    const snowGrad = ctx.createLinearGradient(0, groundY - 6, 0, h);
    snowGrad.addColorStop(0, '#EEF6FF');
    snowGrad.addColorStop(0.35, '#D7E8FA');
    snowGrad.addColorStop(1, '#B4CEE8');
    ctx.fillStyle = snowGrad;
    ctx.fillRect(0, groundY, w, h - groundY);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, groundY - 3, w, 6);
  }

  private drawTrajectoryGuide(
    engine: GameEngine,
    isFever: boolean,
    trailColor: string
  ): void {
    const { ctx } = this;
    const points = engine.computeTrajectoryPreview(10, 0.062);
    for (let i = 1; i < points.length; i += 1) {
      const ratio = 1 - i / points.length;
      ctx.save();
      ctx.globalAlpha = isFever ? ratio * 0.72 : ratio * 0.48;
      ctx.fillStyle = isFever ? '#FFE066' : trailColor;
      ctx.beginPath();
      ctx.arc(points[i].x, points[i].y, 2.6 * ratio + 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawDashGhosts(snap: GameSnapshot): void {
    const { ctx } = this;
    const sprite =
      this.assets.getSprite(snap.skin.sprite) ?? this.assets.getSprite('santaSleigh');
    if (!sprite) return;

    for (const g of snap.dashGhosts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, g.alpha * 0.48);
      ctx.translate(g.x + snap.sleigh.width * 0.5, g.y + snap.sleigh.height * 0.5);
      ctx.rotate(g.tilt);
      ctx.drawImage(
        sprite,
        -snap.sleigh.width * 0.5,
        -snap.sleigh.height * 0.5,
        snap.sleigh.width,
        snap.sleigh.height
      );
      ctx.restore();
    }
  }

  private drawElfHelper(elf: ElfHelperState): void {
    const { ctx } = this;
    const sprite = this.assets.getSprite('elfHelper');
    const size = 48;

    ctx.save();
    ctx.translate(elf.x, elf.y);
    ctx.shadowColor = '#86EFAC';
    ctx.shadowBlur = 16;

    if (sprite) {
      ctx.drawImage(sprite, -size * 0.5, -size * 0.5, size, size);
    }

    // Small elf duration bar beneath
    const ratio = Math.max(0, elf.timer / elf.maxTimer);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    ctx.fillRect(-18, size * 0.5 + 2, 36, 4);
    ctx.fillStyle = '#86EFAC';
    ctx.fillRect(-18, size * 0.5 + 2, 36 * ratio, 4);
    ctx.restore();
  }

  private drawBossAirship(boss: BossAirshipState, elapsed: number): void {
    const { ctx } = this;
    const sprite = this.assets.getSprite('bossAirship');

    ctx.save();
    ctx.translate(boss.x, boss.y);

    const auraRadius = Math.max(boss.width, boss.height) * 0.72;
    const aura = ctx.createRadialGradient(0, 0, 12, 0, 0, auraRadius);
    aura.addColorStop(
      0,
      boss.hitFlashTimer > 0
        ? 'rgba(255, 255, 255, 0.55)'
        : boss.enraged
          ? 'rgba(255, 45, 85, 0.42)'
          : 'rgba(168, 85, 247, 0.30)'
    );
    aura.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, auraRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    if (boss.vx > 20) {
      ctx.scale(-1, 1);
    }
    if (boss.hitFlashTimer > 0) {
      ctx.shadowColor = '#FFFFFF';
      ctx.shadowBlur = 24;
    } else if (boss.enraged) {
      ctx.shadowColor = '#FF3B5C';
      ctx.shadowBlur = 20;
    }

    if (sprite) {
      ctx.drawImage(
        sprite,
        -boss.width * 0.5,
        -boss.height * 0.5,
        boss.width,
        boss.height
      );
    }
    ctx.restore();

    const arrowBob = Math.sin(elapsed * 7) * 4;
    ctx.fillStyle = '#FFE066';
    ctx.beginPath();
    ctx.moveTo(-7, -boss.height * 0.5 - 12 + arrowBob);
    ctx.lineTo(7, -boss.height * 0.5 - 12 + arrowBob);
    ctx.lineTo(0, -boss.height * 0.5 - 3 + arrowBob);
    ctx.closePath();
    ctx.fill();

    const barW = Math.max(108, boss.width * 0.75);
    const barH = 9;
    const barX = -barW * 0.5;
    const barY = -boss.height * 0.5 - 29;
    const hpRatio = Math.max(0, boss.hp / boss.maxHp);

    ctx.fillStyle = 'rgba(10, 16, 34, 0.85)';
    ctx.beginPath();
    ctx.roundRect(barX - 2, barY - 2, barW + 4, barH + 4, 6);
    ctx.fill();

    ctx.fillStyle = boss.enraged ? '#FF3B5C' : '#F43F5E';
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW * hpRatio, barH, 4);
    ctx.fill();

    ctx.font = '800 11px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFF3B0';
    ctx.fillText(
      boss.enraged
        ? `🔥 狂暴飞艇 ${boss.hp}/${boss.maxHp}`
        : `🛸 暗影飞艇 ${boss.hp}/${boss.maxHp}`,
      0,
      barY - 5
    );

    ctx.restore();
  }

  private drawFireworkRocket(rocket: HomingFirework): void {
    const { ctx } = this;
    ctx.save();
    ctx.translate(rocket.x, rocket.y);
    ctx.shadowColor = rocket.color;
    ctx.shadowBlur = 16;
    ctx.fillStyle = rocket.color;
    ctx.beginPath();
    ctx.arc(0, 0, rocket.damage >= 2 ? 7 : 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawSleigh(snap: GameSnapshot): void {
    const { ctx } = this;
    const { sleigh, feverTimer, skin } = snap;

    const bobY = Math.sin(sleigh.bobPhase) * 4.5;
    const cx = sleigh.x + sleigh.width * 0.5;
    const cy = sleigh.y + sleigh.height * 0.5 + bobY;

    const blinking =
      sleigh.invulnerableTimer > 0 &&
      sleigh.dashActiveTimer <= 0 &&
      Math.floor(sleigh.invulnerableTimer * 12) % 2 === 0;

    if (!blinking) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(sleigh.tilt);

      if (feverTimer > 0) {
        ctx.shadowColor = '#FFE066';
        ctx.shadowBlur = 24;
      } else if (skin.id !== 'classic') {
        ctx.shadowColor = skin.trailColor;
        ctx.shadowBlur = 14;
      }

      const sleighSprite =
        this.assets.getSprite(skin.sprite) ?? this.assets.getSprite('santaSleigh');
      if (sleighSprite) {
        ctx.drawImage(
          sleighSprite,
          -sleigh.width * 0.5,
          -sleigh.height * 0.5,
          sleigh.width,
          sleigh.height
        );
      } else {
        ctx.fillStyle = skin.accentColor;
        ctx.fillRect(
          -sleigh.width * 0.5,
          -sleigh.height * 0.5,
          sleigh.width,
          sleigh.height
        );
      }
      ctx.restore();
    }

    // Active Q Christmas Shield Dome!
    if (sleigh.shieldActiveTimer > 0) {
      ctx.save();
      const pulse = 1 + Math.sin(snap.elapsed * 9) * 0.04;
      ctx.translate(cx, cy);
      ctx.scale(pulse, pulse);
      const rx = sleigh.width * 0.58;
      const ry = sleigh.height * 0.68;

      const shieldGrad = ctx.createRadialGradient(0, 0, ry * 0.4, 0, 0, rx);
      shieldGrad.addColorStop(0, 'rgba(103, 232, 249, 0.04)');
      shieldGrad.addColorStop(0.75, 'rgba(56, 189, 248, 0.22)');
      shieldGrad.addColorStop(1, 'rgba(186, 230, 253, 0.55)');

      ctx.fillStyle = shieldGrad;
      ctx.strokeStyle = '#7DD3FC';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (sleigh.reloadCooldown > 0) {
      const maxCd =
        (feverTimer > 0
          ? GAME_CONFIG.reloadCooldownFever
          : GAME_CONFIG.reloadCooldownNormal) * skin.reloadMultiplier;
      const progress = 1 - Math.min(1, sleigh.reloadCooldown / maxCd);
      const barW = 46;
      const barX = cx - barW * 0.5;
      const barY = sleigh.y + sleigh.height + bobY + 4;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.6)';
      ctx.fillRect(barX, barY, barW, 4);
      ctx.fillStyle = feverTimer > 0 ? '#FFE066' : skin.trailColor;
      ctx.fillRect(barX, barY, barW * progress, 4);
    }
  }

  private drawGift(gift: GiftEntity): void {
    const { ctx } = this;
    const sprite = this.assets.getSprite(gift.sprite);
    const size = gift.radius * 2;

    ctx.save();
    ctx.translate(gift.x, gift.y);
    ctx.rotate(gift.rotation);

    if (gift.isFeverGift || gift.ignoreWind) {
      ctx.shadowColor = gift.ignoreWind ? '#67E8F9' : '#FFE066';
      ctx.shadowBlur = 14;
    }

    if (sprite) {
      ctx.drawImage(sprite, -gift.radius, -gift.radius, size, size);
    } else {
      ctx.fillStyle = '#EF476F';
      ctx.fillRect(-gift.radius, -gift.radius, size, size);
    }
    ctx.restore();
  }

  private drawCollectible(item: CollectibleEntity): void {
    const { ctx } = this;
    const sprite = this.assets.getSprite(item.kind);
    const size = item.radius * 2;

    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.shadowColor =
      item.kind === 'star'
        ? '#FFE066'
        : item.kind === 'heart'
          ? '#FF5C77'
          : '#FFD166';
    ctx.shadowBlur = 16;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.arc(0, 0, item.radius + 5, 0, Math.PI * 2);
    ctx.fill();

    if (sprite) {
      ctx.drawImage(sprite, -item.radius, -item.radius, size, size);
    }
    ctx.restore();
  }

  private drawHazard(hz: HazardEntity, elapsed: number, isFrozen: boolean): void {
    const { ctx } = this;
    const sprite = this.assets.getSprite(hz.kind);

    ctx.save();
    ctx.translate(hz.x, hz.y);

    const auraRadius = hz.width * 0.72;
    const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, auraRadius);
    if (isFrozen || hz.kind === 'frostOrb') {
      aura.addColorStop(0, 'rgba(56, 189, 248, 0.48)');
      aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
    } else if (hz.swoopTriggered || hz.kind === 'goblinGlider') {
      aura.addColorStop(0, 'rgba(255, 45, 85, 0.42)');
      aura.addColorStop(1, 'rgba(255, 45, 85, 0)');
    } else if (hz.behavior === 'patrol' || hz.behavior === 'bouncer') {
      aura.addColorStop(0, 'rgba(251, 191, 36, 0.28)');
      aura.addColorStop(1, 'rgba(251, 191, 36, 0)');
    } else {
      aura.addColorStop(0, 'rgba(255, 92, 119, 0.28)');
      aura.addColorStop(1, 'rgba(255, 92, 119, 0)');
    }

    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, auraRadius, 0, Math.PI * 2);
    ctx.fill();

    if (hz.kind === 'frostOrb') {
      ctx.rotate(elapsed * 6);
    } else if (hz.vx > 15) {
      ctx.scale(-1, 1);
    }

    if (sprite) {
      ctx.drawImage(sprite, -hz.width * 0.5, -hz.height * 0.5, hz.width, hz.height);
    }
    ctx.restore();
  }

  private drawParticles(snap: GameSnapshot): void {
    const { ctx } = this;
    for (const p of snap.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawSnowflakes(snap: GameSnapshot): void {
    const { ctx } = this;
    for (const f of snap.snowflakes) {
      ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawFloatingTexts(snap: GameSnapshot): void {
    const { ctx } = this;
    for (const ft of snap.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.alpha);
      ctx.textAlign = 'center';
      ctx.font = `800 ${Math.round(18 * ft.scale)}px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(10, 18, 36, 0.85)';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);

      if (ft.subText) {
        ctx.font = `700 ${Math.round(12 * ft.scale)}px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
        ctx.lineWidth = 3;
        ctx.strokeText(ft.subText, ft.x, ft.y + 17);
        ctx.fillStyle = '#F8FAFC';
        ctx.fillText(ft.subText, ft.x, ft.y + 17);
      }
      ctx.restore();
    }
  }

  private drawTutorialChecklist(snap: GameSnapshot): void {
    const t = snap.tutorial;
    if (!t) return;
    const { ctx } = this;
    const w = snap.worldWidth;

    const items = [
      { done: t.moved, text: 'WASD / 方向键 / 拖动 移动雪橇' },
      {
        done: t.delivered >= t.requiredDeliveries,
        text: `空格 / 左键 空投点亮小屋 (${t.delivered}/${t.requiredDeliveries})`
      },
      { done: t.dashed, text: '按 Shift 或点「冲刺」释放极光冲刺' },
      { done: t.shielded, text: '按 Q 或点「护盾」展开圣诞护盾' },
      { done: t.summonedElf, text: '按 E 或点「精灵」召唤圣诞精灵' },
      { done: t.usedRightSkill, text: '鼠标右键 或点「绝技」释放雪橇技能' }
    ];

    const boxW = Math.min(w - 28, 345);
    const boxH = 26 + items.length * 22 + 12;
    const boxX = w - boxW - 14;
    const boxY = 66;

    ctx.save();
    ctx.fillStyle = 'rgba(10, 22, 46, 0.84)';
    ctx.strokeStyle = 'rgba(134, 239, 172, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 16);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFE066';
    ctx.font = '800 13px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('🎓 教学清单 · 全部完成即赠「姜饼驯鹿雪橇」', boxX + 12, boxY + 21);

    items.forEach((item, idx) => {
      const y = boxY + 43 + idx * 22;
      ctx.fillStyle = item.done ? '#86EFAC' : '#E2E8F0';
      ctx.font = `${item.done ? '700' : '600'} 12px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.fillText(`${item.done ? '✅' : '⬜'} ${item.text}`, boxX + 12, y);
    });
    ctx.restore();
  }

  private drawIntroBanner(snap: GameSnapshot): void {
    const { ctx } = this;
    const { worldWidth: w, worldHeight: h, introBannerTimer, level } = snap;

    const fadeIn = Math.min(1, (2.6 - introBannerTimer) / 0.35);
    const fadeOut = Math.min(1, introBannerTimer / 0.6);
    const alpha = Math.max(0, Math.min(fadeIn, fadeOut));

    const boxW = Math.min(w - 32, 420);
    const boxH = 76;
    const boxX = (w - boxW) * 0.5;
    const boxY = Math.max(92, h * 0.24);

    ctx.save();
    ctx.globalAlpha = alpha;

    ctx.fillStyle =
      level.bossMaxHp !== null
        ? 'rgba(42, 10, 32, 0.88)'
        : 'rgba(10, 20, 42, 0.84)';
    ctx.strokeStyle =
      level.bossMaxHp !== null
        ? 'rgba(255, 77, 109, 0.78)'
        : 'rgba(255, 224, 102, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 18);
    ctx.fill();
    ctx.stroke();

    const title =
      level.bossMaxHp !== null
        ? `🛸 BOSS 终战 · ${level.name}`
        : level.stageNumber !== null
          ? `第 ${level.stageNumber} 关 · ${level.name}`
          : `🌌 ${level.name}`;

    const goalText =
      level.bossMaxHp !== null
        ? `轰炸飞艇顶盖或点亮礼台发射礼花弹，击落 ${level.bossMaxHp} HP 飞艇！`
        : level.targetDeliveries !== null
          ? `目标：点亮 ${level.targetDeliveries} 栋小屋 · ${level.featureTag}`
          : `${level.featureTag} · 当前倍率 x${snap.scoreMultiplier.toFixed(2)}`;

    ctx.textAlign = 'center';
    ctx.fillStyle = level.bossMaxHp !== null ? '#FF8FA3' : '#FFE066';
    ctx.font = '900 18px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(title, w * 0.5, boxY + 31);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 12.5px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(goalText, w * 0.5, boxY + 55);

    ctx.restore();
  }
}
