// The game world: turkey physics, farmer AI, spawning, collisions, score.
// Pure state + step(): rendering lives in render.js, staging in shots.js.
import { CANVAS, FARMER, GROUND_Y, OBSTACLES, PICKUPS, PIXELS_PER_METER, TOTAL_DISTANCE_M, TURKEY, ZONES } from './config.js';
import { mulberry32, pick, range } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_STUMBLE = 1;
export const EVENT_HURT = 2;
export const EVENT_CAUGHT = 4;
export const EVENT_WIN = 8;
export const EVENT_OVER = 16;
export const EVENT_PICKUP = 32;

export const FARMER_PATROL = 'PATROLLING';
export const FARMER_SUSPICIOUS = 'SUSPICIOUS';
export const FARMER_HUNTING = 'HUNTING';

const ZONE_OBSTACLES = [
  ['fence', 'haybale', 'fence', 'haybale'],
  ['crate', 'pitchfork', 'barrel', 'crate', 'pitchfork'],
  ['oven', 'pot', 'oven', 'crate', 'pot'],
];

function freshTurkey() {
  return {
    x: TURKEY.x,
    y: GROUND_Y - TURKEY.height,
    vy: 0,
    width: TURKEY.width,
    height: TURKEY.height,
    onGround: true,
    ducking: false,
    duckTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    invulnerableTimer: 0,
    runPhase: 0,
  };
}

function freshFarmer() {
  return {
    gap: FARMER.startGap,
    state: FARMER_PATROL,
    stateTimer: 0,
    throwTimer: 1.8,
    runPhase: 0,
    alertBubble: '',
    bubbleTimer: 0,
  };
}

export class World {
  constructor() {
    this.rand = mulberry32(1);
    this.state = null;
    this.reset(1);
  }

  reset(seed) {
    this.rand = mulberry32(seed || 1);
    const turkey = freshTurkey();
    this.state = {
      time: 0,
      distanceM: 0,
      speed: TURKEY.runSpeed,
      score: 0,
      lives: 3,
      maxLives: 3,
      combo: 0,
      comboTimer: 0,
      bestCombo: 0,
      pickups: { corn: 0, feather: 0, pie: 0, goldenCorn: 0 },
      obstaclesDodged: 0,
      knivesDodged: 0,
      turkey,
      farmer: freshFarmer(),
      obstacles: [],
      pickupsList: [],
      knives: [],
      particles: [],
      leaves: [],
      nextSpawnX: 900,
      nextPickupX: 700,
      zone: 0,
      zoneFlash: '',
      zoneFlashTimer: 0,
      escaped: false,
      caught: false,
      over: false,
      overReason: '',
      shake: 0,
      message: '',
      messageTimer: 0,
    };
    for (let i = 0; i < 26; i += 1) {
      this.state.leaves.push({
        x: this.rand() * CANVAS.width,
        y: this.rand() * CANVAS.height * 0.6,
        size: range(this.rand, 5, 11),
        speed: range(this.rand, 18, 46),
        sway: range(this.rand, 0, Math.PI * 2),
        color: pick(this.rand, ['#e2703a', '#f2b134', '#c0392b', '#d98e32']),
      });
    }
    this.setZone(0, true);
  }

  zoneIndex() {
    const d = this.state.distanceM;
    if (d < ZONES[0].end) return 0;
    if (d < ZONES[1].end) return 1;
    return 2;
  }

  setZone(index, silent) {
    this.state.zone = index;
    if (!silent) {
      this.state.zoneFlash = ZONES[index].name;
      this.state.zoneFlashTimer = 2.4;
      this.showMessage(`ENTERING ${ZONES[index].name}!`, 2.4);
    }
  }

  showMessage(text, seconds) {
    this.state.message = text;
    this.state.messageTimer = seconds;
  }

  addScore(base) {
    const mult = 1 + Math.min(this.state.combo, 8) * 0.25;
    const gained = Math.round(base * mult);
    this.state.score += gained;
    return gained;
  }

  spawnObstacle(worldX) {
    const zone = this.state.zone;
    const kind = pick(this.rand, ZONE_OBSTACLES[zone]);
    const def = OBSTACLES[kind];
    this.state.obstacles.push({
      kind,
      x: worldX,
      y: GROUND_Y - def.height,
      width: def.width,
      height: def.height,
      passed: false,
    });
  }

  spawnPickup(worldX) {
    const roll = this.rand();
    let kind = 'corn';
    if (roll < 0.08) kind = 'goldenCorn';
    else if (roll < 0.26) kind = 'feather';
    else if (roll < 0.42) kind = 'pie';
    const low = this.rand() < 0.35;
    this.state.pickupsList.push({
      kind,
      x: worldX,
      y: low ? GROUND_Y - 34 : GROUND_Y - 118,
      taken: false,
      bob: this.rand() * Math.PI * 2,
    });
  }

