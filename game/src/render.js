// All drawing: autumn scenery, Tom the turkey, Farmer Harlan, hazards,
// pickups, the Freedom Gate, the HUD and the title / end screens.
// Everything is drawn from code — no image files are loaded.
import { CANVAS, FARMER, GROUND_Y, OBSTACLES, TOTAL_DISTANCE_M, TURKEY, ZONES } from './config.js';
import { FARMER_HUNTING, FARMER_SUSPICIOUS } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

const FONT = "'Trebuchet MS', 'Segoe UI', sans-serif";

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align, weight, outline) {
  ctx.font = `${weight || 'bold'} ${size}px ${FONT}`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  if (outline) {
    ctx.lineWidth = Math.max(3, size / 6);
    ctx.strokeStyle = outline;
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function heart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -5, -10, 0, -4);
  ctx.bezierCurveTo(5, -10, 9, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? '#e63946' : '#5a3a28';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#fff3d6';
  ctx.stroke();
  ctx.restore();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  drawSky(ctx, zone, time) {
    const z = ZONES[zone];
    const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    grad.addColorStop(0, z.sky[0]);
    grad.addColorStop(0.55, z.sky[1]);
    grad.addColorStop(1, z.sky[2]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS.width, GROUND_Y + 2);
    // Sun with rays.
    const sunX = 1080;
    const sunY = 96;
    ctx.save();
    ctx.translate(sunX, sunY);
    ctx.rotate(time * 0.05);
    ctx.strokeStyle = 'rgba(255, 240, 180, 0.55)';
    ctx.lineWidth = 6;
    for (let i = 0; i < 8; i += 1) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(52, 0);
      ctx.lineTo(72, 0);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = '#fff2b0';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
    ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255, 248, 230, 0.85)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 340 + time * 12) % (CANVAS.width + 260)) - 130;
      const cy = 52 + i * 34;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 62, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 44, cy + 6, 44, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 46, cy + 8, 40, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawParallax(ctx, state, zone) {
    const d = state.distanceM;
    if (zone === 0) {
      // Rolling hills, autumn trees, a distant barn and windmill.
      ctx.fillStyle = '#c98f4e';
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      for (let x = 0; x <= CANVAS.width; x += 40) {
        ctx.lineTo(x, GROUND_Y - 90 - Math.sin((x + d * 12) * 0.008) * 34);
      }
      ctx.lineTo(CANVAS.width, GROUND_Y);
      ctx.closePath();
      ctx.fill();
      for (let i = 0; i < 7; i += 1) {
        const tx = ((i * 230 - d * 30) % (CANVAS.width + 200) + CANVAS.width + 200) % (CANVAS.width + 200) - 100;
        const ty = GROUND_Y - 96;
        ctx.fillStyle = '#7a4a21';
        ctx.fillRect(tx - 5, ty - 42, 10, 46);
        ctx.fillStyle = i % 2 ? '#d2691e' : '#e8a33d';
        ctx.beginPath();
        ctx.arc(tx, ty - 58, 34, 0, Math.PI * 2);
        ctx.arc(tx - 26, ty - 40, 24, 0, Math.PI * 2);
        ctx.arc(tx + 26, ty - 40, 24, 0, Math.PI * 2);
        ctx.fill();
      }
      // Distant red barn.
      const bx = 900 - ((d * 18) % 1400);
      ctx.fillStyle = '#a93226';
      ctx.fillRect(bx, GROUND_Y - 170, 150, 92);
      ctx.fillStyle = '#7b241c';
      ctx.beginPath();
      ctx.moveTo(bx - 8, GROUND_Y - 170);
      ctx.lineTo(bx + 75, GROUND_Y - 218);
      ctx.lineTo(bx + 158, GROUND_Y - 170);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff3d6';
      ctx.fillRect(bx + 62, GROUND_Y - 150, 26, 26);
    } else if (zone === 1) {
      // Barn interior: timber beams and hanging lanterns.
      ctx.fillStyle = '#5d3a1e';
      ctx.fillRect(0, 0, CANVAS.width, 26);
      for (let i = 0; i < 5; i += 1) {
        const bx = i * 300 - ((d * 40) % 300);
        ctx.fillStyle = '#4a2c15';
        ctx.fillRect(bx, 26, 22, GROUND_Y - 26);
      }
      for (let i = 0; i < 3; i += 1) {
        const lx = ((i * 460 - d * 60) % (CANVAS.width + 200) + CANVAS.width + 200) % (CANVAS.width + 200) - 100;
        ctx.strokeStyle = '#3a2110';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(lx, 26);
        ctx.lineTo(lx, 74);
        ctx.stroke();
        ctx.fillStyle = '#ffb347';
        ctx.beginPath();
        ctx.ellipse(lx, 92, 14, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 179, 71, 0.25)';
        ctx.beginPath();
        ctx.arc(lx, 92, 46, 0, Math.PI * 2);
        ctx.fill();
      }
      // Hay bales stacked at the back.
      ctx.fillStyle = '#c9a227';
      for (let i = 0; i < 4; i += 1) {
        const hx = ((i * 380 - d * 40) % (CANVAS.width + 160) + CANVAS.width + 160) % (CANVAS.width + 160) - 80;
        ctx.beginPath();
        ctx.arc(hx, GROUND_Y - 26, 34, Math.PI, 0);
        ctx.fill();
      }
    } else {
      // Kitchen: checkered wall, window, shelves with jars.
      ctx.fillStyle = '#f3e2c7';
      ctx.fillRect(0, 0, CANVAS.width, GROUND_Y);
      ctx.fillStyle = '#e8cfa5';
      for (let y = 0; y < GROUND_Y; y += 52) {
        for (let x = (y / 52) % 2 ? 0 : 26; x < CANVAS.width; x += 52) {
          ctx.fillRect(x, y, 26, 26);
        }
      }
      // Window with a pumpkin pie cooling on the sill.
      ctx.fillStyle = '#7ec8e3';
      ctx.fillRect(120, 90, 220, 170);
      ctx.fillStyle = '#fff3d6';
      ctx.fillRect(112, 82, 236, 14);
      ctx.fillRect(112, 260, 236, 14);
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(226, 82, 10, 192);
      ctx.fillRect(112, 168, 236, 10);
      ctx.fillStyle = '#e2703a';
      ctx.beginPath();
      ctx.arc(150, 120, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f2b134';
      ctx.beginPath();
      ctx.arc(300, 140, 20, 0, Math.PI * 2);
      ctx.fill();
      // Shelf with jars and a hanging pan.
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(760, 150, 420, 14);
      const jarColors = ['#c0392b', '#7fae4c', '#e2703a', '#f2b134'];
      for (let i = 0; i < 4; i += 1) {
        ctx.fillStyle = jarColors[i];
        roundRect(ctx, 790 + i * 96, 104, 52, 46, 8);
        ctx.fill();
        ctx.fillStyle = '#fff3d6';
        ctx.fillRect(800 + i * 96, 96, 32, 10);
      }
      ctx.strokeStyle = '#5a3a28';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(1240, 330, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#3a3a3a';
      ctx.beginPath();
      ctx.arc(1240, 330, 30, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawGround(ctx, zone) {
    const z = ZONES[zone];
    ctx.fillStyle = z.ground;
    ctx.fillRect(0, GROUND_Y, CANVAS.width, CANVAS.height - GROUND_Y);
    ctx.fillStyle = z.grass;
    ctx.fillRect(0, GROUND_Y, CANVAS.width, 12);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let x = 0; x < CANVAS.width; x += 46) {
      ctx.fillRect(x, GROUND_Y + 26, 26, 5);
    }
    // Speed lines on the ground.
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i += 1) {
      const gx = ((i * 260 - zone * 40) % (CANVAS.width + 120)) - 60;
      ctx.beginPath();
      ctx.moveTo(gx, GROUND_Y + 62);
      ctx.lineTo(gx + 60, GROUND_Y + 62);
      ctx.stroke();
    }
  }

  drawTurkey(ctx, t, time, invulnerable) {
    const blink = invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
    ctx.save();
    if (blink) ctx.globalAlpha = 0.35;
    ctx.translate(t.x, t.y);
    const legSwing = Math.sin(t.runPhase) * (t.onGround ? 10 : 4);
    // Tail fan.
    ctx.fillStyle = '#a0522d';
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.translate(6, 26);
      ctx.rotate(i * 0.34);
      ctx.beginPath();
      ctx.ellipse(-16, -22, 9, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#7a3a12';
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.translate(6, 26);
      ctx.rotate(i * 0.34);
      ctx.beginPath();
      ctx.ellipse(-16, -26, 4, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Legs.
    ctx.strokeStyle = '#e8a33d';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(26, t.height - 8);
    ctx.lineTo(26 + legSwing, t.height);
    ctx.moveTo(40, t.height - 8);
    ctx.lineTo(40 - legSwing, t.height);
    ctx.stroke();
    // Body.
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.ellipse(30, t.height - 26, 30, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a06a35';
    ctx.beginPath();
    ctx.ellipse(34, t.height - 20, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing.
    ctx.fillStyle = '#6e4420';
    ctx.beginPath();
    ctx.ellipse(24, t.height - 26, 16, 11, -0.5 + Math.sin(t.runPhase) * 0.15, 0, Math.PI * 2);
    ctx.fill();
    // Head + beak + wattle + eye.
    ctx.fillStyle = '#8b5a2b';
    ctx.beginPath();
    ctx.arc(56, t.height - 52, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2703a';
    ctx.beginPath();
    ctx.moveTo(66, t.height - 54);
    ctx.lineTo(80, t.height - 50);
    ctx.lineTo(66, t.height - 46);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d92038';
    ctx.beginPath();
    ctx.ellipse(60, t.height - 40, 4, 8, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(59, t.height - 56, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(60, t.height - 56, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawFarmer(ctx, farmer, turkeyX, time) {
    const x = turkeyX - farmer.gap;
    if (x < -160) return;
    const y = GROUND_Y;
    const legSwing = Math.sin(farmer.runPhase) * 9;
    ctx.save();
    ctx.translate(x, y);
    // Legs (blue overalls).
    ctx.strokeStyle = '#2c4a7c';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(18, -34);
    ctx.lineTo(18 + legSwing, 0);
    ctx.moveTo(34, -34);
    ctx.lineTo(34 - legSwing, 0);
    ctx.stroke();
    // Body: plaid shirt + overalls.
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(8, -78, 46, 46);
    ctx.fillStyle = '#2c4a7c';
    ctx.fillRect(12, -52, 38, 20);
    ctx.strokeStyle = '#e8e8e8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, -66);
    ctx.lineTo(50, -66);
    ctx.moveTo(12, -44);
    ctx.lineTo(50, -44);
    ctx.stroke();
    // Arm reaching forward with a pitchfork when hunting.
    ctx.strokeStyle = '#e8b88a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(48, -68);
    ctx.lineTo(66, -52 + Math.sin(farmer.runPhase) * 3);
    ctx.stroke();
    if (farmer.state === FARMER_HUNTING) {
      ctx.strokeStyle = '#8a5a2b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(66, -84);
      ctx.lineTo(66, -40);
      ctx.stroke();
      ctx.strokeStyle = '#c0c0c0';
      ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(66 + i * 7, -84);
        ctx.lineTo(66 + i * 7, -98);
        ctx.stroke();
      }
    }
    // Head, beard, straw hat.
    ctx.fillStyle = '#e8b88a';
    ctx.beginPath();
    ctx.arc(31, -92, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8e8e8';
    ctx.beginPath();
    ctx.arc(31, -80, 12, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.ellipse(31, -102, 26, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(19, -118, 24, 16);
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(36, -94, 2.4, 0, Math.PI * 2);
    ctx.fill();
    // Angry brow when hunting.
    if (farmer.state === FARMER_HUNTING) {
      ctx.strokeStyle = '#1a1a1a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(30, -100);
      ctx.lineTo(42, -96);
      ctx.stroke();
    }
    // Alert bubble.
    if (farmer.bubbleTimer > 0) {
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath();
      ctx.arc(62, -128, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#5a3a28';
      ctx.lineWidth = 2;
      ctx.stroke();
      text(ctx, farmer.alertBubble, 62, -126, 22, farmer.state === FARMER_HUNTING ? '#d92038' : '#b7791f', 'center', '900');
    }
    ctx.restore();
    // Name tag.
    text(ctx, 'FARMER HARLAN', x + 31, y - 140, 13, '#fff3d6', 'center', '900', '#5a3a28');
  }

  drawObstacle(ctx, ob, time) {
    const x = ob.x;
    const y = ob.y;
    ctx.save();
    if (ob.kind === 'fence') {
      ctx.fillStyle = '#a0714a';
      ctx.fillRect(x, y, 8, ob.height);
      ctx.fillRect(x + 38, y, 8, ob.height);
      ctx.fillRect(x - 4, y + 10, 54, 8);
      ctx.fillRect(x - 4, y + 32, 54, 8);
      ctx.fillStyle = '#7a5230';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 8, y - 8);
      ctx.lineTo(x + 8, y);
      ctx.closePath();
      ctx.fill();
    } else if (ob.kind === 'haybale') {
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.arc(x + 37, y + 31, 31, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b8860b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x + 37, y + 31, 22, 0, Math.PI * 2);
      ctx.arc(x + 37, y + 31, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#8a6d1f';
      ctx.beginPath();
      ctx.moveTo(x + 10, y + 12);
      ctx.lineTo(x + 64, y + 50);
      ctx.moveTo(x + 64, y + 12);
      ctx.lineTo(x + 10, y + 50);
      ctx.stroke();
    } else if (ob.kind === 'crate') {
      ctx.fillStyle = '#b07a3e';
      ctx.fillRect(x, y, ob.width, ob.height);
      ctx.strokeStyle = '#7a5230';
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 2, y + 2, ob.width - 4, ob.height - 4);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + ob.width, y + ob.height);
      ctx.moveTo(x + ob.width, y);
      ctx.lineTo(x, y + ob.height);
      ctx.stroke();
      text(ctx, 'CORN', x + ob.width / 2, y + ob.height / 2, 13, '#fff3d6', 'center', '900');
    } else if (ob.kind === 'pitchfork') {
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(x + 16, y + 14, 8, ob.height - 14);
      ctx.fillStyle = '#c0c0c0';
      for (let i = -1; i <= 1; i += 1) {
        ctx.fillRect(x + 12 + i * 10, y, 5, 18);
      }
      ctx.fillStyle = '#e2703a';
      ctx.beginPath();
      ctx.moveTo(x, y + 22);
      ctx.lineTo(x + 40, y + 22);
      ctx.lineTo(x + 20, y + 10);
      ctx.closePath();
      ctx.fill();
      text(ctx, '!', x + 20, y - 12, 18, '#d92038', 'center', '900', '#fff3d6');
    } else if (ob.kind === 'barrel') {
      ctx.fillStyle = '#7a5230';
      ctx.beginPath();
      ctx.ellipse(x + 29, y + 33, 29, 33, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9c6b3f';
      ctx.beginPath();
      ctx.ellipse(x + 29, y + 33, 24, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3a2110';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(x + 29, y + 16, 24, 7, 0, 0, Math.PI * 2);
      ctx.beginPath();
      ctx.ellipse(x + 29, y + 50, 24, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (ob.kind === 'oven') {
      // The dreaded Thanksgiving oven, fire roaring inside.
      ctx.fillStyle = '#3a3a3a';
      roundRect(ctx, x, y, ob.width, ob.height, 8);
      ctx.fill();
      ctx.fillStyle = '#5a5a5a';
      ctx.fillRect(x + 6, y + 6, ob.width - 12, 18);
      const flick = Math.sin(time * 14) * 4;
      ctx.fillStyle = '#ff7b00';
      ctx.beginPath();
      ctx.moveTo(x + 18, y + ob.height - 12);
      ctx.quadraticCurveTo(x + 30, y + 34 + flick, x + 48, y + 46);
      ctx.quadraticCurveTo(x + 66, y + 34 - flick, x + 78, y + ob.height - 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.moveTo(x + 30, y + ob.height - 12);
      ctx.quadraticCurveTo(x + 38, y + 52 + flick, x + 48, y + 60);
      ctx.quadraticCurveTo(x + 58, y + 52 - flick, x + 66, y + ob.height - 12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#c0c0c0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 10, y + 30);
      ctx.lineTo(x + ob.width - 10, y + 30);
      ctx.stroke();
      text(ctx, 'OVEN', x + ob.width / 2, y - 12, 15, '#ff7b00', 'center', '900', '#fff3d6');
      text(ctx, 'HOT!', x + ob.width / 2, y + 14, 11, '#fff', 'center', '900');
    } else if (ob.kind === 'pot') {
      ctx.fillStyle = '#2c2c2c';
      ctx.beginPath();
      ctx.ellipse(x + 35, y + 30, 35, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8a33d';
      ctx.beginPath();
      ctx.ellipse(x + 35, y + 12, 28, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 24, y - 2);
      ctx.quadraticCurveTo(x + 20, y - 16, x + 28, y - 24);
      ctx.moveTo(x + 40, y - 2);
      ctx.quadraticCurveTo(x + 44, y - 18, x + 38, y - 26);
      ctx.stroke();
      text(ctx, 'BOILING', x + 35, y - 34, 12, '#fff3d6', 'center', '900', '#5a3a28');
    }
    ctx.restore();
  }

  drawPickup(ctx, pk, time) {
    const bobY = Math.sin(pk.bob) * 5;
    const x = pk.x;
    const y = pk.y + bobY;
    ctx.save();
    ctx.translate(x + 14, y + 14);
    if (pk.kind === 'corn') {
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.ellipse(0, 0, 10, 15, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7fae4c';
      ctx.beginPath();
      ctx.moveTo(-6, 10);
      ctx.lineTo(-14, 22);
      ctx.lineTo(-2, 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e8a33d';
      for (let r = -1; r <= 1; r += 1) {
        ctx.beginPath();
        ctx.arc(r * 5, -4 + r * 4, 1.6, 0, Math.PI * 2);
        ctx.arc(r * 5, 4 + r * 4, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (pk.kind === 'feather') {
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 16, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c9a227';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(4, 14);
      ctx.stroke();
    } else if (pk.kind === 'pie') {
      ctx.fillStyle = '#e2703a';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-16, 12);
      ctx.lineTo(16, 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f2b134';
      ctx.beginPath();
      ctx.ellipse(0, 12, 16, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath();
      ctx.arc(0, 2, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (pk.kind === 'goldenCorn') {
      ctx.save();
      ctx.rotate(time * 2);
      ctx.fillStyle = '#ffe95e';
      for (let i = 0; i < 4; i += 1) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.ellipse(0, -12, 4, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 13, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(-2, -4, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawKnife(ctx, kn) {
    ctx.save();
    ctx.translate(kn.x, kn.y);
    ctx.rotate(kn.spin);
    ctx.fillStyle = '#dfe6ea';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(26, 0);
    ctx.lineTo(0, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5a3a28';
    ctx.fillRect(-14, -4, 14, 8);
    ctx.restore();
  }

  drawGate(ctx, state) {
    // The Freedom Gate glows at the end of the kitchen.
    const remaining = TOTAL_DISTANCE_M - state.distanceM;
    if (remaining > 260) return;
    const x = CANVAS.width - 60 - Math.max(0, 260 - remaining) * 3;
    const glow = 0.6 + Math.sin(state.time * 5) * 0.25;
    ctx.save();
    ctx.globalAlpha = glow;
    ctx.fillStyle = '#ffe95e';
    ctx.beginPath();
    ctx.arc(x + 40, GROUND_Y - 130, 90, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#7fae4c';
    ctx.fillRect(x, GROUND_Y - 210, 16, 210);
    ctx.fillRect(x + 64, GROUND_Y - 210, 16, 210);
    ctx.fillStyle = '#5d8a3a';
    ctx.beginPath();
    ctx.arc(x + 40, GROUND_Y - 210, 40, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.fillRect(x + 8, GROUND_Y - 190, 64, 10);
    text(ctx, 'FREEDOM', x + 40, GROUND_Y - 246, 18, '#fff3d6', 'center', '900', '#5d8a3a');
    text(ctx, 'GATE', x + 40, GROUND_Y - 224, 18, '#fff3d6', 'center', '900', '#5d8a3a');
    text(ctx, 'ESCAPE THIS WAY!', x + 40, GROUND_Y - 268, 13, '#2c4a7c', 'center', '900', '#fff3d6');
  }

  drawParticles(ctx, particles) {
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawLeaves(ctx, leaves) {
    for (const leaf of leaves) {
      ctx.fillStyle = leaf.color;
      ctx.beginPath();
      ctx.ellipse(leaf.x, leaf.y, leaf.size, leaf.size * 0.55, leaf.sway, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawHud(ctx, state, best) {
    const zone = ZONES[state.zone];
    // Top bar.
    ctx.fillStyle = 'rgba(43, 24, 10, 0.88)';
    ctx.fillRect(0, 0, CANVAS.width, 86);
    ctx.fillStyle = '#f2b134';
    ctx.fillRect(0, 86, CANVAS.width, 4);
    // Score.
    text(ctx, 'SCORE', 20, 20, 13, '#f2b134', 'left', '900');
    text(ctx, String(state.score), 20, 48, 30, '#fff3d6', 'left', '900');
    if (state.combo > 1) {
      text(ctx, `COMBO x${state.combo}`, 20, 72, 14, '#ffd23f', 'left', '900');
    }
    // Zone + progress bar (centre).
    text(ctx, zone.label, CANVAS.width / 2, 20, 14, '#fff3d6', 'center', '900');
    const barX = CANVAS.width / 2 - 210;
    const barW = 420;
    ctx.fillStyle = '#5a3a28';
    roundRect(ctx, barX, 34, barW, 18, 9);
    ctx.fill();
    const progress = Math.min(1, state.distanceM / TOTAL_DISTANCE_M);
    const fillGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    fillGrad.addColorStop(0, '#7fae4c');
    fillGrad.addColorStop(1, '#ffd23f');
    ctx.fillStyle = fillGrad;
    roundRect(ctx, barX, 34, Math.max(18, barW * progress), 18, 9);
    ctx.fill();
    // Turkey marker + gate marker on the bar.
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(barX + barW * progress, 43, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, 'GATE →', barX + barW + 16, 43, 12, '#fff3d6', 'left', '900');
    text(ctx, 'FREEDOM GATE', barX + barW + 74, 43, 12, '#fff3d6', 'left', '900');
    text(ctx, 'OBJECTIVE: REACH THE FREEDOM GATE — DODGE THE OVEN & THE CARVING KNIVES', CANVAS.width / 2, 72, 12, '#ffd98a', 'center', '700');
    // Right cluster: distance, time, lives.
    text(ctx, 'DISTANCE', 1060, 20, 13, '#f2b134', 'left', '900');
    text(ctx, `${Math.floor(state.distanceM)} m`, 1060, 48, 26, '#fff3d6', 'left', '900');
    text(ctx, `TIME ${Math.floor(state.time / 60)}:${String(Math.floor(state.time % 60)).padStart(2, '0')}`, 1060, 72, 13, '#fff3d6', 'left', '700');
    for (let i = 0; i < state.maxLives; i += 1) {
      heart(ctx, 1230 - i * 34, 46, 26, i < state.lives);
    }
    text(ctx, 'LIVES', 1180, 20, 12, '#f2b134', 'left', '900');

    // Farmer state chip (under the bar, left).
    const farmer = state.farmer;
    const chipColor =
      farmer.state === FARMER_HUNTING ? '#d92038' : farmer.state === FARMER_SUSPICIOUS ? '#e8a33d' : '#7fae4c';
    ctx.fillStyle = 'rgba(43, 24, 10, 0.85)';
    roundRect(ctx, 16, 100, 330, 40, 10);
    ctx.fill();
    ctx.fillStyle = chipColor;
    ctx.beginPath();
    ctx.arc(38, 120, 10, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, 'FARMER HARLAN', 56, 112, 13, '#fff3d6', 'left', '900');
    text(ctx, farmer.state === FARMER_HUNTING ? 'HUNTING!  RUN!' : farmer.state === FARMER_SUSPICIOUS ? 'SUSPICIOUS — HE SAW SOMETHING' : 'PATROLLING', 56, 130, 12, chipColor, 'left', '900');
    // Danger meter: how close Harlan is.
    const danger = 1 - Math.min(1, farmer.gap / FARMER.maxGap);
    ctx.fillStyle = '#5a3a28';
    roundRect(ctx, 360, 108, 180, 24, 8);
    ctx.fill();
    ctx.fillStyle = danger > 0.66 ? '#d92038' : danger > 0.33 ? '#e8a33d' : '#7fae4c';
    roundRect(ctx, 360, 108, Math.max(10, 180 * danger), 24, 8);
    ctx.fill();
    text(ctx, 'DANGER', 450, 120, 12, '#fff3d6', 'center', '900');
    // Dash cooldown (bottom right).
    const t = state.turkey;
    const dashReady = t.dashCooldown <= 0;
    ctx.fillStyle = 'rgba(43, 24, 10, 0.85)';
    roundRect(ctx, CANVAS.width - 250, CANVAS.height - 44, 234, 30, 8);
    ctx.fill();
    text(ctx, dashReady ? 'DASH READY  [SHIFT]' : 'DASH RECHARGING…', CANVAS.width - 133, CANVAS.height - 29, 13, dashReady ? '#7fae4c' : '#ffd98a', 'center', '900');
    // Controls hint (bottom left).
    text(ctx, '← → MOVE   SPACE JUMP   ↓ DUCK   SHIFT DASH   P PAUSE   M SOUND', 16, CANVAS.height - 28, 13, '#fff3d6', 'left', '700', 'rgba(43,24,10,0.85)');

    // Zone flash banner.
    if (state.zoneFlashTimer > 0) {
      ctx.globalAlpha = Math.min(1, state.zoneFlashTimer);
      text(ctx, state.zoneFlash, CANVAS.width / 2, 210, 44, '#fff3d6', 'center', '900', '#5a3a28');
      ctx.globalAlpha = 1;
    }
    // Floating message.
    if (state.messageTimer > 0) {
      ctx.globalAlpha = Math.min(1, state.messageTimer);
      text(ctx, state.message, CANVAS.width / 2, 250, 22, '#ffd23f', 'center', '900', '#5a3a28');
      ctx.globalAlpha = 1;
    }
    if (best > 0) {
      text(ctx, `BEST ${best}`, CANVAS.width - 20, 106, 13, '#ffd98a', 'right', '700', 'rgba(43,24,10,0.85)');
    }
  }

  drawWorld(ctx, state, time) {
    const zone = state.zone;
    ctx.save();
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake * 18, (Math.random() - 0.5) * state.shake * 14);
    }
    this.drawSky(ctx, zone, time);
    this.drawParallax(ctx, state, zone);
    this.drawGround(ctx, zone);
    this.drawLeaves(ctx, state.leaves);
    this.drawGate(ctx, state);
    for (const pk of state.pickupsList) this.drawPickup(ctx, pk, time);
    for (const ob of state.obstacles) this.drawObstacle(ctx, ob, time);
    this.drawFarmer(ctx, state.farmer, state.turkey.x, time);
    this.drawTurkey(ctx, state.turkey, time, state.turkey.invulnerableTimer);
    for (const kn of state.knives) this.drawKnife(ctx, kn);
    this.drawParticles(ctx, state.particles);
    ctx.restore();
  }

  drawTitle(ctx, state, best) {
    this.drawWorld(ctx, state, 1.2);
    // Dim + panel.
    ctx.fillStyle = 'rgba(43, 24, 10, 0.55)';
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    ctx.fillStyle = 'rgba(43, 24, 10, 0.92)';
    roundRect(ctx, 190, 84, 900, 540, 24);
    ctx.fill();
    ctx.strokeStyle = '#f2b134';
    ctx.lineWidth = 4;
    ctx.stroke();
    text(ctx, "TOM'S", 640, 150, 62, '#ffd23f', 'center', '900', '#5a3a28');
    text(ctx, 'THANKSGIVING DASH', 640, 210, 52, '#fff3d6', 'center', '900', '#5a3a28');
    text(ctx, 'One turkey. One farmer. One very hot oven. RUN, TOM, RUN!', 640, 258, 20, '#ffd98a', 'center', '700');
    // How to play rows.
    const rows = [
      ['YOU ARE TOM THE TURKEY — escape becoming Thanksgiving dinner.'],
      ['FARMER HARLAN chases you: patrol, then suspicious, then HUNTING.'],
      ['Dodge the OVEN in the kitchen and his flying CARVING KNIVES.'],
      ['Grab corn, feathers and pumpkin pie — pie heals a heart!'],
      ['Run 3,600 m through farmyard, barn and kitchen to the FREEDOM GATE.'],
    ];
    rows.forEach((row, i) => {
      ctx.fillStyle = '#f2b134';
      ctx.beginPath();
      ctx.arc(310, 306 + i * 34, 5, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, row[0], 330, 306 + i * 34, 17, '#fff3d6', 'left', '700');
    });
    // Start button.
    ctx.fillStyle = '#7fae4c';
    roundRect(ctx, 440, 500, 400, 64, 16);
    ctx.fill();
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, 'START THE ESCAPE', 640, 532, 26, '#fff', 'center', '900');
    text(ctx, 'ENTER or CLICK  •  ← → move  •  SPACE jump  •  ↓ duck  •  SHIFT dash', 640, 592, 15, '#ffd98a', 'center', '700');
    if (best > 0) text(ctx, `BEST SCORE: ${best}`, 640, 616, 15, '#fff3d6', 'center', '900');
  }

  drawPause(ctx) {
    ctx.fillStyle = 'rgba(43, 24, 10, 0.72)';
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    text(ctx, 'PAUSED', 640, 320, 64, '#fff3d6', 'center', '900', '#5a3a28');
    text(ctx, 'Press P or click to keep running', 640, 390, 20, '#ffd98a', 'center', '700');
  }

  drawOver(ctx, state, best) {
    const won = state.overReason === 'escaped';
    ctx.fillStyle = won ? 'rgba(20, 60, 20, 0.62)' : 'rgba(60, 10, 10, 0.62)';
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    ctx.fillStyle = 'rgba(43, 24, 10, 0.94)';
    roundRect(ctx, 240, 96, 800, 520, 24);
    ctx.fill();
    ctx.strokeStyle = won ? '#7fae4c' : '#d92038';
    ctx.lineWidth = 4;
    ctx.stroke();
    if (won) {
      text(ctx, 'ESCAPED!', 640, 170, 56, '#7fae4c', 'center', '900', '#1a2a10');
      text(ctx, 'Tom slipped through the Freedom Gate —', 640, 226, 20, '#fff3d6', 'center', '700');
      text(ctx, 'no Thanksgiving dinner for Farmer Harlan this year!', 640, 254, 20, '#fff3d6', 'center', '700');
    } else {
      text(ctx, 'CAUGHT!', 640, 170, 64, '#d92038', 'center', '900', '#3a0a0a');
      text(ctx, 'Farmer Harlan got you… dinner is served.', 640, 226, 20, '#fff3d6', 'center', '700');
      text(ctx, 'Tom the turkey will be back — he always is.', 640, 254, 20, '#ffd98a', 'center', '700');
    }
    const stats = [
      ['FINAL SCORE', String(state.score)],
      ['DISTANCE', `${Math.floor(state.distanceM)} m / ${TOTAL_DISTANCE_M} m`],
      ['TIME', `${Math.floor(state.time / 60)}:${String(Math.floor(state.time % 60)).padStart(2, '0')}`],
      ['CORN / FEATHERS / PIE', `${state.pickups.corn} / ${state.pickups.feather} / ${state.pickups.pie}`],
      ['OBSTACLES DODGED', String(state.obstaclesDodged)],
      ['KNIVES DODGED', String(state.knivesDodged)],
      ['BEST COMBO', `x${state.bestCombo}`],
    ];
    stats.forEach((row, i) => {
      const y = 300 + i * 30;
      text(ctx, row[0], 380, y, 16, '#f2b134', 'left', '900');
      text(ctx, row[1], 900, y, 16, '#fff3d6', 'right', '900');
    });
    if (state.score >= best && state.score > 0) {
      text(ctx, '★ NEW BEST SCORE! ★', 640, 522, 20, '#ffd23f', 'center', '900');
    }
    ctx.fillStyle = '#7fae4c';
    roundRect(ctx, 440, 546, 400, 56, 14);
    ctx.fill();
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, 'RUN AGAIN  (R)', 640, 574, 24, '#fff', 'center', '900');
  }

  render(state, screen, time, best) {
    const ctx = this.ctx;
    if (screen === SCREEN_TITLE) {
      this.drawTitle(ctx, state, best);
      return;
    }
    this.drawWorld(ctx, state, time);
    this.drawHud(ctx, state, best);
    if (screen === SCREEN_PAUSE) this.drawPause(ctx);
    if (screen === SCREEN_OVER) this.drawOver(ctx, state, best);
  }
}
