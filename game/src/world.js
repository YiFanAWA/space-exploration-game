// The survey itself: ship physics, planets to scan, drifting asteroids, data
// crystals, fuel and hull, and the win/lose conditions. Pure simulation: no
// drawing and no input here, so the screenshot scenes can run it forward.

import { ASTEROIDS, CRYSTALS, FIELD, FUEL, HULL_MAX, PLANETS, SCAN, SHIP, STATION } from './config.js';
import { int, range } from './random.js';

export const EVENT_SCAN = 1;
export const EVENT_CRYSTAL = 2;
export const EVENT_HIT = 4;
export const EVENT_WIN = 8;
export const EVENT_LOSE = 16;

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** A fresh asteroid: a drifting rock with an irregular outline and a slow spin. */
function makeAsteroid(rnd) {
  const radius = range(rnd, ASTEROIDS.minRadius, ASTEROIDS.maxRadius);
  const angle = rnd() * Math.PI * 2;
  const speed = range(rnd, ASTEROIDS.minSpeed, ASTEROIDS.maxSpeed);
  const points = [];
  const count = int(rnd, 7, 10);
  for (let i = 0; i < count; i += 1) {
    points.push(range(rnd, 0.7, 1.15));
  }
  return {
    x: range(rnd, 60, FIELD.width - 60),
    y: range(rnd, 60, FIELD.height - 60),
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius,
    points,
    spin: range(rnd, -0.6, 0.6),
    rotation: rnd() * Math.PI * 2,
  };
}

/** A fresh data crystal: a floating shard worth data and a little fuel. */
function makeCrystal(rnd, taken) {
  let x = 0;
  let y = 0;
  for (let tries = 0; tries < 40; tries += 1) {
    x = range(rnd, 80, FIELD.width - 80);
    y = range(rnd, 80, FIELD.height - 80);
    let clear = dist(x, y, STATION.x, STATION.y) > 160;
    for (const planet of PLANETS) {
      if (dist(x, y, planet.x, planet.y) < planet.radius + 70) clear = false;
    }
    if (clear) break;
  }
  return { x, y, taken, bob: rnd() * Math.PI * 2 };
}

