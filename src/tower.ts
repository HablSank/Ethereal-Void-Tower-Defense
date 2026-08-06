import { Enemy } from './enemy';
import { soundManager } from './audio';

export type TowerType = 'emitter' | 'suppressor' | 'sniper' | 'support' | 'miner' | 'flak';

export interface Projectile {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  targetEnemy?: Enemy;
  speed: number;
  damage: number;
  pierceShield: boolean;
  color: string;
  radius: number;
  homing: boolean;
  isBleed?: boolean;
  isStun?: boolean;
  owner?: Tower;
  isFlak?: boolean;
  // Flak AoE splash properties
  flakBlastRadius?: number;
  flakAoE?: boolean;
  // Lane AOE (Emitter) properties
  damagesAll?: boolean;
  direction?: { x: number; y: number };
  beamWidth?: number;
  maxTravel?: number;
  traveled?: number;
  hitEnemies?: Set<Enemy>;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  maxLife: number;
  size: number;
}

export interface Effect {
  type: 'ring' | 'text' | 'laser';
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  text?: string;
  x2?: number;
  y2?: number;
}

export class Tower {
  x: number;
  y: number;
  type: TowerType;
  baseDamage: number;
  baseRange: number;
  baseFireRate: number;
  damage: number;
  range: number;
  fireRate: number;
  cost: number;
  level: number = 1;
  kills: number = 0;
  cooldown: number = 0;
  color: string;
  beamTarget: Enemy | null = null;
  minerTimer: number = 0;
  pulseTimer: number = 0;
  rotation: number = 0;

  fireRateMultiplier: number = 1;
  rangeMultiplier: number = 1;
  buffSources: number = 0;

  static maxLimits: Record<TowerType, number> = {
    emitter: 50,
    suppressor: 50,
    sniper: 50,
    support: 50,
    miner: 50,
    flak: 50
  };

  static supportBuffInfo = (level: number): string => `+${10 + level * 5}% ATK SPD`;

  static passiveDescriptions: Record<TowerType, { passive: string; nextPassive: string }> = {
    emitter: {
      passive: 'Fires a piercing laser down a straight lane, damaging ALL enemies in the beam.',
      nextPassive: 'Lvl 2: +25% damage. Lvl 3: Applies Bleed (DoT) to hit enemies.'
    },
    suppressor: {
      passive: 'Emits a periodic shockwave that damages and slows all enemies in its radius.',
      nextPassive: 'Lvl 3: Shockwave melts enemy shields.'
    },
    sniper: {
      passive: 'Extremely slow but fires a high-velocity piercing round that ignores shields. Range increases after every 10 kills.',
      nextPassive: 'Lvl 2: +45% damage. Lvl 3: Mini-stuns enemies on hit.'
    },
    support: {
      passive: 'Projects a non-stacking aura that boosts fire rate (+15%/+20%/+25%) and range (+10%) of adjacent towers.',
      nextPassive: 'Lvl 2: +20% ATK SPD. Lvl 3: +25% ATK SPD.'
    },
    miner: {
      passive: 'Generates passive gold while waves are active.',
      nextPassive: 'Lvl 2: +80% yield. Lvl 3: +160% yield.'
    },
    flak: {
      passive: 'AA turret. Fires explosive flak shells that deal Area of Effect splash damage to all enemies within the blast radius. Prioritizes aerial targets.',
      nextPassive: 'Lvl 2: +45% damage. Lvl 3: +65% blast radius.'
    }
  };

