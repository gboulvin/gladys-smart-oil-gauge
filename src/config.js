// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the `config_schema` of
// the manifest. This module provides defaults and normalizes the received
// object, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest.
export const DEFAULT_CONFIG = {
  // Account of app.smartoilgauge.com (no API key exists for this service).
  username: '',
  password: '',
  // Seconds between two reads of the cloud. The gauge itself only uploads about
  // once an hour, so asking more often is useless (and rude to the service).
  poll_frequency: 3600,
  // Below this fill percentage the `tank_low` scene trigger fires.
  low_level_threshold: 20,
  // Reserved key (NOT in config_schema): the manifest declares only the cloud
  // transport, so Gladys shows no local/cloud choice; kept for completeness.
  GLADYS_PREFER_LOCAL: true,
};

const numberOr = (value, fallback) => {
  const number = Number(value ?? fallback);
  return Number.isFinite(number) ? number : fallback;
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    username: String(raw.username ?? '').trim(),
    password: String(raw.password ?? ''),
    // Config may arrive as strings from a form.
    poll_frequency: numberOr(raw.poll_frequency, DEFAULT_CONFIG.poll_frequency),
    low_level_threshold: numberOr(raw.low_level_threshold, DEFAULT_CONFIG.low_level_threshold),
    GLADYS_PREFER_LOCAL: raw.GLADYS_PREFER_LOCAL !== false,
  };
}

/** True when the account fields are filled in. */
export function hasCredentials(config) {
  return config.username !== '' && config.password !== '';
}
