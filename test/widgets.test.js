import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { tank as tankDevice } from '../src/devices/index.js';
import { TANK_LEVELS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { createTestHub, tankOf } from './helpers.js';

const config = normalizeConfig({ username: 'a@b.c', password: 'pw' });
const widget = WIDGETS[TANK_LEVELS_WIDGET];

function setup(tanks) {
  const gladys = createFakeGladys();
  gladys.devices = [];
  const { hub } = createTestHub({ tanks });
  return { gladys, hub };
}

test('the tank content is rendered exactly as sent', async () => {
  const { gladys, hub } = setup([tankOf(), tankOf({ tank_id: '2', tank_name: 'Cellar' })]);
  const content = await widget.get(gladys, { hub, config });
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components.filter((c) => c.type === 'gauge').length, 2);
});

test('a created tank gets a live gauge bound to its level feature', async () => {
  const { gladys, hub } = setup([tankOf()]);
  const device = tankDevice.buildDevice(gladys, tankOf());
  gladys.devices = [device];
  const content = await widget.get(gladys, { hub, config });
  assert.deepEqual(validateWidgetContent(content), []);
  const gauge = content.components.find((c) => c.type === 'gauge');
  assert.equal(gauge.device_feature, device.features[0].external_id);
});

test('without an account the widget asks for it', async () => {
  const { gladys, hub } = setup([]);
  const content = await widget.get(gladys, { hub, config: normalizeConfig() });
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('a cloud failure still renders the last known tanks', async () => {
  const gladys = createFakeGladys();
  gladys.devices = [];
  const state = { tanks: [tankOf()] };
  const { hub } = createTestHub(state);
  await hub.refresh(gladys, config);
  state.error = new Error('down');
  const content = await widget.get(gladys, { hub, config: { ...config, poll_frequency: 300 } });
  assert.deepEqual(validateWidgetContent(content), []);
});

test('the refresh button forces a read and answers a short toast', async () => {
  const { gladys, hub } = setup([tankOf()]);
  const content = await widget.get(gladys, { hub, config });
  const { action } = content.components.find((c) => c.type === 'button');
  const message = await widget.action(gladys, { actionKey: action.key, hub, config });
  assert.ok(message.en.length <= 200);
  assert.match(message.en, /1 tank/);
});

test('an unknown widget action fails, so the user sees the error', async () => {
  const { gladys, hub } = setup([]);
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', hub, config }), /Unknown/);
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