export function createWorld(rnd) {
  const state = {
    ship: { x: STATION.x + 90, y: STATION.y, vx: 0, vy: 0, angle: 0, thrusting: false },
    fuel: FUEL.max,
    hull: HULL_MAX,
    data: 0,
    time: 0,
    planets: [],
    asteroids: [],
    crystals: [],
    log: [],
    invulnerable: 0,
    stranded: 0,
    won: false,
    lost: false,
    reason: '',
    scanTarget: null,
  };

  function reset() {
    state.ship.x = STATION.x + 90;
    state.ship.y = STATION.y;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.ship.angle = 0;
    state.ship.thrusting = false;
    state.fuel = FUEL.max;
    state.hull = HULL_MAX;
    state.data = 0;
    state.time = 0;
    state.planets = PLANETS.map((p) => ({ ...p, scanned: false, progress: 0 }));
    state.asteroids = [];
    for (let i = 0; i < ASTEROIDS.count; i += 1) state.asteroids.push(makeAsteroid(rnd));
    state.crystals = [];
    for (let i = 0; i < CRYSTALS.count; i += 1) state.crystals.push(makeCrystal(rnd, false));
    state.log = ['Survey launched from Home Station. Six planets to chart.'];
    state.invulnerable = 0;
    state.stranded = 0;
    state.won = false;
    state.lost = false;
    state.reason = '';
    state.scanTarget = null;
  }

  /**
   * Advance the world one step. `ctrl` is { ax, ay } in [-1, 1]: the thrust
   * direction the pilot (or the autopilot) wants. `attract` is true on the
   * title screen, where the ship just drifts and nothing can hurt it.
   * Returns a bitmask of EVENT_* for what happened this step.
   */
  function step(dt, ctrl, attract) {
    if (state.won || state.lost) return 0;
    let events = 0;
    const ship = state.ship;
    state.time += dt;
    if (state.invulnerable > 0) state.invulnerable -= dt;

    // Asteroids always drift, even on the title screen.
    for (const rock of state.asteroids) {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      rock.rotation += rock.spin * dt;
      if (rock.x < rock.radius) { rock.x = rock.radius; rock.vx = Math.abs(rock.vx); }
      if (rock.x > FIELD.width - rock.radius) { rock.x = FIELD.width - rock.radius; rock.vx = -Math.abs(rock.vx); }
      if (rock.y < rock.radius) { rock.y = rock.radius; rock.vy = Math.abs(rock.vy); }
      if (rock.y > FIELD.height - rock.radius) { rock.y = FIELD.height - rock.radius; rock.vy = -Math.abs(rock.vy); }
    }
    for (const crystal of state.crystals) crystal.bob += dt;

    if (attract) {
      // Title drift: the ship hangs near the station, engines idling.
      ship.x = STATION.x + 90 + Math.sin(state.time * 0.3) * 12;
      ship.y = STATION.y + Math.cos(state.time * 0.22) * 10;
      ship.angle = Math.sin(state.time * 0.3) * 0.2;
      return 0;
    }

    const wantX = ctrl?.ax ?? 0;
    const wantY = ctrl?.ay ?? 0;
    const want = Math.hypot(wantX, wantY);
    const nearStation = dist(ship.x, ship.y, STATION.x, STATION.y) < STATION.dockRadius;
    const canThrust = state.fuel > 0;
    ship.thrusting = want > 0.1 && canThrust;
    if (ship.thrusting) {
      const scale = Math.min(1, want);
      ship.vx += (wantX / want) * SHIP.thrust * scale * dt;
      ship.vy += (wantY / want) * SHIP.thrust * scale * dt;
      state.fuel = Math.max(0, state.fuel - FUEL.thrustDrain * dt);
    } else {
      state.fuel = Math.max(0, state.fuel - FUEL.idleDrain * dt);
    }
    if (nearStation) state.fuel = Math.min(FUEL.max, state.fuel + FUEL.stationRefill * dt);

    // Drag and the speed cap, then move, bouncing softly off the map edge.
    const drag = Math.exp(-SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    if (ship.x < SHIP.radius) { ship.x = SHIP.radius; ship.vx = Math.abs(ship.vx) * 0.5; }
    if (ship.x > FIELD.width - SHIP.radius) { ship.x = FIELD.width - SHIP.radius; ship.vx = -Math.abs(ship.vx) * 0.5; }
    if (ship.y < SHIP.radius) { ship.y = SHIP.radius; ship.vy = Math.abs(ship.vy) * 0.5; }
    if (ship.y > FIELD.height - SHIP.radius) { ship.y = FIELD.height - SHIP.radius; ship.vy = -Math.abs(ship.vy) * 0.5; }
    if (speed > 20) ship.angle = Math.atan2(ship.vy, ship.vx);

    // Stranded: out of fuel and away from the station for too long.
    if (state.fuel <= 0 && !nearStation) {
      state.stranded += dt;
      if (state.stranded > 8) {
        state.lost = true;
        state.reason = 'Out of fuel, adrift between the stars.';
        return events | EVENT_LOSE;
      }
    } else {
      state.stranded = 0;
    }

    // Asteroid hits: one hull, a knockback and a short shield.
    if (state.invulnerable <= 0) {
      for (const rock of state.asteroids) {
        if (dist(ship.x, ship.y, rock.x, rock.y) < SHIP.radius + rock.radius * 0.9) {
          state.hull -= 1;
          state.invulnerable = SHIP.invulnerable;
          const push = Math.atan2(ship.y - rock.y, ship.x - rock.x);
          ship.vx += Math.cos(push) * 260;
          ship.vy += Math.sin(push) * 260;
          events |= EVENT_HIT;
          if (state.hull <= 0) {
            state.lost = true;
            state.reason = 'Hull breached by an asteroid.';
            return events | EVENT_LOSE;
          }
          break;
        }
      }
    }

    // Data crystals: fly over one to collect it.
    for (const crystal of state.crystals) {
      if (!crystal.taken && dist(ship.x, ship.y, crystal.x, crystal.y) < SHIP.radius + CRYSTALS.radius + 6) {
        crystal.taken = true;
        state.data += CRYSTALS.data;
        state.fuel = Math.min(FUEL.max, state.fuel + FUEL.crystalBonus);
        state.log.push(`Data crystal recovered · +${CRYSTALS.data} data`);
        events |= EVENT_CRYSTAL;
      }
    }

    // Planet scans: hold still inside a planet's reach and the survey fills.
    state.scanTarget = null;
    for (const planet of state.planets) {
      if (planet.scanned) continue;
      if (dist(ship.x, ship.y, planet.x, planet.y) < planet.radius + SCAN.reach) {
        state.scanTarget = planet;
        planet.progress = Math.min(1, planet.progress + SCAN.rate * dt);
        if (planet.progress >= 1) {
          planet.scanned = true;
          state.data += planet.value;
          state.log.push(`Surveyed ${planet.name} — ${planet.fact} · +${planet.value} data`);
          events |= EVENT_SCAN;
          if (state.planets.every((p) => p.scanned)) {
            state.won = true;
            state.log.push('All six planets charted. Survey complete!');
            return events | EVENT_WIN;
          }
        }
        break;
      }
    }

    return events;
  }

  reset();
  return { state, reset, step };
}
