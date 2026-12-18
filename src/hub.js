// -----------------------------------------------------------------------------
// The hub owns the cloud session and the last known tanks. One cloud read feeds
// every tank device: Gladys polls each device once a minute, but the hub only
// asks the service again once the user's refresh interval has elapsed.
// -----------------------------------------------------------------------------

import { DEVICE_POLL_FREQUENCIES, createLogger } from '@gladysassistant/integration-sdk';
import { hasCredentials } from './config.js';
import { SmartOilGaugeClient, SmartOilGaugeError } from './smartoilgauge.js';
import {
  GAUGE_OFFLINE_TRIGGER,
  SCENE_TRIGGER_KEYS,
  TANK_LOW_TRIGGER,
  tank as tankDevice,
} from './devices/index.js';

const logger = createLogger({ name: 'hub' });

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 3600 s interval does not slip to 3660 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

export class Hub {
  /**
   * @param {{ clientFactory?: (credentials) => { getTanks(): Promise<object[]> },
   *   onConnectionChange?: (error: Error | null) => void }} [options]
   */
  constructor({
    clientFactory = (credentials) => new SmartOilGaugeClient(credentials),
    onConnectionChange = () => {},
  } = {}) {
    this.clientFactory = clientFactory;
    this.onConnectionChange = onConnectionChange;
    this.client = null;
    this.clientKey = null;
    this.tanks = [];
    this.lastFetch = null;
    this.inFlight = null;
    // Previous observation per tank id, to fire a trigger on a CHANGE only.
    this.previous = new Map();
  }

  /** Drop the cache (credentials changed): the next read signs in again. */
  reset() {
    this.client = null;
    this.clientKey = null;
    this.lastFetch = null;
  }

  tankByDeviceId(gladys, externalId) {
    return this.tanks.find((tank) => tankDevice.tankIds(gladys, tank).device === externalId);
  }

  /** Read the cloud (or the cache) and publish states and scene events. */
  async refresh(gladys, config, { force = false } = {}) {
    const fresh =
      this.lastFetch !== null &&
      Date.now() - this.lastFetch < config.poll_frequency * 1000 - POLL_TOLERANCE_MS;
    if (!force && fresh) {
      return { tanks: this.tanks, fetched: false };
    }
    // Concurrent polls of several tanks share one cloud read.
    this.inFlight ??= this.#fetch(gladys, config).finally(() => {
      this.inFlight = null;
    });
    return { tanks: await this.inFlight, fetched: true };
  }

  async #fetch(gladys, config) {
    if (!hasCredentials(config)) {
      throw new SmartOilGaugeError('No account configured', 'auth');
    }
    const key = `${config.username}\n${config.password}`;
    if (this.client === null || this.clientKey !== key) {
      this.client = this.clientFactory({ username: config.username, password: config.password });
      this.clientKey = key;
    }
    let tanks;
    try {
      tanks = await this.client.getTanks();
    } catch (err) {
      this.onConnectionChange(err);
      throw err;
    }
    this.onConnectionChange(null);
    this.tanks = tanks;
    this.lastFetch = Date.now();
    logger.info(`Read ${tanks.length} tank(s)`);
    await this.#publish(gladys, config, tanks);
    return tanks;
  }

  async #publish(gladys, config, tanks) {
    // Only the tanks the user created in Gladys accept states (the SDK keeps
    // `gladys.devices` up to date).
    const known = new Set(gladys.devices.map((device) => device.external_id));
    const created = tanks.filter((tank) => known.has(tankDevice.tankIds(gladys, tank).device));
    const states = created.flatMap((tank) => tankDevice.buildStates(gladys, tank));
    if (states.length > 0) {
      await gladys.publishStates(states);
    }
    for (const tank of tanks) {
      await this.#fireEvents(gladys, config, tank);
    }
  }

  async #fireEvents(gladys, config, tank) {
    const before = this.previous.get(tank.id);
    const low = tank.levelPercent !== null && tank.levelPercent < config.low_level_threshold;
    const offline = tank.status === 'offline';
    this.previous.set(tank.id, { low, offline });
    // The first observation only sets the baseline: restarting the container
    // must not replay an alert the user already got.
    if (before === undefined) {
      return;
    }
    const base = { device: tankDevice.tankIds(gladys, tank).device, tank_name: tank.name };
    if (low && !before.low) {
      await this.#fire(gladys, TANK_LOW_TRIGGER, {
        ...base,
        level_percent: tank.levelPercent,
        volume_liters: tank.volumeLiters,
      });
    }
    if (offline && !before.offline) {
      await this.#fire(gladys, GAUGE_OFFLINE_TRIGGER, { ...base, last_read: tank.lastRead });
    }
  }

  async #fire(gladys, key, data) {
    if (!SCENE_TRIGGER_KEYS.includes(key)) {
      throw new Error(`Undeclared scene trigger ${key}`);
    }
    try {
      await gladys.publishSceneEvent(key, data);
    } catch (err) {
      logger.warn(`Scene event ${key} refused: ${err.message}`);
    }
  }
}
