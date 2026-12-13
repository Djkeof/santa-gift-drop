import type { AssetLoader } from '../assets/AssetLoader';
import type { GameEngine } from '../core/GameEngine';
import type {
  GameSnapshot,
  GroundPropEntity,
  HouseWithChimney,
  TownsfolkEntity
} from '../types/game';

export class StreetRenderer {
  private readonly assets: AssetLoader;

  constructor(assets: AssetLoader) {
    this.assets = assets;
  }

  public drawBuildings(
    ctx: CanvasRenderingContext2D,
    snap: GameSnapshot,
    engine: GameEngine
  ): void {
    for (const house of snap.houses) {
      this.drawHouse(ctx, house, snap, engine);
    }
  }

  public drawStreetLife(ctx: CanvasRenderingContext2D, snap: GameSnapshot): void {
    const sidewalkY = snap.groundY + 12;

    // 1. Background street props (stalls, lamps, benches, postboxes)
    for (const prop of snap.groundProps) {
      if (prop.kind !== 'festiveTram') {
        this.drawGroundProp(ctx, prop, sidewalkY, snap.elapsed);
      }
    }

    // 2. Walking & cheering Christmas townsfolk
    for (const person of snap.townsfolk) {
      this.drawTownsfolk(ctx, person, sidewalkY + 8);
    }

    // 3. Foreground passing holiday tram on snowy avenue
    for (const prop of snap.groundProps) {
      if (prop.kind === 'festiveTram') {
        this.drawGroundProp(ctx, prop, sidewalkY + 14, snap.elapsed);
      }
    }
  }

