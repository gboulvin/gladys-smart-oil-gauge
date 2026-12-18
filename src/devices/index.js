// -----------------------------------------------------------------------------
// Device registry. The only device type is the oil tank (./tank.js), created
// dynamically from the tanks the cloud account reports (see ../hub.js).
// -----------------------------------------------------------------------------

import * as tank from './tank.js';

export { tank };

// Scene trigger keys the hub fires with `gladys.publishSceneEvent`: each one
// must be declared in the manifest `scene_triggers` (see test/manifest.test.js).
export const TANK_LOW_TRIGGER = 'tank_low';
export const GAUGE_OFFLINE_TRIGGER = 'gauge_offline';
export const SCENE_TRIGGER_KEYS = [TANK_LOW_TRIGGER, GAUGE_OFFLINE_TRIGGER];