  constructor(x: number, y: number, type: TowerType) {
    this.x = x;
    this.y = y;
    this.type = type;

    if (type === 'emitter') {
      this.baseDamage = 8;
      this.baseRange = 150;
      this.baseFireRate = 2.5;
      this.cost = 100;
      this.color = '#00f3ff';
    } else if (type === 'suppressor') {
      this.baseDamage = 6;
      this.baseRange = 140;
      this.baseFireRate = 1;
      this.cost = 175;
      this.color = '#b000ff';
    } else if (type === 'sniper') {
      this.baseDamage = 75;
      this.baseRange = 260;
      this.baseFireRate = 0.55;
      this.cost = 250;
      this.color = '#ff007f';
    } else if (type === 'support') {
      this.baseDamage = 0;
      this.baseRange = 130;
      this.baseFireRate = 1;
      this.cost = 150;
      this.color = '#00ff88';
    } else if (type === 'flak') {
      this.baseDamage = 28;
      this.baseRange = 220;
      this.baseFireRate = 2.0;
      this.cost = 200;
      this.color = '#ff9f00';
    } else {
      // miner
      this.baseDamage = 0;
      this.baseRange = 0;
      this.baseFireRate = 1;
      this.cost = 125;
      this.color = '#ffaa00';
    }

    this.damage = this.baseDamage;
    this.range = this.baseRange;
    this.fireRate = this.baseFireRate;
  }

  getPrice(towers?: Tower[]): number {
    // Dynamic pricing: 15% increase per existing tower of same type
    if (!towers) return this.cost;

    const count = towers.filter(t => t.type === this.type).length;
    const multiplier = Math.pow(1.15, count);
    return Math.round(this.cost * multiplier);
  }

  getStatsAt(level: number): { damage: number; range: number; fireRate: number } {
    const dmgMul = Math.pow(1.45, level - 1);
    const rangeMul = Math.pow(1.12, level - 1);
    const fireMul = Math.pow(1.18, level - 1);
    return {
      damage: Math.round(this.baseDamage * dmgMul * 10) / 10,
      range: Math.round(this.baseRange * rangeMul),
      fireRate: Math.round(this.baseFireRate * fireMul * 10) / 10
    };
  }

  update(dt: number, enemies: Enemy[], projectiles: Projectile[], particles: Particle[], waveInProgress: boolean, effects: Effect[]): number {
    if (this.cooldown > 0) {
      this.cooldown -= dt;
    }

    // Miner passive income ONLY generated when wave is active
    if (this.type === 'miner' && waveInProgress) {
      this.minerTimer += dt;
      if (this.minerTimer >= 3.0) {
        this.minerTimer = 0;
        const goldYield = this.level === 1 ? 12 : this.level === 2 ? 22 : 35;
        particles.push({
          x: this.x,
          y: this.y - 15,
          vx: (Math.random() - 0.5) * 15,
          vy: -30,
          color: '#ffaa00',
          life: 1,
          maxLife: 1,
          size: 3
        });
        return goldYield;
      }
    }

    if (this.type === 'support') {
      return 0;
    }

    // Suppressor AOE Pulse Generator
    if (this.type === 'suppressor') {
      this.pulseTimer += dt;
      const interval = 2.5 / (this.fireRate * this.fireRateMultiplier);
      if (this.pulseTimer >= interval) {
        this.pulseTimer = 0;
        const effectiveRange = this.range * this.rangeMultiplier;
        effects.push({
          type: 'ring',
          x: this.x,
          y: this.y,
          radius: 0,
          maxRadius: effectiveRange,
          life: 0.6,
          maxLife: 0.6,
          color: this.color
        });
        for (const enemy of enemies) {
          const d = Math.hypot(enemy.x - this.x, enemy.y - this.y);
          if (d <= effectiveRange) {
            enemy.applySlow(0.35, 1.2);
            if (this.level >= 3) {
              enemy.takeDamage(this.damage, true); // melts shields
            } else {
              enemy.takeDamage(this.damage);
            }
            effects.push({
              type: 'text',
              x: enemy.x,
              y: enemy.y - 14,
              radius: 0,
              maxRadius: 0,
              life: 0.8,
              maxLife: 0.8,
              color: this.color,
              text: `-${Math.round(this.damage)}`
            });
            if (enemy.hp <= 0) {
              this.registerKill();
            }
          }
        }
      }
      return 0;
    }

    const target = this.findTarget(enemies);
    if (target) {
      const targetAngle = Math.atan2(target.y - this.y, target.x - this.x);
      this.rotation = targetAngle;
    }

    const effectiveFireRate = this.fireRate * this.fireRateMultiplier;
    if (this.cooldown <= 0 && target) {
      this.shoot(target, projectiles, effects);
      soundManager.playShoot(this.type);
      this.cooldown = 1 / effectiveFireRate;

      // Attack indicator: muzzle flash + targeting laser for directional towers
      const angle = this.rotation;
      const dist = Math.hypot(target.x - this.x, target.y - this.y);
      particles.push({
        x: this.x + Math.cos(angle) * 20,
        y: this.y + Math.sin(angle) * 20,
        vx: Math.cos(angle) * 60,
        vy: Math.sin(angle) * 60,
        color: '#ffffff',
        life: 0.15,
        maxLife: 0.15,
        size: 5
      });
      // Targeting laser line
      effects.push({
        type: 'laser',
        x: this.x,
        y: this.y,
        x2: target.x,
        y2: target.y,
        radius: 0,
        maxRadius: 0,
        life: 0.12,
        maxLife: 0.12,
        color: this.color
      });
    }

    return 0;
  }

