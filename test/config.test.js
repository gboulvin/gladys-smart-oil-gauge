import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, hasCredentials, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig keeps user values and coerces numeric strings', () => {
  const config = normalizeConfig({
    username: ' me@example.com ',
    password: 'secret',
    poll_frequency: '600',
    low_level_threshold: '15',
  });
  assert.equal(config.username, 'me@example.com');
  assert.equal(config.poll_frequency, 600);
  assert.equal(config.low_level_threshold, 15);
});

test('normalizeConfig falls back to the default for an invalid number', () => {
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 3600);
});

test('hasCredentials needs both the e-mail and the password', () => {
  assert.equal(hasCredentials(normalizeConfig()), false);
  assert.equal(hasCredentials(normalizeConfig({ username: 'a@b.c' })), false);
  assert.equal(hasCredentials(normalizeConfig({ username: 'a@b.c', password: 'x' })), true);
});