  spawnParticles(x, y, count, color, speed) {
    for (let i = 0; i < count; i += 1) {
      this.state.particles.push({
        x,
        y,
        vx: range(this.rand, -speed, speed),
        vy: range(this.rand, -speed, speed * 0.4),
        life: range(this.rand, 0.3, 0.8),
        maxLife: 0.8,
        size: range(this.rand, 3, 8),
        color,
      });
    }
  }

  throwKnife() {
    const farmerScreenX = this.state.turkey.x - this.state.farmer.gap;
    const low = this.rand() < 0.5;
    this.state.knives.push({
      x: farmerScreenX + 40,
      y: low ? GROUND_Y - 26 : GROUND_Y - 108,
      vx: 480 + this.state.speed * 0.2,
      low,
      spin: 0,
      active: true,
    });
  }

  updateFarmer(dt, events) {
    const s = this.state;
    const farmer = s.farmer;
    farmer.runPhase += dt * 11;
    if (farmer.bubbleTimer > 0) farmer.bubbleTimer -= dt;

    let targetState = FARMER_PATROL;
    if (farmer.gap < FARMER.huntingGap) targetState = FARMER_HUNTING;
    else if (farmer.gap < FARMER.suspiciousGap) targetState = FARMER_SUSPICIOUS;
    if (targetState !== farmer.state) {
      farmer.state = targetState;
      farmer.stateTimer = 0;
      if (targetState === FARMER_SUSPICIOUS) {
        farmer.alertBubble = '?';
        farmer.bubbleTimer = 1.1;
      } else if (targetState === FARMER_HUNTING) {
        farmer.alertBubble = '!';
        farmer.bubbleTimer = 1.3;
        this.showMessage('FARMER HARLAN SPOTTED YOU — RUN!', 1.6);
      }
    }
    farmer.stateTimer += dt;

    // A hunting farmer who cannot catch Tom in time gets winded and falls
    // back — the chase comes in waves, and a good dash always saves Tom.
    if (farmer.state === FARMER_HUNTING && farmer.stateTimer > FARMER.windedAfter) {
      farmer.gap = Math.min(FARMER.maxGap, farmer.gap + FARMER.windedBonus);
      farmer.state = FARMER_PATROL;
      farmer.stateTimer = 0;
      farmer.alertBubble = '...';
      farmer.bubbleTimer = 1.2;
      this.showMessage('HARLAN IS WINDED — YOU PULLED AWAY!', 1.6);
    }

    const pace = s.speed * 0.62;
    const farmerSpeed =
      farmer.state === FARMER_HUNTING
        ? pace + FARMER.huntingOffset
        : farmer.state === FARMER_SUSPICIOUS
          ? pace + FARMER.suspiciousOffset
          : pace + FARMER.patrolOffset;
    // The farmer runs behind the turkey; the gap closes when he is faster.
    // Dashing and sprinting right pull Tom away from him.
    let gapChange = (farmerSpeed - pace) * dt;
    if (s.turkey.dashTimer > 0) gapChange -= 300 * dt;
    if (s.turkey.x > TURKEY.x + 40) gapChange -= 50 * dt;
    if (s.turkey.x < TURKEY.x - 60) gapChange += 40 * dt;
    farmer.gap -= gapChange;
    farmer.gap = Math.max(-20, Math.min(FARMER.maxGap, farmer.gap));

    // Knife throwing in the barn and kitchen, faster when hunting — but
    // Harlan only throws when he is hanging back, so Tom has time to react.
    const zone = ZONES[s.zone];
    if (zone.knifeRate > 0) {
      farmer.throwTimer -= dt * (farmer.state === FARMER_HUNTING ? 1.7 : 1);
      if (farmer.throwTimer <= 0 && farmer.gap > 200 && farmer.gap < 640) {
        farmer.throwTimer = FARMER.knifeThrowInterval / zone.knifeRate + this.rand() * 0.9;
        this.throwKnife();
        events.push('knife');
      }
    }

    if (farmer.gap <= FARMER.catchGap) {
      return true;
    }
    return false;
  }