  private canTarget(enemy: Enemy): boolean {
    // Heavy Sniper & Flak cannot see stealth enemies
    if ((this.type === 'sniper' || this.type === 'flak') && enemy.isStealth) {
      return false;
    }
    return true;
  }

  findTarget(enemies: Enemy[]): Enemy | null {
    let target: Enemy | null = null;
    let maxDistTraveled = -1;

    // Flak Battery prioritizes aerial targets
    if (this.type === 'flak') {
      let aerialTarget: Enemy | null = null;
      let aerialDistTraveled = -1;
      let groundTarget: Enemy | null = null;
      let groundDistTraveled = -1;

      for (const enemy of enemies) {
        if (!this.canTarget(enemy)) continue;
        const dist = Math.hypot(enemy.x - this.x, enemy.y - this.y);
        if (dist <= this.range * this.rangeMultiplier) {
          if (enemy.isAerial && enemy.distanceTraveled > aerialDistTraveled) {
            aerialDistTraveled = enemy.distanceTraveled;
            aerialTarget = enemy;
          } else if (!enemy.isAerial && enemy.distanceTraveled > groundDistTraveled) {
            groundDistTraveled = enemy.distanceTraveled;
            groundTarget = enemy;
          }
        }
      }
      return aerialTarget ?? groundTarget;
    }

    for (const enemy of enemies) {
      if (!this.canTarget(enemy)) continue;
      const dist = Math.hypot(enemy.x - this.x, enemy.y - this.y);
      if (dist <= this.range * this.rangeMultiplier) {
        if (enemy.distanceTraveled > maxDistTraveled) {
          maxDistTraveled = enemy.distanceTraveled;
          target = enemy;
        }
      }
    }
    return target;
  }

  /**
   * Non-stacking aura: sets the strongest buff among all nearby support sources.
   * Called once per frame by the game loop for every support tower.
   * +15%/+20%/+25% ATK SPD at levels 1/2/3, +10% range.
   */
  applySupportBuff(level: number) {
    const buff = 1 + 0.1 + level * 0.05; // 0.15 / 0.20 / 0.25
    this.fireRateMultiplier = Math.max(this.fireRateMultiplier, buff);
    this.rangeMultiplier = Math.max(this.rangeMultiplier, 1.1);
  }

  resetSupportBuff() {
    this.fireRateMultiplier = 1;
    this.rangeMultiplier = 1;
  }

  registerKill() {
    this.kills++;
    // Heavy Sniper passive: range increases every 10 kills
    if (this.type === 'sniper' && this.kills % 10 === 0) {
      this.baseRange += 40;
      this.range = this.baseRange;
    }
  }

