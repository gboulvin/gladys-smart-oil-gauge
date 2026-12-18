// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`), keyed by the same `key`; index.js
// registers each with `gladys.onSceneAction`. Scene TRIGGERS are fired by the
// hub (src/hub.js) when a tank crosses the low threshold or a gauge goes quiet.
//
// Rules: `fields` arrive resolved; resolve an object of the declared scalar
// `outputs`; a throw fails THIS action only. Never fire a scene event as a
// consequence of a received action (a scene bound to it would loop).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Force a cloud read now instead of waiting for the refresh interval.
  async refresh_tanks(gladys, { hub, config }) {
    logger.info('Scene action refresh_tanks');
    const { tanks } = await hub.refresh(gladys, config, { force: true });
    const levels = tanks.map((tank) => tank.levelPercent).filter((level) => level !== null);
    const outputs = { tank_count: tanks.length };
    if (levels.length > 0) {
      outputs.lowest_level_percent = Math.min(...levels);
    }
    return outputs;
  },
};
