// -----------------------------------------------------------------------------
// Client of the Smart Oil Gauge (Connected Consumer Fuel) cloud.
//
// The service has no public API key: like the web app, it signs in with the
// account e-mail and password (a PHP session cookie plus a login nonce), then
// reads the tanks through an AJAX endpoint. This mirrors what the Home
// Assistant custom integrations do. Never log the password or the cookie.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'smartoilgauge' });

export const LOGIN_URL = 'https://app.smartoilgauge.com/login.php';
export const AJAX_URL = 'https://app.smartoilgauge.com/ajax/main_ajax.php';
const ORIGIN = 'https://app.smartoilgauge.com';
const USER_AGENT =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const TIMEOUT_MS = 15_000;

export const LITERS_PER_GALLON = 3.785411784;

// Battery health words of the service, mapped to a percentage Gladys can chart.
const BATTERY_PERCENT = { good: 100, ok: 50, poor: 10 };

export class SmartOilGaugeError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'SmartOilGaugeError';
    // 'auth' (refused credentials) | 'network' | 'service' (unexpected answer)
    this.code = code;
  }
}

function cookieHeader(cookies) {
  return [...cookies].map(([name, value]) => `${name}=${value}`).join('; ');
}

function collectCookies(response, cookies) {
  const lines = response.headers.getSetCookie?.() ?? [];
  for (const line of lines) {
    const [pair] = line.split(';');
    const index = pair.indexOf('=');
    if (index > 0) {
      cookies.set(pair.slice(0, index).trim(), pair.slice(index + 1).trim());
    }
  }
}

/** Find the hidden anti-CSRF input of the login page. */
export function findNonce(html) {
  for (const tag of html.match(/<input[^>]*>/gi) ?? []) {
    if (!/nonce/i.test(tag)) {
      continue;
    }
    const name = tag.match(/name=['"]([^'"]+)['"]/i)?.[1];
    const value = tag.match(/value=['"]([^'"]*)['"]/i)?.[1];
    if (name && value !== undefined) {
      return { name, value };
    }
  }
  return null;
}

/**
 * Turn a tank of the service into the values the integration publishes.
 * Returns `null` for a field the gauge has not reported (yet).
 */
export function parseTank(raw) {
  const gallons = Number.parseFloat(raw.sensor_gallons);
  const capacity = Number.parseFloat(raw.nominal);
  const hasVolume = Number.isFinite(gallons);
  const hasCapacity = Number.isFinite(capacity) && capacity > 0;
  const percent =
    hasVolume && hasCapacity ? Math.min(100, Math.round((gallons / capacity) * 1000) / 10) : null;
  const battery = String(raw.battery ?? '').toLowerCase();
  return {
    id: String(raw.tank_id),
    name: String(raw.tank_name ?? `Tank ${raw.tank_id}`),
    volumeLiters: hasVolume ? Math.round(gallons * LITERS_PER_GALLON * 10) / 10 : null,
    capacityLiters: hasCapacity ? Math.round(capacity * LITERS_PER_GALLON) : null,
    levelPercent: percent,
    batteryPercent: BATTERY_PERCENT[battery] ?? null,
    batteryHealth: battery || null,
    // 'Active' | 'Quiet' | 'Offline' according to the service.
    status: String(raw.sensor_status ?? '').toLowerCase() || null,
    lastRead: raw.sensor_rt ? String(raw.sensor_rt) : null,
  };
}

export class SmartOilGaugeClient {
  /**
   * @param {{ username: string, password: string }} credentials
   * @param {{ fetchImpl?: typeof fetch }} [options] `fetchImpl` lets the tests
   *   run without the network.
   */
  constructor({ username, password }, { fetchImpl = globalThis.fetch } = {}) {
    this.username = username;
    this.password = password;
    this.fetch = fetchImpl;
    this.cookies = new Map();
  }

  async request(url, options) {
    try {
      return await this.fetch(url, {
        ...options,
        redirect: 'manual',
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: {
          'User-Agent': USER_AGENT,
          Cookie: cookieHeader(this.cookies),
          ...options.headers,
        },
      });
    } catch (err) {
      throw new SmartOilGaugeError(`Smart Oil Gauge unreachable: ${err.message}`, 'network');
    }
  }

  async login() {
    this.cookies.clear();
    const page = await this.request(LOGIN_URL, { headers: {} });
    collectCookies(page, this.cookies);
    const nonce = findNonce(await page.text());
    if (!nonce) {
      throw new SmartOilGaugeError('Login page without nonce: the service changed', 'service');
    }
    const answer = await this.request(LOGIN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Referer: LOGIN_URL,
        Origin: ORIGIN,
      },
      body: new URLSearchParams({
        username: this.username,
        user_pass: this.password,
        [nonce.name]: nonce.value,
      }),
    });
    collectCookies(answer, this.cookies);
    // The verdict comes from the tank request: a refused login leaves it
    // without a session.
    logger.debug('Login answered', answer.status);
  }

  async fetchTanks() {
    const response = await this.request(AJAX_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Referer: `${ORIGIN}/app.php`,
        Origin: ORIGIN,
        'X-Requested-With': 'XMLHttpRequest',
      },
      body: new URLSearchParams({ action: 'get_tanks_list', tank_id: '0' }),
    });
    let body;
    try {
      body = JSON.parse(await response.text());
    } catch {
      return null;
    }
    return body?.result === 'ok' && Array.isArray(body.tanks) ? body.tanks : null;
  }

  /**
   * Read the tanks, signing in first when the session is missing or expired.
   * @returns {Promise<ReturnType<typeof parseTank>[]>}
   */
  async getTanks() {
    let raw = this.cookies.size > 0 ? await this.fetchTanks() : null;
    if (raw === null) {
      await this.login();
      raw = await this.fetchTanks();
    }
    if (raw === null) {
      throw new SmartOilGaugeError('Sign-in refused: check the e-mail and password', 'auth');
    }
    return raw.map(parseTank);
  }
}
