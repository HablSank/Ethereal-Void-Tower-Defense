export interface Point {
  x: number;
  y: number;
}

export type EnemyType = 'basic' | 'sentinel' | 'phantom' | 'swarmer' | 'regenerator' | 'boss' | 'aerial' | 'stealth';

export interface EnemyConfig {
  type: EnemyType;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  speed: number;
  radius: number;
  reward: number;
  color: string;
  laneIndex: number;
}

export class Enemy {
  x: number;
  y: number;
  type: EnemyType;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  speed: number;
  radius: number;
  reward: number;
  color: string;
  route: Point[] = [];
  waypointIndex: number = 0;
  distanceTraveled: number = 0;
  slowTimer: number = 0;
  slowFactor: number = 1;
  phantomOffset: number = Math.random() * Math.PI * 2;
  lastDamageTime: number = 0;
  isImmuneToCrowdControl: boolean = false;
  isAerial: boolean = false;
  isStealth: boolean = false;
  bleedTimer: number = 0;
  bleedDps: number = 0;
  flashTimer: number = 0;

  constructor(config: EnemyConfig, startPoint: Point) {
    this.x = startPoint.x;
    this.y = startPoint.y;
    this.type = config.type;
    this.hp = config.hp;
    this.maxHp = config.maxHp;
    this.shield = config.shield;
    this.maxShield = config.maxShield;
    this.speed = config.speed;
    this.radius = config.radius;
    this.reward = config.reward;
    this.color = config.color;

    if (this.type === 'boss') {
      this.isImmuneToCrowdControl = true;
    }
    if (this.type === 'aerial') {
      this.isAerial = true;
    }
    if (this.type === 'stealth') {
      this.isStealth = true;
    }
  }

  update(waypoints: Point[], dt: number, now: number): boolean {
    // Use the enemy's assigned lane route if available, otherwise fall back to the global waypoints
    const path = this.route.length > 0 ? this.route : waypoints;

    if (this.type === 'regenerator' && now - this.lastDamageTime > 1500) {
      if (this.hp < this.maxHp) {
        this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.15 * dt);
      }
    }

