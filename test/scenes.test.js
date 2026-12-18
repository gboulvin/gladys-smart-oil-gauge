import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { SCENE_TRIGGER_KEYS } from '../src/devices/index.js';
import { normalizeConfig } from '../src/config.js';
import { createTestHub, tankOf } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ username: 'a@b.c', password: 'pw' });
const keysOf = (list) => (list ?? []).map((entry) => entry.key);

test('refresh_tanks forces a read and returns only declared outputs', async () => {
  const gladys = createFakeGladys();
  gladys.devices = [];
  const { hub, calls } = createTestHub({
    tanks: [tankOf(), tankOf({ tank_id: '2', sensor_gallons: '55' })],
  });
  await hub.refresh(gladys, config);
  const outputs = await SCENE_ACTIONS.refresh_tanks(gladys, { fields: {}, hub, config });
  assert.equal(calls.reads, 2, 'the cache is bypassed');
  assert.deepEqual(outputs, { tank_count: 2, lowest_level_percent: 20 });
  const declared = keysOf(manifest.scene_actions.find((a) => a.key === 'refresh_tanks').outputs);
  for (const key of Object.keys(outputs)) {
    assert.ok(declared.includes(key), `output "${key}" is not declared`);
  }
});

test('refresh_tanks omits the lowest level when no gauge reported one', async () => {
  const gladys = createFakeGladys();
  gladys.devices = [];
  const { hub } = createTestHub({ tanks: [] });
  const outputs = await SCENE_ACTIONS.refresh_tanks(gladys, { fields: {}, hub, config });
  assert.deepEqual(outputs, { tank_count: 0 });
});

test('the trigger data only carries keys the triggers declare', async () => {
  const gladys = createFakeGladys();
  gladys.devices = [];
  const state = { tanks: [tankOf()] };
  const { hub } = createTestHub(state);
  await hub.refresh(gladys, config, { force: true });
  state.tanks = [tankOf({ sensor_gallons: '10', sensor_status: 'Offline' })];
  await hub.refresh(gladys, config, { force: true });
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key).sort(),
    [...SCENE_TRIGGER_KEYS].sort(),
  );
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = manifest.scene_triggers.find((t) => t.key === key);
    const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
    for (const [name, value] of Object.entries(data)) {
      assert.ok(declared.includes(name), `${key}: data.${name} would be dropped`);
      assert.ok(value === null || typeof value !== 'object');
    }
  }
});
