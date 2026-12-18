import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { tank as tankDevice } from '../src/devices/index.js';
import { normalizeConfig } from '../src/config.js';
import { SmartOilGaugeError } from '../src/smartoilgauge.js';
import { createGladysWithDevices, createTestHub, tankOf } from './helpers.js';

const config = normalizeConfig({ username: 'a@b.c', password: 'pw' });

test('Gladys accepts the discovery payload of a tank', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices([tankDevice.buildDevice(gladys, tankOf())]);
  assert.equal(gladys.fake.discoveredDevices.length, 1);
});

test('the external id comes from the tank id, not from its name', () => {
  const gladys = createFakeGladys();
  const before = tankDevice.buildDevice(gladys, tankOf({ tank_name: 'Garage' }));
  const renamed = tankDevice.buildDevice(gladys, tankOf({ tank_name: 'Cellar' }));
  assert.equal(before.external_id, renamed.external_id);
  assert.equal(before.external_id, gladys.externalIds('tank', '1234').device);
});

test('every feature carries the columns Gladys needs to create it', () => {
  const gladys = createFakeGladys();
  const { features } = tankDevice.buildDevice(gladys, tankOf());
  assert.equal(features.length, 3);
  for (const feature of features) {
    assert.ok(feature.name, 'name');
    assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max), 'min/max');
    assert.ok(feature.min <= feature.max, 'min <= max');
    assert.equal(feature.read_only, true);
    assert.equal(typeof feature.has_feedback, 'boolean');
  }
  assert.equal(
    tankDevice.buildDevice(gladys, tankOf()).poll_frequency,
    DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
  );
});

test('buildStates skips what the gauge did not report', () => {
  const gladys = createFakeGladys();
  assert.equal(tankDevice.buildStates(gladys, tankOf()).length, 3);
  const partial = tankOf({ sensor_gallons: '', battery: '' });
  assert.equal(tankDevice.buildStates(gladys, partial).length, 0);
});

function setup(rawTanks) {
  const gladys = createFakeGladys();
  const state = { tanks: rawTanks };
  const { hub, calls } = createTestHub(state);
  return { gladys, state, hub, calls };
}

test('the hub publishes the states of the tanks the user created', async () => {
  const { gladys, hub } = setup([tankOf()]);
  const device = tankDevice.buildDevice(gladys, tankOf());
  gladys.devices = [device];
  await gladys.publishDiscoveredDevices([device]);
  gladys.fake.devices.push(device);
  await hub.refresh(gladys, config);
  assert.equal(gladys.fake.lastState(device.features[0].external_id), 40);
});

test('one cloud read feeds every poll within the refresh interval', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const { gladys, hub, calls } = setup([tankOf()]);
  gladys.devices = [];
  assert.equal((await hub.refresh(gladys, config)).fetched, true);
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
  assert.equal((await hub.refresh(gladys, config)).fetched, false, 'cached');
  t.mock.timers.tick(3_600_000);
  assert.equal((await hub.refresh(gladys, config)).fetched, true, 'due again');
  assert.equal(calls.reads, 2);
});

test('concurrent refreshes share one cloud read', async () => {
  const { gladys, hub, calls } = setup([tankOf()]);
  gladys.devices = [];
  await Promise.all([hub.refresh(gladys, config), hub.refresh(gladys, config)]);
  assert.equal(calls.reads, 1);
});

test('a failed read is reported, then retried at the next poll', async () => {
  const gladys = createFakeGladys();
  gladys.devices = [];
  const state = { tanks: [tankOf()], error: new SmartOilGaugeError('down', 'network') };
  const { hub } = createTestHub(state);
  await assert.rejects(hub.refresh(gladys, config), { code: 'network' });
  state.error = null;
  assert.equal((await hub.refresh(gladys, config)).fetched, true);
});

test('refreshing without an account fails with an auth error', async () => {
  const { gladys, hub } = setup([]);
  await assert.rejects(hub.refresh(gladys, normalizeConfig()), { code: 'auth' });
});

test('tank_low fires once when the level crosses the threshold, not at startup', async () => {
  const gladys = createGladysWithDevices([]);
  const state = { tanks: [tankOf({ sensor_gallons: '100' })] };
  const { hub } = createTestHub(state);
  await hub.refresh(gladys, config, { force: true });
  assert.equal(gladys.fake.sceneEvents.length, 0, 'baseline only');

  state.tanks = [tankOf({ sensor_gallons: '40' })]; // 14.5 % < 20 %
  await hub.refresh(gladys, config, { force: true });
  assert.equal(gladys.fake.sceneEvents.length, 1);
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, 'tank_low');
  assert.equal(event.data.device, gladys.externalIds('tank', '1234').device);
  assert.equal(event.data.tank_name, 'Garage');
  assert.equal(event.data.level_percent, 14.5);

  await hub.refresh(gladys, config, { force: true });
  assert.equal(gladys.fake.sceneEvents.length, 1, 'still low: no new event');
});

test('gauge_offline fires when the service reports the gauge offline', async () => {
  const gladys = createGladysWithDevices([]);
  const state = { tanks: [tankOf()] };
  const { hub } = createTestHub(state);
  await hub.refresh(gladys, config, { force: true });
  state.tanks = [tankOf({ sensor_status: 'Offline' })];
  await hub.refresh(gladys, config, { force: true });
  assert.deepEqual(
    gladys.fake.sceneEvents.map((event) => event.key),
    ['gauge_offline'],
  );
  assert.equal(gladys.fake.sceneEvents[0].data.last_read, '2026-12-18 08:00:00');
});