    // Bleed DoT (VFX flash while bleeding)
    if (this.bleedTimer > 0) {
      this.hp -= this.bleedDps * dt;
      this.bleedTimer -= dt;
      this.flashTimer = 0.1;
    }

    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
    }

    if (!this.isImmuneToCrowdControl && this.slowTimer > 0) {
      this.slowTimer -= dt;
      if (this.slowTimer <= 0) {
        this.slowFactor = 1;
      }
    }

    // Aerial enemies fly in a straight line to the base, ignoring waypoints
    if (this.isAerial) {
      const base = path[path.length - 1];
      const dx = base.x - this.x;
      const dy = base.y - this.y;
      const dist = Math.hypot(dx, dy);
      const moveDist = this.speed * dt;
      if (dist <= moveDist) {
        this.x = base.x;
        this.y = base.y;
        return true;
      }
      this.x += (dx / dist) * moveDist;
      this.y += (dy / dist) * moveDist;
      this.distanceTraveled += moveDist;
      return false;
    }

    if (this.waypointIndex >= path.length) {
      // Multi-lane: if we reach the end of the lane path, we've reached the base
      return true;
    }

    const target = path[this.waypointIndex];
    let dx = target.x - this.x;
    let dy = target.y - this.y;
    let dist = Math.hypot(dx, dy);

    let currentSpeed = this.speed * (this.isImmuneToCrowdControl ? 1 : this.slowFactor);
    let moveDist = currentSpeed * dt;

    if (this.type === 'phantom') {
      this.phantomOffset += dt * 6;
      const perpX = -dy / dist || 0;
      const perpY = dx / dist || 0;
      const wobble = Math.sin(this.phantomOffset) * 18 * dt;
      this.x += wobble * perpX;
      this.y += wobble * perpY;
    }

    if (dist <= moveDist) {
      this.x = target.x;
      this.y = target.y;
      this.waypointIndex++;
    } else {
      this.x += (dx / dist) * moveDist;
      this.y += (dy / dist) * moveDist;
      this.distanceTraveled += moveDist;
    }

    return false;
  }

  takeDamage(amount: number, pierceShield: boolean = false, now: number = performance.now()): boolean {
    this.lastDamageTime = now;
    if (pierceShield || this.shield <= 0) {
      this.hp -= amount;
    } else {
      if (this.shield >= amount) {
        this.shield -= amount;
      } else {
        const overflow = amount - this.shield;
        this.shield = 0;
        this.hp -= overflow;
      }
    }
    return this.hp <= 0;
  }

  applySlow(factor: number, duration: number) {
    if (this.isImmuneToCrowdControl) return;
    this.slowFactor = factor;
    this.slowTimer = duration;
  }

  applyBleed(dps: number, duration: number) {
    if (this.isImmuneToCrowdControl) return;
    this.bleedDps = Math.max(this.bleedDps, dps);
    this.bleedTimer = Math.max(this.bleedTimer, duration);
  }

  draw(ctx: CanvasRenderingContext2D, now: number) {
    ctx.save();
    ctx.translate(this.x, this.y);

    ctx.shadowBlur = this.type === 'boss' ? 25 : 12;
    ctx.shadowColor = this.color;

    ctx.fillStyle = this.color;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();

    if (this.type === 'basic') {
      // Armored Square / Tank
      const r = this.radius;
      ctx.rect(-r, -r, r * 2, r * 2);
    } else if (this.type === 'sentinel') {
      // Hexagonal fortress unit
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3;
        const px = Math.cos(angle) * this.radius;
        const py = Math.sin(angle) * this.radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (this.type === 'phantom') {
      // Sleek Diamond
      ctx.moveTo(0, -this.radius * 1.4);
      ctx.lineTo(this.radius, 0);
      ctx.lineTo(0, this.radius * 1.4);
      ctx.lineTo(-this.radius, 0);
      ctx.closePath();
    } else if (this.type === 'swarmer') {
      // Sleek Dart / Arrow
      ctx.moveTo(0, -this.radius * 1.6);
      ctx.lineTo(this.radius * 0.9, this.radius);
      ctx.lineTo(0, this.radius * 0.6);
      ctx.lineTo(-this.radius * 0.9, this.radius);
      ctx.closePath();
    } else if (this.type === 'regenerator') {
      // Armored Quad Cross
      const r = this.radius;
      const sr = r * 0.5;
      ctx.moveTo(-sr, -r);
      ctx.lineTo(sr, -r);
      ctx.lineTo(sr, -sr);
      ctx.lineTo(r, -sr);
      ctx.lineTo(r, sr);
      ctx.lineTo(sr, sr);
      ctx.lineTo(sr, r);
      ctx.lineTo(-sr, r);
      ctx.lineTo(-sr, sr);
      ctx.lineTo(-r, sr);
      ctx.lineTo(-r, -sr);
      ctx.lineTo(-sr, -sr);
      ctx.closePath();
    } else if (this.type === 'boss') {
      // Massive Octagonal Citadel
      const pulse = Math.sin(now * 0.005) * 3;
      const r = this.radius + pulse;
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI * 2) / 8;
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (this.type === 'aerial') {
      // Sleek Drone with wings
      ctx.moveTo(-this.radius, -this.radius * 0.6);
      ctx.lineTo(-this.radius * 0.3, 0);
      ctx.lineTo(-this.radius, this.radius * 0.6);
      ctx.lineTo(this.radius * 0.2, this.radius * 0.4);
      ctx.lineTo(this.radius, 0);
      ctx.lineTo(this.radius * 0.2, -this.radius * 0.4);
      ctx.closePath();
    } else if (this.type === 'stealth') {
      // Shadow Dart - dark, translucent
      ctx.moveTo(-this.radius * 1.3, 0);
      ctx.lineTo(0, -this.radius * 0.7);
      ctx.lineTo(this.radius * 1.3, 0);
      ctx.lineTo(0, this.radius * 0.7);
      ctx.closePath();
    }

    ctx.fill();
    ctx.stroke();

    // Energy Shield if active
    if (this.maxShield > 0 && this.shield > 0) {
      ctx.strokeStyle = '#00f3ff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Red flash when bleed/stun applies (VFX cue)
    if (this.flashTimer > 0) {
      ctx.fillStyle = `rgba(255, 60, 60, ${Math.min(0.8, this.flashTimer * 8)})`;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Minimalist HP bar (single slim bar, no stroke)
    const barWidth = 22;
    const barHeight = 3;
    const hpPercent = Math.max(0, this.hp / this.maxHp);
    const barX = this.x - barWidth / 2;
    const barY = this.y - this.radius - 9;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(barX, barY, barWidth, barHeight);
    ctx.fillStyle = this.type === 'boss' ? '#ff007f' : '#00f3ff';
    ctx.fillRect(barX, barY, barWidth * hpPercent, barHeight);

    // Shield bar if active
    if (this.maxShield > 0 && this.shield > 0) {
      const shieldPercent = Math.max(0, this.shield / this.maxShield);
      ctx.fillStyle = 'rgba(0, 243, 255, 0.85)';
      ctx.fillRect(barX, barY - 2, barWidth * shieldPercent, 2);
    }
  }
}