  private drawHouse(
    ctx: CanvasRenderingContext2D,
    house: HouseWithChimney,
    snap: GameSnapshot,
    engine: GameEngine
  ): void {
    const baseY = snap.groundY;
    const chimneyRect = engine.getChimneyWorldRect(house);

    if (house.style === 'plazaTree') {
      this.drawPlazaTree(ctx, house, snap, chimneyRect);
      return;
    }

    const wallTop = baseY - house.bodyHeight;

    const treeSprite = this.assets.getSprite('tree');
    if (house.hasDecorTree && treeSprite) {
      ctx.drawImage(treeSprite, house.x - 24, baseY - 42, 40, 42);
    }
    const snowmanSprite = this.assets.getSprite('snowman');
    if (house.hasSnowman && snowmanSprite) {
      ctx.drawImage(snowmanSprite, house.x + house.width - 10, baseY - 34, 32, 34);
    }

    this.drawChimney(ctx, house, chimneyRect, snap.elapsed);

    if (house.style === 'apartment') {
      this.drawApartment(ctx, house, wallTop, baseY);
      return;
    }
    if (house.style === 'bakeryShop') {
      this.drawBakeryShop(ctx, house, wallTop, baseY);
      return;
    }
    if (house.style === 'cathedral') {
      this.drawCathedral(ctx, house, wallTop, baseY);
      return;
    }
    if (house.style === 'toyFactory') {
      this.drawToyFactory(ctx, house, wallTop, baseY, snap.elapsed);
      return;
    }

    // Classic Cottage, Gingerbread Candy House, and Clocktower
    ctx.fillStyle = house.wallColor;
    ctx.fillRect(house.x, wallTop, house.width, house.bodyHeight);

    ctx.strokeStyle =
      house.style === 'gingerbread' ? '#FFFBEB' : 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = house.style === 'gingerbread' ? 3 : 2;
    ctx.strokeRect(house.x + 1, wallTop + 1, house.width - 2, house.bodyHeight - 2);

    const overhang = house.style === 'clocktower' ? 6 : 10;
    const apexX = house.x + house.width * 0.5;
    const apexY = wallTop - house.roofHeight;

    ctx.fillStyle = house.roofColor;
    ctx.beginPath();
    ctx.moveTo(house.x - overhang, wallTop + 4);
    ctx.lineTo(apexX, apexY);
    ctx.lineTo(house.x + house.width + overhang, wallTop + 4);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = house.style === 'gingerbread' ? '#FFFDF7' : '#F8FBFF';
    ctx.lineWidth = house.style === 'gingerbread' ? 8 : 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(house.x - overhang, wallTop + 3);
    ctx.lineTo(apexX, apexY);
    ctx.lineTo(house.x + house.width + overhang, wallTop + 3);
    ctx.stroke();

    if (house.style === 'gingerbread') {
      const colors = ['#FF4D6D', '#22C55E', '#FFE066', '#38BDF8'];
      const count = 5;
      for (let i = 0; i < count; i += 1) {
        const cx = house.x + 16 + (i * (house.width - 32)) / (count - 1);
        ctx.fillStyle = colors[i % colors.length];
        ctx.beginPath();
        ctx.arc(cx, wallTop + 11, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (house.style === 'clocktower') {
      const clockY = wallTop + 34;
      ctx.save();
      ctx.fillStyle = house.delivered ? '#FFF8DC' : '#CBD5E1';
      ctx.strokeStyle = '#FFE066';
      ctx.lineWidth = 3;
      if (house.delivered) {
        ctx.shadowColor = '#FFE066';
        ctx.shadowBlur = 16;
      }
      ctx.beginPath();
      ctx.arc(apexX, clockY, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(apexX, clockY);
      ctx.lineTo(apexX, clockY - 11);
      ctx.moveTo(apexX, clockY);
      ctx.lineTo(apexX + 8, clockY + 3);
      ctx.stroke();
      ctx.restore();

      this.drawWindow(
        ctx,
        apexX - 14,
        wallTop + 72,
        28,
        30,
        house.delivered,
        house.deliveryGlow
      );
    } else {
      const winW = 24;
      const winH = 28;
      const winY = wallTop + Math.max(20, house.bodyHeight * 0.28);
      this.drawWindow(
        ctx,
        house.x + house.width * 0.22 - winW * 0.5,
        winY,
        winW,
        winH,
        house.delivered,
        house.deliveryGlow
      );
      this.drawWindow(
        ctx,
        house.x + house.width * 0.78 - winW * 0.5,
        winY,
        winW,
        winH,
        house.delivered,
        house.deliveryGlow
      );
    }

    this.drawFrontDoor(ctx, apexX, baseY, Math.min(36, house.bodyHeight * 0.44), house.style === 'gingerbread');
    this.drawDeliveredBadge(ctx, house, apexX, apexY - 26);
  }

  private drawApartment(
    ctx: CanvasRenderingContext2D,
    house: HouseWithChimney,
    wallTop: number,
    baseY: number
  ): void {
    const roofTop = wallTop - house.roofHeight;
    // Main multi-story block
    ctx.fillStyle = house.wallColor;
    ctx.fillRect(house.x, wallTop, house.width, house.bodyHeight);

    // Roof parapet + thick snow cap
    ctx.fillStyle = house.roofColor;
    ctx.fillRect(house.x - 4, roofTop, house.width + 8, house.roofHeight + 4);
    ctx.fillStyle = '#F8FBFF';
    ctx.fillRect(house.x - 5, roofTop - 3, house.width + 10, 6);

    // Multi-story apartment windows grid (3 cols x 3 or 4 rows)
    const rows = house.bodyHeight >= 150 ? 4 : 3;
    const cols = 3;
    const padX = 16;
    const gapX = (house.width - padX * 2 - cols * 22) / (cols - 1);
    const startY = wallTop + 14;
    const rowStep = (house.bodyHeight - 44) / rows;

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        // Leave bottom center for entrance lobby door
        if (r === rows - 1 && c === 1) continue;
        const wx = house.x + padX + c * (22 + gapX);
        const wy = startY + r * rowStep;
        this.drawWindow(ctx, wx, wy, 22, 22, house.delivered, house.deliveryGlow);
      }
    }

    // Lobby canopy & entrance door
    const cx = house.x + house.width * 0.5;
    ctx.fillStyle = '#991B1B';
    ctx.fillRect(cx - 19, baseY - 34, 38, 6);
    this.drawFrontDoor(ctx, cx, baseY, 30, false);
    this.drawDeliveredBadge(ctx, house, cx, roofTop - 26);
  }

  private drawBakeryShop(
    ctx: CanvasRenderingContext2D,
    house: HouseWithChimney,
    wallTop: number,
    baseY: number
  ): void {
    const roofTop = wallTop - house.roofHeight;
    const cx = house.x + house.width * 0.5;

    ctx.fillStyle = house.wallColor;
    ctx.fillRect(house.x, wallTop, house.width, house.bodyHeight);

    // Decorative cornice roof with snow
    ctx.fillStyle = house.roofColor;
    ctx.fillRect(house.x - 5, roofTop, house.width + 10, house.roofHeight + 2);
    ctx.fillStyle = '#F8FBFF';
    ctx.fillRect(house.x - 6, roofTop - 3, house.width + 12, 6);

    // Signboard on upper facade
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#FFE066';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - 46, wallTop + 8, 92, 20, 5);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = house.delivered ? '#FFE066' : '#CBD5E1';
    ctx.font = '800 11px "Segoe UI", sans-serif';
    ctx.fillText(house.id % 2 === 0 ? '★ TOY SHOP ★' : '★ BAKERY ★', cx, wallTop + 22);

    // Festive Red & White Striped Awning!
    const awningY = wallTop + 34;
    const stripes = 8;
    const sw = (house.width + 8) / stripes;
    for (let i = 0; i < stripes; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#E11D48' : '#FFFDF7';
      ctx.fillRect(house.x - 4 + i * sw, awningY, sw + 0.5, 13);
    }

    // Large Glowing Storefront Display Window + Door
    const displayW = house.width * 0.54;
    this.drawWindow(
      ctx,
      house.x + 12,
      awningY + 17,
      displayW,
      baseY - (awningY + 23),
      house.delivered,
      house.deliveryGlow
    );

    this.drawFrontDoor(ctx, house.x + house.width - 26, baseY, 36, false);
    this.drawDeliveredBadge(ctx, house, cx, roofTop - 26);
  }

  private drawCathedral(
    ctx: CanvasRenderingContext2D,
    house: HouseWithChimney,
    wallTop: number,
    baseY: number
  ): void {
    const cx = house.x + house.width * 0.5;
    const apexY = wallTop - house.roofHeight;

    // Main stone nave
    ctx.fillStyle = house.wallColor;
    ctx.fillRect(house.x, wallTop, house.width, house.bodyHeight);

    // Twin side mini-spires
    const spireW = 28;
    const spireH = 44;
    for (const sx of [house.x + 2, house.x + house.width - spireW - 2]) {
      ctx.fillStyle = '#475569';
      ctx.fillRect(sx, wallTop - 20, spireW, 24);
      ctx.fillStyle = house.roofColor;
      ctx.beginPath();
      ctx.moveTo(sx - 2, wallTop - 20);
      ctx.lineTo(sx + spireW * 0.5, wallTop - 20 - spireH);
      ctx.lineTo(sx + spireW + 2, wallTop - 20);
      ctx.closePath();
      ctx.fill();
    }

    // Grand central gable roof
    ctx.fillStyle = house.roofColor;
    ctx.beginPath();
    ctx.moveTo(house.x + 18, wallTop + 4);
    ctx.lineTo(cx, apexY);
    ctx.lineTo(house.x + house.width - 18, wallTop + 4);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#F8FBFF';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(house.x + 18, wallTop + 3);
    ctx.lineTo(cx, apexY);
    ctx.lineTo(house.x + house.width - 18, wallTop + 3);
    ctx.stroke();

    // Radiant Stained-Glass Rose Window!
    const roseY = wallTop + 34;
    ctx.save();
    if (house.delivered) {
      ctx.shadowColor = '#F472B6';
      ctx.shadowBlur = 22;
    }
    ctx.fillStyle = house.delivered ? '#FFE066' : '#1E293B';
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, roseY, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (house.delivered) {
      const petals = ['#FF4D6D', '#38BDF8', '#A855F7', '#4ADE80'];
      for (let i = 0; i < 8; i += 1) {
        const ang = (Math.PI * 2 * i) / 8;
        ctx.fillStyle = petals[i % petals.length];
        ctx.beginPath();
        ctx.arc(cx + Math.cos(ang) * 10, roseY + Math.sin(ang) * 10, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Tall Arched Gothic Side Windows
    for (const wx of [house.x + 16, house.x + house.width - 36]) {
      this.drawWindow(ctx, wx, wallTop + 56, 20, 40, house.delivered, house.deliveryGlow);
    }

    this.drawFrontDoor(ctx, cx, baseY, 42, false);
    this.drawDeliveredBadge(ctx, house, cx, apexY - 26);
  }

  private drawToyFactory(
    ctx: CanvasRenderingContext2D,
    house: HouseWithChimney,
    wallTop: number,
    baseY: number,
    elapsed: number
  ): void {
    const roofTop = wallTop - house.roofHeight;
    const cx = house.x + house.width * 0.5;

    ctx.fillStyle = house.wallColor;
    ctx.fillRect(house.x, wallTop, house.width, house.bodyHeight);

    // Sawtooth Festive Workshop Roof!
    const teeth = 3;
    const tw = house.width / teeth;
    ctx.fillStyle = house.roofColor;
    ctx.beginPath();
    ctx.moveTo(house.x, wallTop);
    for (let i = 0; i < teeth; i += 1) {
      ctx.lineTo(house.x + i * tw + tw * 0.7, roofTop);
      ctx.lineTo(house.x + (i + 1) * tw, wallTop);
    }
    ctx.closePath();
    ctx.fill();

    // Snow highlight along sawtooth edges
    ctx.strokeStyle = '#F8FBFF';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    for (let i = 0; i < teeth; i += 1) {
      ctx.moveTo(house.x + i * tw, wallTop);
      ctx.lineTo(house.x + i * tw + tw * 0.7, roofTop);
    }
    ctx.stroke();

    // Workshop banner + spinning gear emblem
    ctx.fillStyle = '#FFE066';
    ctx.font = '800 10px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚙ TOY FACTORY ⚙', cx, wallTop + 16);

    // Three wide industrial arched windows
    const winW = 32;
    const gap = (house.width - 28 - winW * 3) / 2;
    for (let i = 0; i < 3; i += 1) {
      const wx = house.x + 14 + i * (winW + gap);
      this.drawWindow(ctx, wx, wallTop + 26, winW, 32, house.delivered, house.deliveryGlow);
    }

    // Spinning mini toy gear when delivered
    if (house.delivered) {
      ctx.save();
      ctx.translate(house.x + 26, baseY - 22);
      ctx.rotate(elapsed * 3);
      ctx.strokeStyle = '#FFE066';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    this.drawFrontDoor(ctx, cx, baseY, 34, false);
    this.drawDeliveredBadge(ctx, house, cx, roofTop - 26);
  }

  private drawPlazaTree(
    ctx: CanvasRenderingContext2D,
    house: HouseWithChimney,
    snap: GameSnapshot,
    rect: { x: number; y: number; width: number; height: number }
  ): void {
    const cx = house.x + house.width * 0.5;
    const baseY = snap.groundY;

    if (!house.delivered) {
      const beam = ctx.createLinearGradient(0, rect.y - 85, 0, rect.y);
      beam.addColorStop(0, 'rgba(134, 239, 172, 0)');
      beam.addColorStop(1, 'rgba(255, 224, 102, 0.34)');
      ctx.fillStyle = beam;
      ctx.fillRect(rect.x, rect.y - 85, rect.width, 85);
    }

    const tiers = [
      { y: baseY - 38, w: 112, h: 46 },
      { y: baseY - 70, w: 88, h: 44 },
      { y: baseY - 102, w: 62, h: 42 }
    ];
    for (const t of tiers) {
      ctx.fillStyle = house.delivered ? '#16A34A' : '#14532D';
      ctx.beginPath();
      ctx.moveTo(cx - t.w * 0.5, t.y);
      ctx.lineTo(cx, t.y - t.h);
      ctx.lineTo(cx + t.w * 0.5, t.y);
      ctx.closePath();
      ctx.fill();
    }

    const ornamentColors = ['#FF3B5C', '#FFE066', '#38BDF8', '#F472B6'];
    for (let i = 0; i < 8; i += 1) {
      const ox = cx + Math.sin(i * 2.1) * (16 + (i % 3) * 14);
      const oy = baseY - 46 - i * 11;
      ctx.fillStyle = ornamentColors[i % ornamentColors.length];
      ctx.beginPath();
      ctx.arc(ox, oy, house.delivered ? 4.2 : 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    const star = this.assets.getSprite('star');
    if (star) {
      ctx.save();
      if (house.delivered) {
        ctx.shadowColor = '#FFE066';
        ctx.shadowBlur = 18;
      }
      ctx.drawImage(star, cx - 13, baseY - 156, 26, 26);
      ctx.restore();
    }

    ctx.fillStyle = house.delivered ? '#F59E0B' : '#991B1B';
    ctx.strokeStyle = '#FFE066';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(rect.x, baseY - 36, rect.width, 36, [8, 8, 0, 0]);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFBEB';
    ctx.font = '800 11px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(house.delivered ? '🎄 已点亮!' : '🎁 礼台', cx, baseY - 14);
  }

  private drawChimney(
    ctx: CanvasRenderingContext2D,
    house: HouseWithChimney,
    rect: { x: number; y: number; width: number; height: number },
    elapsed: number
  ): void {
    const kind = house.chimney.kind;

    if (kind === 'golden' && !house.delivered) {
      const beamGrad = ctx.createLinearGradient(0, rect.y - 75, 0, rect.y);
      beamGrad.addColorStop(0, 'rgba(255, 224, 102, 0)');
      beamGrad.addColorStop(1, 'rgba(255, 214, 70, 0.34)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(rect.x - 3, rect.y - 75, rect.width + 6, 75);
    }

    if (kind === 'golden') {
      ctx.fillStyle = '#E09F1F';
    } else if (kind === 'smoking') {
      ctx.fillStyle = '#475569';
    } else if (house.style === 'gingerbread') {
      ctx.fillStyle = '#D94862';
    } else if (house.style === 'toyFactory') {
      ctx.fillStyle = '#DC2626';
    } else {
      ctx.fillStyle = '#9E2A2B';
    }
    ctx.fillRect(rect.x, rect.y, rect.width, rect.height);

    // Candy-cane stripes on Toy Factory smokestack
    if (house.style === 'toyFactory' && kind !== 'golden') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(rect.x, rect.y + 8, rect.width, 5);
      ctx.fillRect(rect.x, rect.y + 20, rect.width, 5);
    }

    ctx.fillStyle =
      kind === 'golden' ? '#FFE066' : kind === 'smoking' ? '#64748B' : '#B93738';
    ctx.fillRect(rect.x - 4, rect.y - 5, rect.width + 8, 8);

    if (!house.chimney.isSmokingNow) {
      ctx.fillStyle = '#F8FBFF';
      ctx.fillRect(rect.x - 3, rect.y - 7, rect.width + 6, 3.5);
    }

    if (!house.delivered) {
      const cx = rect.x + rect.width * 0.5;
      if (kind === 'golden') {
        const star = this.assets.getSprite('star');
        const bob = Math.sin(elapsed * 4.5) * 4;
        if (star) {
          ctx.drawImage(star, cx - 11, rect.y - 32 + bob, 22, 22);
        }
      } else if (kind === 'smoking' && house.chimney.isSmokingNow) {
        const smoke = this.assets.getSprite('smoke');
        if (smoke) {
          ctx.save();
          ctx.translate(cx, rect.y - 22);
          ctx.rotate(-Math.PI / 2);
          ctx.drawImage(smoke, -14, -14, 28, 28);
          ctx.restore();
        }
      } else {
        const pulse = 0.45 + 0.35 * Math.sin(elapsed * 3.8 + house.id);
        ctx.fillStyle = `rgba(255, 243, 176, ${pulse.toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(cx - 6, rect.y - 18);
        ctx.lineTo(cx + 6, rect.y - 18);
        ctx.lineTo(cx, rect.y - 11);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  private drawGroundProp(
    ctx: CanvasRenderingContext2D,
    prop: GroundPropEntity,
    groundLineY: number,
    elapsed: number
  ): void {
    const x = prop.x;
    const y = groundLineY;

    if (prop.kind === 'lampPost') {
      const poleTop = y - prop.height;
      // Soft golden lamp light cone onto snowy sidewalk
      const cone = ctx.createRadialGradient(x, poleTop + 6, 2, x, poleTop + 26, 46);
      cone.addColorStop(0, 'rgba(255, 232, 138, 0.48)');
      cone.addColorStop(0.55, 'rgba(255, 224, 102, 0.14)');
      cone.addColorStop(1, 'rgba(255, 224, 102, 0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.arc(x, poleTop + 24, 46, 0, Math.PI * 2);
      ctx.fill();

      // Cast iron pole
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(x - 2, poleTop, 4, prop.height);
      ctx.fillRect(x - 6, y - 4, 12, 4);
      // Glowing lantern head
      ctx.fillStyle = '#FFE885';
      ctx.beginPath();
      ctx.arc(x, poleTop + 2, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.moveTo(x - 8, poleTop - 2);
      ctx.lineTo(x, poleTop - 9);
      ctx.lineTo(x + 8, poleTop - 2);
      ctx.closePath();
      ctx.fill();
      // Festive red ribbon bow
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(x - 5, poleTop + 14, 10, 4);
      return;
    }

    if (prop.kind === 'marketStall') {
      const w = prop.width;
      const h = prop.height;
      const topY = y - h;
      // Wooden posts & counter
      ctx.fillStyle = '#78350F';
      ctx.fillRect(x + 4, topY + 12, 4, h - 12);
      ctx.fillRect(x + w - 8, topY + 12, 4, h - 12);
      ctx.fillStyle = '#92400E';
      ctx.fillRect(x + 2, y - 20, w - 4, 20);
      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 2, y - 20, w - 4, 20);

      // Warm cozy interior light & steaming cocoa cups
      ctx.fillStyle = 'rgba(255, 214, 102, 0.25)';
      ctx.fillRect(x + 8, topY + 14, w - 16, h - 34);
      ctx.fillStyle = '#FF4D6D';
      ctx.fillRect(x + 16, y - 26, 6, 6);
      ctx.fillStyle = '#FFE066';
      ctx.fillRect(x + 28, y - 26, 6, 6);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(x + 40, y - 26, 6, 6);

      // Striped Holiday Market Canopy
      const stripes = 6;
      const sw = w / stripes;
      for (let i = 0; i < stripes; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? '#DC2626' : '#16A34A';
        ctx.fillRect(x + i * sw, topY, sw + 0.5, 13);
      }
      // Twinkling string lights under canopy
      for (let i = 0; i < 5; i += 1) {
        const blink = 0.55 + 0.45 * Math.sin(elapsed * 6 + i);
        ctx.fillStyle = `rgba(255, 240, 150, ${blink.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x + 10 + i * 12, topY + 15, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    if (prop.kind === 'bench') {
      ctx.fillStyle = '#7C2D12';
      ctx.fillRect(x, y - 16, prop.width, 5);
      ctx.fillRect(x, y - 9, prop.width, 4);
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(x + 5, y - 16, 3, 16);
      ctx.fillRect(x + prop.width - 8, y - 16, 3, 16);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(x, y - 18, prop.width, 2.5);
      return;
    }

    if (prop.kind === 'postbox') {
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.roundRect(x, y - 28, 16, 28, [7, 7, 1, 1]);
      ctx.fill();
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(x + 3, y - 21, 10, 3);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(x + 8, y - 28, 8, Math.PI, 0);
      ctx.fill();
      return;
    }

    // Vintage Red Christmas Tram / Holiday Bus driving along snowy street!
    const w = prop.width;
    const h = prop.height;
    const topY = y - h;
    const movingRight = prop.speedOffset < 0;

    ctx.save();
    ctx.fillStyle = '#DC2626';
    ctx.strokeStyle = '#FFE066';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, topY + 6, w, h - 12, 8);
    ctx.fill();
    ctx.stroke();

    // Snow-topped roof & festive garland
    ctx.fillStyle = '#F8FBFF';
    ctx.fillRect(x + 6, topY + 3, w - 12, 4);

    // Warm lit passenger windows
    for (let i = 0; i < 4; i += 1) {
      ctx.fillStyle = '#FFE885';
      ctx.fillRect(x + 10 + i * 20, topY + 13, 14, 13);
    }

    // Glowing headlight beam
    const headX = movingRight ? x + w : x;
    ctx.fillStyle = 'rgba(255, 245, 175, 0.36)';
    ctx.beginPath();
    ctx.moveTo(headX, topY + 28);
    ctx.lineTo(headX + (movingRight ? 36 : -36), topY + 16);
    ctx.lineTo(headX + (movingRight ? 36 : -36), topY + 38);
    ctx.closePath();
    ctx.fill();

    // Wheels
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(x + 20, y - 5, 6, 0, Math.PI * 2);
    ctx.arc(x + w - 20, y - 5, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawTownsfolk(
    ctx: CanvasRenderingContext2D,
    person: TownsfolkEntity,
    feetY: number
  ): void {
    const s = person.scale;
    const isCheering = person.cheerTimer > 0;
    const hop = isCheering
      ? Math.abs(Math.sin(person.walkPhase)) * 8
      : Math.abs(Math.sin(person.walkPhase)) * 2;
    const py = feetY - hop;

    ctx.save();
    ctx.translate(person.x, py);

    // Shadow on snow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, hop, 7 * s, 2.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Walking legs
    const legSwing = Math.sin(person.walkPhase) * 3.5 * s;
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.6 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2 * s, -9 * s);
    ctx.lineTo(-2 * s - legSwing, 0);
    ctx.moveTo(2 * s, -9 * s);
    ctx.lineTo(2 * s + legSwing, 0);
    ctx.stroke();

    // Winter Coat Body
    ctx.fillStyle = person.coatColor;
    ctx.beginPath();
    ctx.moveTo(-6.5 * s, -8 * s);
    ctx.lineTo(-4.5 * s, -22 * s);
    ctx.lineTo(4.5 * s, -22 * s);
    ctx.lineTo(6.5 * s, -8 * s);
    ctx.closePath();
    ctx.fill();

    // Scarf
    ctx.fillStyle = person.hatColor;
    ctx.fillRect(-5 * s, -22 * s, 10 * s, 3 * s);

    // Arms: raised waving when cheering!
    ctx.strokeStyle = person.coatColor;
    ctx.lineWidth = 2.6 * s;
    ctx.beginPath();
    if (isCheering) {
      const wave = Math.sin(person.walkPhase * 1.4) * 3;
      ctx.moveTo(-4 * s, -19 * s);
      ctx.lineTo(-10 * s, -29 * s + wave);
      ctx.moveTo(4 * s, -19 * s);
      ctx.lineTo(10 * s, -29 * s - wave);
    } else {
      ctx.moveTo(-4 * s, -19 * s);
      ctx.lineTo(-8 * s, -12 * s);
      ctx.moveTo(4 * s, -19 * s);
      ctx.lineTo(8 * s, -12 * s);
    }
    ctx.stroke();

    // Head + Pom-Pom Winter Hat
    ctx.fillStyle = '#FDE2C8';
    ctx.beginPath();
    ctx.arc(0, -26 * s, 4.6 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = person.hatColor;
    ctx.beginPath();
    ctx.arc(0, -27.5 * s, 4.8 * s, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, -32.5 * s, 2 * s, 0, Math.PI * 2);
    ctx.fill();

    // Warm Handheld Lantern
    if (person.hasLantern && !isCheering) {
      ctx.fillStyle = 'rgba(255, 224, 102, 0.35)';
      ctx.beginPath();
      ctx.arc(9 * s, -11 * s, 9 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFE066';
      ctx.beginPath();
      ctx.arc(9 * s, -11 * s, 2.8 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating Cheer Emote Bubble above happy townsfolk!
    if (isCheering) {
      ctx.font = '800 12px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFE066';
      ctx.fillText(person.emote, 0, -38 * s);
    }

    ctx.restore();
  }

  private drawWindow(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    delivered: boolean,
    glow: number
  ): void {
    if (delivered) {
      ctx.save();
      ctx.shadowColor = '#FFD166';
      ctx.shadowBlur = 14 * glow;
      ctx.fillStyle = '#FFE07D';
      ctx.fillRect(x, y, w, h);
      ctx.restore();
    } else {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(x, y, w, h);
    }

    ctx.strokeStyle = delivered ? '#9C6644' : '#334155';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(x, y, w, h);
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y);
    ctx.lineTo(x + w * 0.5, y + h);
    ctx.moveTo(x, y + h * 0.5);
    ctx.lineTo(x + w, y + h * 0.5);
    ctx.stroke();
  }

  private drawFrontDoor(
    ctx: CanvasRenderingContext2D,
    centerX: number,
    baseY: number,
    doorH: number,
    isGingerbread: boolean
  ): void {
    const doorW = 22;
    const doorX = centerX - doorW * 0.5;
    const doorY = baseY - doorH;
    ctx.fillStyle = isGingerbread ? '#7C2D12' : '#5C3A21';
    ctx.beginPath();
    ctx.roundRect(doorX, doorY, doorW, doorH, [9, 9, 0, 0]);
    ctx.fill();

    ctx.strokeStyle = '#2DB064';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(centerX, doorY + 12, 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#FF3B5C';
    ctx.beginPath();
    ctx.arc(centerX, doorY + 7, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawDeliveredBadge(
    ctx: CanvasRenderingContext2D,
    house: HouseWithChimney,
    centerX: number,
    topY: number
  ): void {
    if (!house.delivered) return;
    const bellSprite = this.assets.getSprite('bell');
    const popScale = 0.75 + 0.25 * house.deliveryGlow;
    if (bellSprite) {
      const size = 22 * popScale;
      ctx.drawImage(bellSprite, centerX - size * 0.5, topY, size, size);
    }
  }
}
