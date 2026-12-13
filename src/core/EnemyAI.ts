import type {
  BossAirshipState,
  GiftEntity,
  HazardEntity,
  LevelConfig,
  SleighState
} from '../types/game';

export interface EnemyAIContext {
  worldWidth: number;
  worldHeight: number;
  groundY: number;
  sleigh: SleighState;
  gifts: readonly GiftEntity[];
  level: LevelConfig;
  timeScale: number; // < 1 when slowed by Aurora Frost Pulse
  spawnOrb: (x: number, y: number, vx: number, vy: number) => void;
}

export function updateHazardAI(
  hz: HazardEntity,
  rawDt: number,
  ctx: EnemyAIContext
): void {
  const dt = rawDt * ctx.timeScale;
  const sleighCx = ctx.sleigh.x + ctx.sleigh.width * 0.5;
  const sleighCy = ctx.sleigh.y + ctx.sleigh.height * 0.5;
  const minY = 72;
  const maxY = Math.max(180, ctx.groundY - 120);

  hz.phase += dt * (hz.kind === 'iceBat' ? 8.5 : hz.kind === 'owl' ? 5.2 : 2.8);

  if (hz.behavior === 'orb') {
    const dy = sleighCy - hz.y;
    hz.vy += Math.max(-120, Math.min(120, dy * 0.65)) * dt;
    hz.vy = Math.max(-190, Math.min(190, hz.vy));
    hz.x += hz.vx * dt;
    hz.y += hz.vy * dt;
    if (hz.x < -80 || hz.x > ctx.worldWidth + 120 || hz.y < -60 || hz.y > ctx.groundY) {
      hz.active = false;
    }
    return;
  }

  if (hz.behavior === 'giftHunter') {
    // Goblin Glider: actively hunts falling gifts in mid-air or swoops toward sleigh!
    let targetX = sleighCx;
    let targetY = sleighCy + 30;
    let bestDist = 420;

    for (const g of ctx.gifts) {
      if (!g.active) continue;
      const d = Math.hypot(g.x - hz.x, g.y - hz.y);
      if (d < bestDist) {
        bestDist = d;
        targetX = g.x;
        targetY = g.y;
      }
    }

    const dx = targetX - hz.x;
    const dy = targetY - hz.y;
    const desiredVx = dx < 40 ? -hz.speedX * 1.15 : Math.min(hz.speedX * 0.75, dx * 2.1);
    const desiredVy = Math.max(-220, Math.min(220, dy * 2.4));

    hz.vx += (desiredVx - hz.vx) * Math.min(1, dt * 4.5);
    hz.vy += (desiredVy - hz.vy) * Math.min(1, dt * 5.0);
    hz.x += hz.vx * dt;
    hz.y = Math.max(minY, Math.min(maxY, hz.y + hz.vy * dt));
    return;
  }

  if (hz.behavior === 'bouncer') {
    // Yeti Balloon: patrols back-and-forth while executing dramatic vertical bounces & tossing snowballs!
    const leftBound = Math.max(76, ctx.worldWidth * 0.16);
    const rightBound = Math.min(ctx.worldWidth - 76, ctx.worldWidth * 0.88);
    const patrolSpeed = hz.speedX * 0.74;

    if (hz.patrolBouncesLeft > 0) {
      hz.vx = hz.patrolDir * patrolSpeed;
      hz.x += hz.vx * dt;
      if (hz.patrolDir === -1 && hz.x <= leftBound) {
        hz.x = leftBound;
        hz.patrolDir = 1;
        hz.patrolBouncesLeft -= 1;
      } else if (hz.patrolDir === 1 && hz.x >= rightBound) {
        hz.x = rightBound;
        hz.patrolDir = -1;
        hz.patrolBouncesLeft -= 1;
      }
    } else {
      hz.vx = -hz.speedX;
      hz.x += hz.vx * dt;
    }

    const bounceArc = Math.abs(Math.sin(hz.phase * 0.9)) * 84;
    hz.y = Math.max(minY, Math.min(maxY, hz.baseY + 42 - bounceArc));

    if (hz.x > 60 && hz.x < ctx.worldWidth - 40) {
      hz.shootCooldown -= dt;
      if (hz.shootCooldown <= 0) {
        hz.shootCooldown = 2.5 + Math.random() * 1.1;
        const dx = sleighCx - hz.x;
        const dy = sleighCy - hz.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const orbSpeed = 240 + ctx.level.hazards.speedBonus * 0.45;
        ctx.spawnOrb(hz.x, hz.y + 8, (dx / dist) * orbSpeed, (dy / dist) * orbSpeed);
      }
    }
    return;
  }

  if (hz.behavior === 'batDart') {
    // Ice Bat: fast darting bursts with sharp sine fluttering
    const burst = 1 + 0.45 * Math.max(0, Math.sin(hz.phase * 0.7));
    hz.vx = -hz.speedX * 1.18 * burst;
    hz.vy = Math.sin(hz.phase * 1.35) * 195;
    hz.x += hz.vx * dt;
    hz.y = Math.max(minY, Math.min(maxY, hz.y + hz.vy * dt));
    return;
  }

  if (hz.behavior === 'swoop') {
    const distX = hz.x - sleighCx;
    if (!hz.swoopTriggered && distX < 360 && distX > -20) {
      hz.swoopTriggered = true;
      hz.vx = -(hz.speedX * 1.48);
      const aimDy = sleighCy - hz.y;
      hz.vy = Math.max(-195, Math.min(195, aimDy * 1.45));
    } else if (!hz.swoopTriggered) {
      hz.vx = -hz.speedX;
      const trackDy = sleighCy - hz.y;
      hz.vy += Math.max(-280, Math.min(280, trackDy * 2.2)) * dt;
      hz.vy *= 0.94;
    } else {
      hz.vy *= 0.985;
    }

    hz.x += hz.vx * dt;
    hz.y = Math.max(minY, Math.min(maxY, hz.y + hz.vy * dt));
    return;
  }

  if (hz.behavior === 'patrol') {
    const leftBound = Math.max(70, ctx.worldWidth * 0.14);
    const rightBound = Math.min(ctx.worldWidth - 70, ctx.worldWidth * 0.88);
    const patrolSpeed = hz.speedX * 0.82;

    if (hz.patrolBouncesLeft > 0) {
      hz.vx = hz.patrolDir * patrolSpeed;
      hz.x += hz.vx * dt;

      if (hz.patrolDir === -1 && hz.x <= leftBound) {
        hz.x = leftBound;
        hz.patrolDir = 1;
        hz.patrolBouncesLeft -= 1;
      } else if (hz.patrolDir === 1 && hz.x >= rightBound) {
        hz.x = rightBound;
        hz.patrolDir = -1;
        hz.patrolBouncesLeft -= 1;
      }
    } else {
      hz.vx = -hz.speedX * 1.1;
      hz.x += hz.vx * dt;
    }

    const verticalWave = Math.sin(hz.phase * 0.85) * 44;
    hz.y = Math.max(minY, Math.min(maxY, hz.baseY + verticalWave));

    if (
      ctx.level.hazards.canShootOrbs &&
      hz.kind === 'snowCloud' &&
      hz.x > 60 &&
      hz.x < ctx.worldWidth - 40
    ) {
      hz.shootCooldown -= dt;
      if (hz.shootCooldown <= 0) {
        hz.shootCooldown = 2.6 + Math.random() * 1.2;
        const dx = sleighCx - hz.x;
        const dy = sleighCy - hz.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const orbSpeed = 235 + ctx.level.hazards.speedBonus * 0.5;
        ctx.spawnOrb(hz.x, hz.y + 12, (dx / dist) * orbSpeed, (dy / dist) * orbSpeed);
      }
    }
    return;
  }

  // 'zigzag'
  hz.vx = -hz.speedX * 1.12;
  hz.vy = Math.cos(hz.phase) * 165;
  hz.x += hz.vx * dt;
  hz.y = Math.max(minY, Math.min(maxY, hz.y + hz.vy * dt));
}