  shoot(target: Enemy, projectiles: Projectile[], effects: Effect[]): void {
    if (this.type === 'emitter') {
      // Lane AOE piercing laser
      const angle = Math.atan2(target.y - this.y, target.x - this.x);
      projectiles.push({
        x: this.x,
        y: this.y,
        targetX: this.x + Math.cos(angle) * this.range,
        targetY: this.y + Math.sin(angle) * this.range,
        targetEnemy: target,
        speed: 900,
        damage: this.damage,
        pierceShield: false,
        color: this.color,
        radius: 4,
        homing: false,
        isBleed: this.level >= 3,
        owner: this,
        damagesAll: true,
        direction: { x: Math.cos(angle), y: Math.sin(angle) },
        beamWidth: 16,
        maxTravel: this.range,
        traveled: 0,
        hitEnemies: new Set<Enemy>()
      });
      return;
    }

    if (this.type === 'flak') {
      // Flak AoE: fire explosive shell that splashes all aerial/ground enemies within blast radius
      const blastRadius = 55 + this.level * 20;
      // Center target takes bonus damage; AoE splash deals reduced damage to surrounding enemies
      const projectile = {
        x: this.x,
        y: this.y,
        targetX: target.x,
        targetY: target.y,
        targetEnemy: target,
        speed: 520,
        damage: this.damage * 2,
        pierceShield: false,
        color: this.color,
        radius: 4,
        homing: true,
        isBleed: false,
        owner: this,
        isFlak: true,
        flakAoE: true,
        flakBlastRadius: blastRadius
      };
      projectiles.push(projectile);
      return;
    }

    const dmg = this.damage;
    projectiles.push({
      x: this.x,
      y: this.y,
      targetX: target.x,
      targetY: target.y,
      targetEnemy: target,
      speed: this.type === 'sniper' ? 700 : 480,
      damage: dmg,
      pierceShield: this.type === 'sniper',
      color: this.color,
      radius: this.type === 'sniper' ? 5 : 3.5,
      homing: this.type === 'sniper',
      isBleed: false,
      isStun: this.type === 'sniper' && this.level >= 3,
      owner: this
    });
  }

  upgrade() {
    this.level++;
    const stats = this.getStatsAt(this.level);
    this.damage = stats.damage;
    this.range = stats.range;
    this.fireRate = stats.fireRate;
  }

  draw(ctx: CanvasRenderingContext2D, selected: boolean, now: number) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Range circle if selected
    if (selected) {
      ctx.strokeStyle = 'rgba(0, 243, 255, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, this.range * this.rangeMultiplier, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(0, 243, 255, 0.08)';
      ctx.fill();
    }

    // Support Node Aura range ring
    if (this.type === 'support') {
      const auraPulse = Math.sin(now * 0.004) * 8;
      ctx.strokeStyle = 'rgba(0, 255, 136, 0.3)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, this.range + auraPulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Pulsating Glow
    ctx.shadowBlur = 12;
    ctx.shadowColor = this.color;

    // 1. Base Platform (Hexagonal/Octagonal pad)
    ctx.fillStyle = '#0a0a1a';
    ctx.strokeStyle = this.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3;
      const px = Math.cos(angle) * 20;
      const py = Math.sin(angle) * 20;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 2. Rotating Turret Body & Barrel
    if (this.type !== 'miner' && this.type !== 'support' && this.type !== 'flak') {
      ctx.save();
      ctx.rotate(this.rotation);

      // Cannon Barrel
      ctx.fillStyle = this.color;
      ctx.fillRect(0, -4, 22, 8);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.strokeRect(0, -4, 22, 8);

      ctx.restore();
    }

    // Flak Battery draws twin-barrel AA mount
    if (this.type === 'flak') {
      ctx.save();
      ctx.rotate(this.rotation);
      ctx.fillStyle = this.color;
      ctx.fillRect(0, -6, 18, 4);
      ctx.fillRect(0, 2, 18, 4);
      ctx.restore();
    }

    // Inner Hub / Core
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(0, 0, 7 + this.level * 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
