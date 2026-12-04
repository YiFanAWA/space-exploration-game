// The painter: a dark starfield, glowing planets, the survey ship, the HUD
// (fuel, hull, data, planets charted, time) and the survey log, and the
// title, paused and mission-end screens. One fixed 1280x720 field, scaled
// to the window, so the game looks the same at any size.

import { CRYSTALS, FIELD, FONT, FUEL, PALETTE, SCAN, SHIP, STATION } from './config.js';
import { createRandom, range } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER_WIN = 'win';
export const SCREEN_OVER_LOSE = 'lose';

function formatTime(seconds) {
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let view = { width: FIELD.width, height: FIELD.height, scale: 1, ox: 0, oy: 0 };

  // The starfield is fixed: the same stars every visit, twinkling with time.
  const starRnd = createRandom(20261204);
  const stars = [];
  for (let i = 0; i < 150; i += 1) {
    stars.push({
      x: starRnd() * FIELD.width,
      y: starRnd() * FIELD.height,
      r: range(starRnd, 0.6, 2.2),
      phase: starRnd() * Math.PI * 2,
      speed: range(starRnd, 0.4, 1.4),
    });
  }
  const nebulae = [
    { x: 1050, y: 120, r: 260, color: PALETTE.nebulaA },
    { x: 180, y: 620, r: 300, color: PALETTE.nebulaB },
    { x: 700, y: 640, r: 220, color: PALETTE.nebulaA },
  ];

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w;
    canvas.height = h;
    const scale = Math.min(w / FIELD.width, h / FIELD.height);
    view = {
      width: w,
      height: h,
      scale,
      ox: (w - FIELD.width * scale) / 2,
      oy: (h - FIELD.height * scale) / 2,
    };
  }
  window.addEventListener('resize', resize);
  resize();

  /** Window (client) coordinates back into field coordinates. */
  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - view.ox) / view.scale,
      y: (clientY - rect.top - view.oy) / view.scale,
    };
  }

  function drawBackground(time) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, '#070b1d');
    g.addColorStop(1, PALETTE.backdrop);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const neb of nebulae) {
      const ng = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.r);
      ng.addColorStop(0, neb.color);
      ng.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = ng;
      ctx.fillRect(neb.x - neb.r, neb.y - neb.r, neb.r * 2, neb.r * 2);
    }
    ctx.globalAlpha = 1;
    for (const star of stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(time * star.speed + star.phase);
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawStation(time) {
    ctx.save();
    ctx.translate(STATION.x, STATION.y);
    ctx.strokeStyle = PALETTE.station;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, STATION.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(time * 0.25);
    ctx.fillStyle = PALETTE.station;
    for (let i = 0; i < 4; i += 1) {
      ctx.rotate(Math.PI / 2);
      ctx.fillRect(STATION.radius - 4, -3, 14, 6);
    }
    ctx.restore();
    ctx.save();
    ctx.translate(STATION.x, STATION.y);
    ctx.fillStyle = PALETTE.accent;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#06222e';
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('H', 0, 4);
    ctx.restore();
    // Docking ring: inside it, fuel refills.
    ctx.save();
    ctx.strokeStyle = 'rgba(88, 214, 255, 0.25)';
    ctx.setLineDash([6, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(STATION.x, STATION.y, STATION.dockRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('HOME STATION — refuel', STATION.x, STATION.y + STATION.radius + 22);
  }

  function drawPlanet(planet, time, isTarget) {
    const { x, y, radius } = planet;
    const glow = ctx.createRadialGradient(x, y, radius * 0.4, x, y, radius * 2.1);
    glow.addColorStop(0, planet.color);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = glow;
    ctx.fillRect(x - radius * 2.1, y - radius * 2.1, radius * 4.2, radius * 4.2);
    ctx.globalAlpha = 1;
    const body = ctx.createRadialGradient(x - radius * 0.35, y - radius * 0.35, radius * 0.1, x, y, radius);
    body.addColorStop(0, '#ffffff');
    body.addColorStop(0.25, planet.color);
    body.addColorStop(1, '#0a0d18');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    if (planet.ring) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.35);
      ctx.strokeStyle = 'rgba(238, 244, 251, 0.55)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * 1.6, radius * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(planet.name, x, y + radius + 20);
    if (planet.scanned) {
      ctx.fillStyle = PALETTE.green;
      ctx.font = `bold 12px ${FONT}`;
      ctx.fillText('✓ SURVEYED', x, y + radius + 38);
    } else if (isTarget) {
      ctx.fillStyle = PALETTE.amber;
      ctx.font = `bold 12px ${FONT}`;
      ctx.fillText(`SCANNING ${Math.floor(planet.progress * 100)}%`, x, y + radius + 38);
    } else if (planet.progress > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `bold 12px ${FONT}`;
      ctx.fillText(`SCAN ${Math.floor(planet.progress * 100)}%`, x, y + radius + 38);
    }
  }

  function drawScanRing(state, time) {
    const target = state.scanTarget;
    if (!target) return;
    const pulse = 0.5 + 0.3 * Math.sin(time * 6);
    ctx.save();
    ctx.strokeStyle = `rgba(255, 200, 87, ${pulse})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(target.x, target.y, target.radius + SCAN.reach, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * target.progress);
    ctx.stroke();
    ctx.restore();
  }

  function drawAsteroids(state) {
    for (const rock of state.asteroids) {
      ctx.save();
      ctx.translate(rock.x, rock.y);
      ctx.rotate(rock.rotation);
      ctx.fillStyle = PALETTE.asteroid;
      ctx.beginPath();
      for (let i = 0; i < rock.points.length; i += 1) {
        const angle = (i / rock.points.length) * Math.PI * 2;
        const r = rock.radius * rock.points[i];
        if (i === 0) ctx.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
        else ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.arc(-rock.radius * 0.25, -rock.radius * 0.2, rock.radius * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawCrystals(state, time) {
    for (const crystal of state.crystals) {
      if (crystal.taken) continue;
      const bobY = crystal.y + Math.sin(time * 2 + crystal.bob) * 4;
      ctx.save();
      ctx.translate(crystal.x, bobY);
      ctx.rotate(time * 0.8 + crystal.bob);
      ctx.fillStyle = PALETTE.crystal;
      ctx.shadowColor = PALETTE.crystal;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(0, -CRYSTALS.radius);
      ctx.lineTo(CRYSTALS.radius * 0.7, 0);
      ctx.lineTo(0, CRYSTALS.radius);
      ctx.lineTo(-CRYSTALS.radius * 0.7, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function drawShip(state, time) {
    const ship = state.ship;
    ctx.save();
    ctx.translate(ship.x, ship.y);
    if (state.invulnerable > 0 && Math.floor(time * 8) % 2 === 0) ctx.globalAlpha = 0.4;
    if (ship.thrusting) {
      const flick = 14 + Math.sin(time * 40) * 5;
      ctx.fillStyle = PALETTE.flame;
      ctx.beginPath();
      ctx.moveTo(-SHIP.radius * 0.7, 7);
      ctx.lineTo(-SHIP.radius - flick, 0);
      ctx.lineTo(-SHIP.radius * 0.7, -7);
      ctx.closePath();
      ctx.fill();
    }
    ctx.rotate(ship.angle);
    ctx.fillStyle = PALETTE.ship;
    ctx.beginPath();
    ctx.moveTo(SHIP.radius + 6, 0);
    ctx.lineTo(-SHIP.radius, 10);
    ctx.lineTo(-SHIP.radius * 0.5, 0);
    ctx.lineTo(-SHIP.radius, -10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.accent;
    ctx.beginPath();
    ctx.arc(2, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    if (state.invulnerable > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(88, 214, 255, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ship.x, ship.y, SHIP.radius + 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawHud(state, best) {
    const surveyed = state.planets.filter((p) => p.scanned).length;
    ctx.fillStyle = PALETTE.panel;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(12, 12, 560, 54, 10);
    ctx.fill();
    ctx.stroke();
    // Fuel bar.
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('FUEL', 26, 32);
    ctx.fillStyle = '#12233a';
    ctx.beginPath();
    ctx.roundRect(70, 22, 150, 14, 7);
    ctx.fill();
    ctx.fillStyle = state.fuel > 25 ? PALETTE.accent : PALETTE.red;
    ctx.beginPath();
    ctx.roundRect(70, 22, 150 * (state.fuel / FUEL.max), 14, 7);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 12px ${FONT}`;
    ctx.fillText(`${Math.ceil(state.fuel)}`, 228, 33);
    // Hull pips.
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('HULL', 268, 32);
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = i < state.hull ? PALETTE.green : '#2a3446';
      ctx.beginPath();
      ctx.moveTo(308 + i * 24, 22);
      ctx.lineTo(318 + i * 24, 36);
      ctx.lineTo(298 + i * 24, 36);
      ctx.closePath();
      ctx.fill();
    }
    // Data, planets, time.
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('DATA', 388, 32);
    ctx.fillStyle = PALETTE.amber;
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText(String(state.data), 428, 34);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 12px ${FONT}`;
    ctx.fillText('PLANETS', 26, 56);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`${surveyed} / ${state.planets.length}`, 92, 56);
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('TIME', 168, 56);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(formatTime(state.time), 212, 56);
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('BEST', 288, 56);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(String(Math.max(best, state.data)), 330, 56);
    // Survey log, top right.
    const logWidth = 300;
    const logX = FIELD.width - logWidth - 12;
    const rows = state.log.slice(-5);
    const logHeight = 34 + rows.length * 20;
    ctx.fillStyle = PALETTE.panel;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.beginPath();
    ctx.roundRect(logX, 12, logWidth, logHeight, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `bold 12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('SURVEY LOG', logX + 14, 32);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `12px ${FONT}`;
    rows.forEach((line, i) => {
      ctx.fillText(line.length > 46 ? `${line.slice(0, 45)}…` : line, logX + 14, 54 + i * 20);
    });
    // Controls hint, bottom left.
    ctx.fillStyle = 'rgba(147, 167, 189, 0.85)';
    ctx.font = `12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('Arrows / WASD or hold mouse to thrust · P pause · dock at Home Station to refuel', 14, FIELD.height - 14);
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(4, 8, 18, 0.78)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 14);
    ctx.fill();
    ctx.stroke();
  }

  function drawTitle(state, best) {
    panel(290, 130, 700, 420);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `bold 54px ${FONT}`;
    ctx.fillText('STARLIGHT SURVEY', FIELD.width / 2, 220);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `20px ${FONT}`;
    ctx.fillText('Chart all six planets of the Kepler Reach', FIELD.width / 2, 258);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `15px ${FONT}`;
    ctx.fillText('Pilot the survey ship. Hold inside a planet’s ring to scan it.', FIELD.width / 2, 300);
    ctx.fillText('Dodge the asteroids. Gather data crystals. Watch your fuel —', FIELD.width / 2, 324);
    ctx.fillText('dock at Home Station to refuel before you run dry.', FIELD.width / 2, 348);
    ctx.fillStyle = PALETTE.amber;
    ctx.font = `bold 17px ${FONT}`;
    ctx.fillText('Arrows / WASD or hold the mouse to thrust · P to pause', FIELD.width / 2, 396);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText('Press SPACE or click to launch', FIELD.width / 2, 448);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `14px ${FONT}`;
      ctx.fillText(`Best survey: ${best} data`, FIELD.width / 2, 486);
    }
  }

  function drawPaused() {
    panel(440, 250, 400, 160);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillText('PAUSED', FIELD.width / 2, 310);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `16px ${FONT}`;
    ctx.fillText('Press P or SPACE to keep flying', FIELD.width / 2, 348);
  }

  function drawEnd(state, won, best) {
    const surveyed = state.planets.filter((p) => p.scanned).length;
    panel(330, 120, 620, 460);
    ctx.textAlign = 'center';
    ctx.fillStyle = won ? PALETTE.green : PALETTE.red;
    ctx.font = `bold 42px ${FONT}`;
    ctx.fillText(won ? 'SURVEY COMPLETE' : 'MISSION FAILED', FIELD.width / 2, 196);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `18px ${FONT}`;
    if (won) ctx.fillText('All six planets charted. The Reach is mapped.', FIELD.width / 2, 232);
    else ctx.fillText(state.reason || 'The survey ended early.', FIELD.width / 2, 232);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `16px ${FONT}`;
    ctx.fillText(`Data gathered: ${state.data}   ·   Planets: ${surveyed} / ${state.planets.length}   ·   Time: ${formatTime(state.time)}`, FIELD.width / 2, 276);
    ctx.fillText(`Best survey: ${Math.max(best, state.data)} data`, FIELD.width / 2, 304);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('SURVEY LOG', 380, 344);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `13px ${FONT}`;
    state.log.slice(-6).forEach((line, i) => {
      ctx.fillText(line.length > 72 ? `${line.slice(0, 71)}…` : line, 380, 368 + i * 20);
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.amber;
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText('Press SPACE or click to fly again', FIELD.width / 2, 540);
  }

  function draw(state, screen, best) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, view.width, view.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
    drawBackground(state.time);
    drawStation(state.time);
    for (const planet of state.planets) drawPlanet(planet, state.time, state.scanTarget === planet);
    drawScanRing(state, state.time);
    drawAsteroids(state);
    drawCrystals(state, state.time);
    drawShip(state, state.time);
    if (screen === SCREEN_TITLE) {
      drawHud(state, best);
      drawTitle(state, best);
    } else if (screen === SCREEN_PAUSED) {
      drawHud(state, best);
      drawPaused();
    } else if (screen === SCREEN_OVER_WIN) {
      drawHud(state, best);
      drawEnd(state, true, best);
    } else if (screen === SCREEN_OVER_LOSE) {
      drawHud(state, best);
      drawEnd(state, false, best);
    } else {
      drawHud(state, best);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  return { draw, toField };
}
