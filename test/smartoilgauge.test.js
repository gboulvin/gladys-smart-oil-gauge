import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  AJAX_URL,
  LOGIN_URL,
  LITERS_PER_GALLON,
  SmartOilGaugeClient,
  findNonce,
  parseTank,
} from '../src/smartoilgauge.js';
import { RAW_TANK } from './helpers.js';

test('findNonce reads the hidden nonce input, whatever its attribute order', () => {
  assert.deepEqual(findNonce(`<form><input type="hidden" name="ccf_nonce" value="abc"></form>`), {
    name: 'ccf_nonce',
    value: 'abc',
  });
  assert.deepEqual(findNonce(`<input value='z9' name='login_nonce'>`), {
    name: 'login_nonce',
    value: 'z9',
  });
  assert.equal(findNonce('<input name="user">'), null);
});

test('parseTank converts gallons to liters and computes the fill percentage', () => {
  const tank = parseTank(RAW_TANK);
  assert.equal(tank.id, '1234');
  assert.equal(tank.levelPercent, 40);
  assert.equal(tank.volumeLiters, Math.round(110 * LITERS_PER_GALLON * 10) / 10);
  assert.equal(tank.capacityLiters, Math.round(275 * LITERS_PER_GALLON));
  assert.equal(tank.batteryPercent, 100);
  assert.equal(tank.status, 'active');
});

test('parseTank keeps null for what the gauge did not report', () => {
  const tank = parseTank({ tank_id: 7, tank_name: 'X', sensor_gallons: '', nominal: '275' });
  assert.equal(tank.levelPercent, null);
  assert.equal(tank.volumeLiters, null);
  assert.equal(tank.batteryPercent, null);
  assert.equal(tank.lastRead, null);
});

// A fake cloud: the login page, the login POST, the tank endpoint.
function fakeCloud({ accept = true } = {}) {
  const calls = [];
  const fetchImpl = async (url, options = {}) => {
    calls.push({ url, method: options.method ?? 'GET', body: String(options.body ?? '') });
    if (url === LOGIN_URL && !options.method) {
      return new Response('<input type="hidden" name="ccf_nonce" value="n1">', {
        headers: { 'set-cookie': 'PHPSESSID=sess1; path=/' },
      });
    }
    if (url === LOGIN_URL) {
      return new Response('', { status: 302 });
    }
    assert.equal(url, AJAX_URL);
    const signedIn = accept && options.headers.Cookie.includes('PHPSESSID=sess1');
    return new Response(
      JSON.stringify(signedIn ? { result: 'ok', tanks: [RAW_TANK] } : { result: 'error' }),
    );
  };
  return { fetchImpl, calls };
}

test('getTanks signs in with the nonce, then reads the tanks', async () => {
  const { fetchImpl, calls } = fakeCloud();
  const client = new SmartOilGaugeClient(
    { username: 'me@example.com', password: 'pw' },
    { fetchImpl },
  );
  const tanks = await client.getTanks();
  assert.equal(tanks.length, 1);
  const login = calls.find((c) => c.method === 'POST' && c.url === LOGIN_URL);
  const form = new URLSearchParams(login.body);
  assert.equal(form.get('username'), 'me@example.com');
  assert.equal(form.get('user_pass'), 'pw');
  assert.equal(form.get('ccf_nonce'), 'n1');
});

test('getTanks reuses the session, and signs in again when it expired', async () => {
  const { fetchImpl, calls } = fakeCloud();
  const client = new SmartOilGaugeClient({ username: 'a@b.c', password: 'pw' }, { fetchImpl });
  await client.getTanks();
  const logins = () => calls.filter((c) => c.url === LOGIN_URL && c.method === 'POST').length;
  await client.getTanks();
  assert.equal(logins(), 1, 'the session is reused');
  client.cookies.set('PHPSESSID', 'expired');
  await client.getTanks();
  assert.equal(logins(), 2, 'a refused session triggers a new sign-in');
});

test('refused credentials raise an auth error', async () => {
  const { fetchImpl } = fakeCloud({ accept: false });
  const client = new SmartOilGaugeClient({ username: 'a@b.c', password: 'bad' }, { fetchImpl });
  await assert.rejects(client.getTanks(), { code: 'auth' });
});

test('a network failure raises a network error', async () => {
  const fetchImpl = async () => {
    throw new Error('offline');
  };
  const client = new SmartOilGaugeClient({ username: 'a@b.c', password: 'x' }, { fetchImpl });
  await assert.rejects(client.getTanks(), { code: 'network' });
});