export function updateBossAirshipAI(
  boss: BossAirshipState,
  rawDt: number,
  ctx: EnemyAIContext
): void {
  if (!boss.active) return;
  const dt = rawDt * ctx.timeScale;

  boss.phaseTimer += dt;
  if (boss.hitFlashTimer > 0) {
    boss.hitFlashTimer = Math.max(0, boss.hitFlashTimer - rawDt);
  }
  if (boss.dashTimer > 0) {
    boss.dashTimer = Math.max(0, boss.dashTimer - dt);
  }

  boss.enraged = boss.hp <= Math.ceil(boss.maxHp * 0.5);

  const leftBound = Math.max(110, ctx.worldWidth * 0.24);
  const rightBound = Math.min(ctx.worldWidth - 105, ctx.worldWidth * 0.86);
  const topBound = Math.max(135, ctx.worldHeight * 0.23);
  const bottomBound = Math.max(topBound + 70, ctx.groundY - 195);

  if (boss.x > rightBound + 4) {
    boss.vx = -220;
    boss.vy = 0;
    boss.x += boss.vx * dt;
    return;
  }

  if (boss.phaseTimer > 4.2 && boss.dashTimer <= 0) {
    boss.phaseTimer = 0;
    boss.dashTimer = 1.15;
    if (Math.random() < 0.55) {
      boss.patrolDirX = boss.patrolDirX === 1 ? -1 : 1;
    }
    boss.patrolDirY = boss.patrolDirY === 1 ? -1 : 1;
  }

  const speedMult = (boss.enraged ? 1.38 : 1.0) * (boss.dashTimer > 0 ? 1.65 : 1.0);
  boss.vx = boss.patrolDirX * 145 * speedMult;
  boss.vy =
    boss.patrolDirY * 72 * speedMult + Math.sin(boss.phaseTimer * 3.1) * 42;

  boss.x += boss.vx * dt;
  boss.y += boss.vy * dt;

  if (boss.x <= leftBound) {
    boss.x = leftBound;
    boss.patrolDirX = 1;
  } else if (boss.x >= rightBound) {
    boss.x = rightBound;
    boss.patrolDirX = -1;
  }

  if (boss.y <= topBound) {
    boss.y = topBound;
    boss.patrolDirY = 1;
  } else if (boss.y >= bottomBound) {
    boss.y = bottomBound;
    boss.patrolDirY = -1;
  }

  boss.fireCooldown -= dt;
  if (boss.fireCooldown <= 0) {
    boss.fireCooldown = boss.enraged ? 1.75 : 2.45;
    const sleighCx = ctx.sleigh.x + ctx.sleigh.width * 0.5;
    const sleighCy = ctx.sleigh.y + ctx.sleigh.height * 0.5;
    const muzzleX = boss.x - boss.width * 0.36;
    const muzzleY = boss.y + boss.height * 0.25;
    const dx = sleighCx - muzzleX;
    const dy = sleighCy - muzzleY;
    const baseAngle = Math.atan2(dy, dx);
    const orbSpeed = boss.enraged ? 285 : 245;

    if (boss.enraged) {
      for (const offset of [-0.17, 0.17]) {
        const ang = baseAngle + offset;
        ctx.spawnOrb(
          muzzleX,
          muzzleY,
          Math.cos(ang) * orbSpeed,
          Math.sin(ang) * orbSpeed
        );
      }
    } else {
      ctx.spawnOrb(
        muzzleX,
        muzzleY,
        Math.cos(baseAngle) * orbSpeed,
        Math.sin(baseAngle) * orbSpeed
      );
    }
  }
}
