// Shared fixtures: a fake cloud answer and a hub reading it, no network.
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { Hub } from '../src/hub.js';
import { parseTank } from '../src/smartoilgauge.js';

export const RAW_TANK = {
  tank_id: '1234',
  tank_name: 'Garage',
  sensor_gallons: '110.0',
  nominal: '275',
  battery: 'Good',
  sensor_status: 'Active',
  sensor_rt: '2026-12-18 08:00:00',
};

export const tankOf = (overrides = {}) => parseTank({ ...RAW_TANK, ...overrides });

/** A hub whose cloud answers with `state.tanks`; `state.error` makes it fail. */
export function createTestHub(state) {
  const calls = { reads: 0 };
  const hub = new Hub({
    clientFactory: () => ({
      async getTanks() {
        calls.reads += 1;
        if (state.error) {
          throw state.error;
        }
        return state.tanks;
      },
    }),
  });
  return { hub, calls };
}

/** A fake Gladys where the tanks of `tanks` are already created as devices. */
export function createGladysWithDevices(devices) {
  const gladys = createFakeGladys();
  gladys.devices = devices;
  return gladys;
}