  step(dt, move, jump, duck, dash) {
    const s = this.state;
    const events = [];
    if (s.over) return { events, flags: EVENT_OVER };
    s.time += dt;

    // --- difficulty ramp: faster the further Tom runs ---
    const progress = Math.min(1, s.distanceM / TOTAL_DISTANCE_M);
    s.speed = TURKEY.runSpeed + progress * (TURKEY.maxSpeed - TURKEY.runSpeed);

    // --- turkey movement ---
    const t = s.turkey;
    const moveDir = move < 0 ? -1 : move > 0 ? 1 : 0;
    t.x += moveDir * 260 * dt;
    t.x = Math.max(TURKEY.minX, Math.min(TURKEY.maxX, t.x));
    if (dash && t.dashCooldown <= 0 && t.onGround) {
      t.dashTimer = TURKEY.dashTime;
      t.dashCooldown = TURKEY.dashCooldown;
      events.push('dash');
    }
    if (t.dashCooldown > 0) t.dashCooldown -= dt;
    const dashing = t.dashTimer > 0;
    if (dashing) t.dashTimer -= dt;
    if (jump && t.onGround) {
      t.vy = TURKEY.jumpVelocity;
      t.onGround = false;
      events.push('jump');
    }
    if (!t.onGround) {
      t.vy += TURKEY.gravity * dt;
      t.y += t.vy * dt;
      if (t.y >= GROUND_Y - t.height) {
        t.y = GROUND_Y - t.height;
        t.vy = 0;
        t.onGround = true;
        this.spawnParticles(t.x + 30, GROUND_Y, 6, '#d9c39a', 90);
      }
    }
    t.ducking = duck && t.onGround;
    t.height = t.ducking ? TURKEY.duckHeight : TURKEY.height;
    if (t.onGround) t.y = GROUND_Y - t.height;
    if (t.invulnerableTimer > 0) t.invulnerableTimer -= dt;
    t.runPhase += dt * (dashing ? 26 : 15);

    // --- world scroll + distance ---
    const scroll = s.speed * dt * (dashing ? 1.9 : 1);
    s.distanceM += scroll / PIXELS_PER_METER;
    s.score += Math.round(scroll / PIXELS_PER_METER);

    // --- zone changes ---
    const zi = this.zoneIndex();
    if (zi !== s.zone) this.setZone(zi);

    // --- spawning ---
    const zoneDef = ZONES[s.zone];
    s.nextSpawnX -= scroll;
    if (s.nextSpawnX <= 0) {
      this.spawnObstacle(CANVAS.width + range(this.rand, 40, 180));
      s.nextSpawnX = range(this.rand, zoneDef.obstacleGap[0], zoneDef.obstacleGap[1]);
    }
    s.nextPickupX -= scroll;
    if (s.nextPickupX <= 0) {
      this.spawnPickup(CANVAS.width + range(this.rand, 20, 140));
      s.nextPickupX = range(this.rand, 380, 820);
    }

    // --- move obstacles / pickups / knives ---
    for (const ob of s.obstacles) ob.x -= scroll;
    s.obstacles = s.obstacles.filter((ob) => ob.x + ob.width > -80);
    for (const pk of s.pickupsList) {
      pk.x -= scroll;
      pk.bob += dt * 5;
    }
    s.pickupsList = s.pickupsList.filter((pk) => !pk.taken && pk.x > -60);
    for (const kn of s.knives) {
      kn.x += kn.vx * dt - scroll * 0.4;
      kn.spin += dt * 14;
    }
    s.knives = s.knives.filter((kn) => kn.active && kn.x < CANVAS.width + 120);

    // --- leaves + particles ---
    for (const leaf of s.leaves) {
      leaf.y += leaf.speed * dt;
      leaf.x += Math.sin(s.time + leaf.sway) * 24 * dt - scroll * 0.12;
      if (leaf.y > CANVAS.height) {
        leaf.y = -12;
        leaf.x = this.rand() * CANVAS.width;
      }
      if (leaf.x < -20) leaf.x = CANVAS.width + 10;
    }
    for (const p of s.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 300 * dt;
      p.life -= dt;
    }
    s.particles = s.particles.filter((p) => p.life > 0);

    // --- combo decay ---
    if (s.comboTimer > 0) {
      s.comboTimer -= dt;
      if (s.comboTimer <= 0) s.combo = 0;
    }

    // --- farmer ---
    const caughtNow = this.updateFarmer(dt, events);

    // --- collisions: obstacles ---
    const tBox = { x: t.x + 8, y: t.y + 4, w: t.width - 16, h: t.height - 6 };
    for (const ob of s.obstacles) {
      if (ob.passed) continue;
      const overlap =
        tBox.x < ob.x + ob.width - 6 && tBox.x + tBox.w > ob.x + 6 && tBox.y < ob.y + ob.height && tBox.y + tBox.h > ob.y + 8;
      if (overlap) {
        ob.passed = true;
        if (t.invulnerableTimer <= 0 && !dashing) {
          s.farmer.gap = Math.max(0, s.farmer.gap - 120);
          s.shake = 0.35;
          events.push('stumble');
          this.showMessage('STUMBLED! HARLAN IS CLOSING IN!', 1.4);
        }
      } else if (ob.x + ob.width < tBox.x && !ob.passed) {
        ob.passed = true;
        s.obstaclesDodged += 1;
        s.score += OBSTACLES[ob.kind].score;
      }
    }

    // --- collisions: pickups ---
    for (const pk of s.pickupsList) {
      if (pk.taken) continue;
      const dx = pk.x + 14 - (t.x + t.width / 2);
      const dy = pk.y + 14 - (t.y + t.height / 2);
      if (Math.abs(dx) < 46 && Math.abs(dy) < 52) {
        pk.taken = true;
        s.combo += 1;
        s.comboTimer = 2.2;
        s.bestCombo = Math.max(s.bestCombo, s.combo);
        const gained = this.addScore(PICKUPS[pk.kind].score);
        s.pickups[pk.kind] += 1;
        if (pk.kind === 'pie' && s.lives < s.maxLives) {
          s.lives += 1;
          this.showMessage(`PUMPKIN PIE! +1 HEART  (+${gained})`, 1.5);
        } else {
          this.showMessage(`${pk.kind === 'goldenCorn' ? 'GOLDEN CORN!' : pk.kind === 'feather' ? 'FEATHER!' : pk.kind === 'pie' ? 'PUMPKIN PIE!' : 'CORN!'} +${gained}${s.combo > 1 ? `  COMBO x${s.combo}` : ''}`, 1.1);
        }
        this.spawnParticles(pk.x + 14, pk.y + 14, 10, PICKUPS[pk.kind].color, 130);
        events.push(pk.kind === 'feather' ? 'feather' : 'pickup');
        if (pk.kind === 'feather') s.farmer.gap = Math.min(FARMER.maxGap, s.farmer.gap + 70);
      }
    }

    // --- collisions: knives ---
    for (const kn of s.knives) {
      if (!kn.active) continue;
      const kx = kn.x;
      const ky = kn.y;
      const hit = kx > tBox.x - 14 && kx < tBox.x + tBox.w + 14 && ky > tBox.y - 6 && ky < tBox.y + tBox.h + 6;
      if (hit) {
        kn.active = false;
        if (t.invulnerableTimer <= 0 && !dashing) {
          s.lives -= 1;
          s.farmer.gap = Math.max(0, s.farmer.gap - 80);
          t.invulnerableTimer = 2;
          s.shake = 0.4;
          s.combo = 0;
          events.push('hurt');
          this.spawnParticles(t.x + 30, t.y + 20, 14, '#c0392b', 170);
          if (s.lives <= 0) {
            return this.endRun('knife');
          }
          this.showMessage('SLICED BY A CARVING KNIFE! -1 HEART', 1.5);
        }
      } else if (kx > tBox.x + tBox.w + 30 && !kn.counted) {
        kn.counted = true;
        s.knivesDodged += 1;
        s.score += 15;
      }
    }

    // --- caught by the farmer ---
    if (caughtNow) {
      s.lives -= 1;
      s.shake = 0.5;
      events.push('caught');
      this.spawnParticles(t.x + 30, t.y + 30, 18, '#8a5a2b', 200);
      if (s.lives <= 0) {
        return this.endRun('caught');
      }
      s.farmer.gap = FARMER.startGap;
      s.farmer.state = FARMER_PATROL;
      s.farmer.bubbleTimer = 0;
      t.invulnerableTimer = 2.5;
      t.x = Math.min(TURKEY.maxX, t.x + 160);
      this.showMessage('CAUGHT BY HARLAN! -1 HEART — HE LETS YOU SLIP... THIS TIME', 2);
    }

    // --- win: the Freedom Gate ---
    if (s.distanceM >= TOTAL_DISTANCE_M) {
      s.escaped = true;
      s.over = true;
      s.overReason = 'escaped';
      s.score += 1000 + s.lives * 500;
      events.push('win');
      return { events, flags: EVENT_WIN | EVENT_OVER };
    }

    if (s.zoneFlashTimer > 0) s.zoneFlashTimer -= dt;
    if (s.messageTimer > 0) s.messageTimer -= dt;
    if (s.shake > 0) s.shake -= dt;

    let flags = EVENT_NONE;
    if (events.includes('stumble')) flags |= EVENT_STUMBLE;
    if (events.includes('hurt') || events.includes('caught')) flags |= EVENT_HURT;
    if (events.includes('pickup') || events.includes('feather')) flags |= EVENT_PICKUP;
    return { events, flags };
  }

  endRun(reason) {
    const s = this.state;
    s.over = true;
    s.caught = true;
    s.overReason = reason;
    s.lives = 0;
    return { events: ['over'], flags: EVENT_OVER };
  }
}
