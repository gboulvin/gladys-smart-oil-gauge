// -----------------------------------------------------------------------------
// Device type: OIL TANK. One Gladys device per tank of the account, found in
// the cloud (see src/hub.js). Read-only: level (%), volume (L), gauge battery.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'tank';

// Feature keys, kept in one place so discovery and publication agree.
export const FEATURE = { LEVEL: 'level', VOLUME: 'volume', BATTERY: 'battery' };

// Fallback range of the volume feature when the capacity is unknown.
const DEFAULT_MAX_LITERS = 100_000;

// The tank id given by the service is the stable platform id: never the name.
export const tankIds = (gladys, tank) => gladys.externalIds(DEVICE_TYPE, tank.id);

export function buildDevice(gladys, tank) {
  const ids = tankIds(gladys, tank);
  return {
    name: `Smart Oil Gauge - ${tank.name}`,
    external_id: ids.device,
    // Polled once a minute by Gladys; the user's refresh interval is applied
    // by the hub (the gauge uploads about hourly anyway).
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: [
      {
        name: 'Oil level',
        external_id: ids.feature(FEATURE.LEVEL),
        category: DEVICE_FEATURE_CATEGORIES.LEVEL_SENSOR,
        type: DEVICE_FEATURE_TYPES.LEVEL_SENSOR.LIQUID_LEVEL_PERCENT,
        unit: DEVICE_FEATURE_UNITS.PERCENT,
        min: 0,
        max: 100,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
      {
        name: 'Oil volume',
        external_id: ids.feature(FEATURE.VOLUME),
        category: DEVICE_FEATURE_CATEGORIES.VOLUME_SENSOR,
        type: DEVICE_FEATURE_TYPES.VOLUME_SENSOR.DECIMAL,
        unit: DEVICE_FEATURE_UNITS.LITER,
        min: 0,
        max: tank.capacityLiters ?? DEFAULT_MAX_LITERS,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
      {
        name: 'Gauge battery',
        external_id: ids.feature(FEATURE.BATTERY),
        category: DEVICE_FEATURE_CATEGORIES.BATTERY,
        type: DEVICE_FEATURE_TYPES.BATTERY.INTEGER,
        unit: DEVICE_FEATURE_UNITS.PERCENT,
        min: 0,
        max: 100,
        read_only: true,
        has_feedback: false,
        keep_history: false,
      },
    ],
  };
}

/** States to publish for a tank: a value the gauge did not report is skipped. */
export function buildStates(gladys, tank) {
  const ids = tankIds(gladys, tank);
  const values = [
    [FEATURE.LEVEL, tank.levelPercent],
    [FEATURE.VOLUME, tank.volumeLiters],
    [FEATURE.BATTERY, tank.batteryPercent],
  ];
  return values
    .filter(([, value]) => value !== null)
    .map(([feature, state]) => ({ device_feature_external_id: ids.feature(feature), state }));
}
