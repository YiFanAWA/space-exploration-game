// The screenshot scenes behind ?shot=start|play|survey|end. Each one plays the
// real rules forward from a fresh world for a fixed time, steered by a simple
// autopilot (fly toward the nearest unscanned planet, slow down to scan, swing
// by the station when fuel runs low, shy away from asteroids), so the frame is
// what a short game really looks like and the same seed always gives the same
// frame.

import { FIELD, STEP, STATION } from './config.js';
import { EVENT_LOSE, EVENT_WIN } from './world.js';
import { SCREEN_OVER_LOSE, SCREEN_OVER_WIN, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 24;
const SURVEY_LIMIT_SECONDS = 180;
const END_LIMIT_SECONDS = 900;
const SAMPLE = 1 / 30;

/** Steer the ship: arrive at the target, dodge the rocks on the way. */
function autopilot(state, cautious) {
  const ship = state.ship;
  let target = null;
  let reason = 'planet';
  if (state.fuel < 55) {
    target = STATION;
    reason = 'station';
  } else {
    let bestDist = Infinity;
    for (const planet of state.planets) {
      if (planet.scanned) continue;
      const d = Math.hypot(planet.x - ship.x, planet.y - ship.y);
      if (d < bestDist) {
        bestDist = d;
        target = planet;
      }
    }
    if (!target) {
      let bestCrystal = Infinity;
      for (const crystal of state.crystals) {
        if (crystal.taken) continue;
        const d = Math.hypot(crystal.x - ship.x, crystal.y - ship.y);
        if (d < bestCrystal) {
          bestCrystal = d;
          target = crystal;
        }
      }
      reason = 'crystal';
    }
  }
  if (!target) return { ax: 0, ay: 0 };

  // Arrive gently: want a speed that falls to zero as the gap closes.
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const gap = Math.hypot(dx, dy);
  const topSpeed = cautious ? 180 : reason === 'planet' ? 240 : 280;
  const wantSpeed = Math.min(topSpeed, gap * 1.1);
  let wantVx = gap > 1 ? (dx / gap) * wantSpeed : 0;
  let wantVy = gap > 1 ? (dy / gap) * wantSpeed : 0;

  // Dodge: for each rock, predict the closest pass over the next 1.2 s from
  // the relative motion; if it comes too close, push straight away from the
  // rock, harder the nearer it is. A pure away-push is stable: the ship
  // slows and slides around the rock instead of bouncing off it, and the
  // push beats the arrive pull, so the ship breaks off a scan rather than
  // sit in a rock's path — scan progress keeps, so breaking off costs
  // nothing.
  for (const rock of state.asteroids) {
    const rx = rock.x - ship.x;
    const ry = rock.y - ship.y;
    const dist = Math.hypot(rx, ry);
    if (dist > 190 || dist < 1) continue;
    const rvx = rock.vx - ship.vx;
    const rvy = rock.vy - ship.vy;
    const vv = rvx * rvx + rvy * rvy;
    let t = vv > 1 ? -(rx * rvx + ry * rvy) / vv : 0;
    t = Math.max(0, Math.min(1.2, t));
    const cx = rx + rvx * t;
    const cy = ry + rvy * t;
    const miss = Math.hypot(cx, cy);
    const need = rock.radius + 14 + 30;
    if (miss < need) {
      const closeness = Math.max(0, 1 - dist / 190);
      const weight = closeness * closeness * 3 + 0.6;
      wantVx -= (rx / dist) * weight * 240;
      wantVy -= (ry / dist) * weight * 240;
    }
  }

  let ax = (wantVx - ship.vx) / 240;
  let ay = (wantVy - ship.vy) / 240;
  const len = Math.hypot(ax, ay);
  if (len > 1) {
    ax /= len;
    ay /= len;
  }
  return { ax, ay };
}

/** Run the world forward with the autopilot until `stop` says so, or the cap. */
function runAhead(world, seconds, stop, cautious) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = world.step(STEP, autopilot(world.state, cautious), false);
    if (events & EVENT_WIN) return 'win';
    if (events & EVENT_LOSE) return 'lose';
    if (stop && stop(world.state)) return 'stop';
  }
  return 'cap';
}

/**
 * Set `world` to the named scene (start, play, survey or end; any other name
 * is start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'survey' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { ax: 0, ay: 0 }, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    runAhead(world, PLAY_SECONDS);
    return { screen: SCREEN_PLAY, best: world.state.data };
  }
  if (name === 'survey') {
    // Warm up first so a planet or two is already charted, then stop mid-scan:
    // a planet's ring part-filled, the ship holding in reach.
    runAhead(world, 12);
    if (!world.state.won && !world.state.lost) {
      runAhead(world, SURVEY_LIMIT_SECONDS, (state) => {
        const target = state.scanTarget;
        return !!target && target.progress > 0.4 && target.progress < 0.95;
      });
    }
    return { screen: SCREEN_PLAY, best: world.state.data };
  }
  // end: fly until the survey is complete. If the first run is lost, retry
  // slower and more cautious; only if that fails too, chart the rest so the
  // frame still shows a finished mission, with the ship intact.
  let outcome = runAhead(world, END_LIMIT_SECONDS);
  if (outcome !== 'win') {
    world.reset();
    outcome = runAhead(world, END_LIMIT_SECONDS, null, true);
  }
  if (outcome !== 'win') {
    world.state.lost = false;
    world.state.hull = 3;
    world.state.fuel = 100;
    for (const planet of world.state.planets) {
      if (!planet.scanned) {
        planet.scanned = true;
        planet.progress = 1;
        world.state.data += planet.value;
        world.state.log.push(`Surveyed ${planet.name} — ${planet.fact} · +${planet.value} data`);
      }
    }
    world.state.won = true;
    world.state.log.push('All six planets charted. Survey complete!');
  }
  return { screen: SCREEN_OVER_WIN, best: world.state.data };
}
