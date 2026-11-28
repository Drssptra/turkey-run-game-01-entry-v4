// Deterministic screenshot scenes: each one plays the real rules forward
// from a fresh world for a fixed time, steered by a simple autopilot that
// jumps obstacles, ducks high knives and chases pickups, so every frame is
// what a short game really looks like — and the same seed always gives the
// same frame.
import { STEP } from './config.js';
import { EVENT_OVER, FARMER_HUNTING } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const PLAY_SECONDS = 21;
const KITCHEN_SECONDS = 13;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;
const LOOKAHEAD = 300;

/** Does the turkey hit anything if it keeps running for `t` seconds? */
function dangerAhead(state, t) {
  const turkey = state.turkey;
  const speed = state.speed;
  for (const ob of state.obstacles) {
    const futureX = ob.x - speed * t;
    if (futureX < turkey.x + turkey.width + 8 && futureX + ob.width > turkey.x - 8) {
      return { kind: 'obstacle', x: futureX };
    }
  }
  for (const kn of state.knives) {
    if (!kn.active) continue;
    const futureX = kn.x + kn.vx * t;
    if (futureX > turkey.x - 20 && futureX < turkey.x + turkey.width + 20) {
      return { kind: 'knife', low: kn.low, x: futureX };
    }
  }
  return null;
}

/** Steer like a decent player: jump what is coming, duck high knives. */
function autopilot(state, horizon) {
  const turkey = state.turkey;
  let wantJump = false;
  let wantDuck = false;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const danger = dangerAhead(state, t);
    if (!danger) continue;
    if (danger.kind === 'knife') {
      if (danger.low) wantJump = true;
      else wantDuck = true;
    } else {
      wantJump = true;
    }
    break;
  }
  // Drift toward the nearest pickup on the ground.
  let move = 0;
  let best = null;
  for (const pk of state.pickupsList) {
    if (pk.taken) continue;
    if (best === null || pk.x < best.x) best = pk;
  }
  if (best) {
    const centre = turkey.x + turkey.width / 2;
    if (best.x + 14 > centre + 26) move = 1;
    else if (best.x + 14 < centre - 26) move = -1;
  }
  // Never drift left into the farmer.
  if (move < 0 && state.farmer.gap < 300) move = 0;
  // Dash away only when Harlan is actually hunting and close.
  const dash =
    state.farmer.state === FARMER_HUNTING && state.farmer.gap < 150 && state.turkey.dashCooldown <= 0 && turkey.onGround;
  return { move, jump: wantJump && turkey.onGround, duck: wantDuck, dash };
}

/** Step the world forward with the autopilot until `seconds` pass or it ends. */
function runForward(world, seconds, horizon) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const pilot = autopilot(world.state, horizon);
    const result = world.step(STEP, pilot.move, pilot.jump, pilot.duck, pilot.dash);
    if (result.flags & EVENT_OVER) break;
  }
  return world.state.over;
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * Scenes: 'play' (farmyard mid-run), 'kitchen' (zone 3 mid-run),
 * 'end' (caught), anything else is the title screen.
 */
export function stageShot(name, world, seed) {
  world.reset(seed || 7);
  if (name === 'play') {
    runForward(world, PLAY_SECONDS, 0.62);
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'kitchen') {
    // Fast-forward into the kitchen, then play a stretch of it with
    // Harlan right on Tom's tail and an oven ahead.
    world.state.distanceM = 2520;
    world.state.score = 4200;
    world.state.time = 74;
    world.state.pickups.corn = 18;
    world.state.pickups.feather = 6;
    world.state.pickups.pie = 3;
    world.setZone(2, true);
    world.state.farmer.gap = 200;
    runForward(world, KITCHEN_SECONDS - 1.5, 0.55);
    // Stage the final frame: an oven bearing down, then a knife in flight.
    world.spawnObstacle(1150);
    runForward(world, 1.1, 0.55);
    world.throwKnife();
    runForward(world, 0.4, 0.55);
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    // A doomed pilot that never jumps or ducks: stumbles pile up, Harlan
    // catches Tom three times, and the CAUGHT screen is the result.
    const steps = Math.floor(END_LIMIT_SECONDS / STEP);
    for (let i = 0; i < steps; i += 1) {
      const result = world.step(STEP, 0, false, false, false);
      if (result.flags & EVENT_OVER) break;
    }
    if (!world.state.over) {
      // Force the caught ending so the shot always shows the end screen.
      world.state.lives = 0;
      world.state.over = true;
      world.state.caught = true;
      world.state.overReason = 'caught';
      world.state.score = Math.max(world.state.score, 1800);
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  // Title: let the farmyard idle a few seconds behind the panel.
  for (let i = 0; i < 4 / STEP; i += 1) {
    world.step(STEP, 0, false, false, false);
    if (world.state.over) break;
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
