// Tom's Thanksgiving Dash — game loop, screens and wiring.
// Boots the world, runs the frame loop, and stages ?shot= scenes for screenshots.
import { CANVAS, STEP } from './config.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { World, EVENT_OVER } from './world.js';
import { Renderer, SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = CANVAS.width;
canvas.height = CANVAS.height;

const renderer = new Renderer(canvas);
const input = new Input(canvas);
const sounds = new SoundBank();
const world = new World();

let screen = SCREEN_TITLE;
let best = 0;
let time = 0;
let accumulator = 0;
let lastTimestamp = 0;
let shotMode = false;

function playEventSounds(events) {
  for (const event of events) {
    if (event === 'jump') sounds.jump();
    else if (event === 'pickup') sounds.pickup(world.state.combo);
    else if (event === 'feather') sounds.feather();
    else if (event === 'stumble') sounds.stumble();
    else if (event === 'hurt') sounds.hurt();
    else if (event === 'caught') sounds.caught();
    else if (event === 'win') sounds.win();
    else if (event === 'knife') sounds.knifeThrow();
  }
}

function startRun() {
  world.reset((Date.now() % 2147483647) + 1);
  screen = SCREEN_PLAY;
  sounds.unlock();
  sounds.click();
}

function restartFromOver() {
  startRun();
}

function pointInRect(x, y, rx, ry, rw, rh) {
  return x >= rx && x <= rx + rw && y >= ry && y <= ry + rh;
}

function handleClicks() {
  for (const click of input.takeClicks()) {
    sounds.unlock();
    if (screen === SCREEN_TITLE && pointInRect(click.x, click.y, 440, 500, 400, 64)) {
      startRun();
    } else if (screen === SCREEN_OVER && pointInRect(click.x, click.y, 440, 546, 400, 56)) {
      restartFromOver();
    } else if (screen === SCREEN_PAUSE) {
      screen = SCREEN_PLAY;
    }
  }
}

function frame(timestamp) {
  requestAnimationFrame(frame);
  if (shotMode) return;
  const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000 || 0);
  lastTimestamp = timestamp;
  time += dt;

  handleClicks();

  if (screen === SCREEN_TITLE) {
    if (input.wasPressed('Enter', 'Space', 'NumpadEnter')) {
      startRun();
    }
    // Idle farmyard behind the title panel.
    world.step(dt, 0, false, false, false);
    if (world.state.over) world.reset((Date.now() % 2147483647) + 1);
  } else if (screen === SCREEN_PLAY) {
    if (input.wasPressed('KeyP', 'Escape')) {
      screen = SCREEN_PAUSE;
    } else {
      const move = input.held('ArrowLeft', 'KeyA') ? -1 : input.held('ArrowRight', 'KeyD') ? 1 : 0;
      const jump = input.wasPressed('ArrowUp', 'KeyW', 'Space');
      const duck = input.held('ArrowDown', 'KeyS');
      const dash = input.wasPressed('ShiftLeft', 'ShiftRight');
      accumulator += dt;
      let jumpUsed = false;
      let dashUsed = false;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        const result = world.step(
          STEP,
          move,
          jump && !jumpUsed,
          duck,
          dash && !dashUsed,
        );
        jumpUsed = true;
        dashUsed = true;
        playEventSounds(result.events);
        if (result.flags & EVENT_OVER) {
          screen = SCREEN_OVER;
          best = Math.max(best, world.state.score);
          break;
        }
      }
      sounds.musicTick(dt);
    }
  } else if (screen === SCREEN_PAUSE) {
    if (input.wasPressed('KeyP', 'Escape', 'Enter', 'Space')) screen = SCREEN_PLAY;
  } else if (screen === SCREEN_OVER) {
    if (input.wasPressed('KeyR', 'Enter', 'Space')) restartFromOver();
  }

  if (input.wasPressed('KeyM')) {
    const muted = sounds.toggleMute();
    world.showMessage(muted ? 'SOUND OFF' : 'SOUND ON', 1);
  }

  renderer.render(world.state, screen, time, best);
  input.endFrame();
}

function boot() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || 7);
  if (shot) {
    shotMode = true;
    const hint = document.getElementById('hint');
    if (hint) hint.style.display = 'none';
    const staged = stageShot(shot, world, seed);
    screen = staged.screen;
    best = staged.best;
    time = world.state.time || 1.2;
    renderer.render(world.state, screen, time, best);
    document.title = `Tom's Thanksgiving Dash — ${shot}`;
    return;
  }
  document.title = "Tom's Thanksgiving Dash";
  requestAnimationFrame((timestamp) => {
    lastTimestamp = timestamp;
    requestAnimationFrame(frame);
  });
}

window.addEventListener('error', (event) => {
  document.body.dataset.error = String(event.message || 'error');
});

boot();
