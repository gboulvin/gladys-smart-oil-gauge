// -----------------------------------------------------------------------------
// Dashboard widget: the level of every tank, the gauge health and a refresh
// shortcut. Contents are declarative (no HTML); see the SDK README.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { hasCredentials } from './config.js';
import { tank as tankDevice } from './devices/index.js';
import { msg } from './i18n.js';

const logger = createLogger({ name: 'widgets' });

export const TANK_LEVELS_WIDGET = 'tank_levels';
const ACTIONS = { REFRESH: 'refresh' };

// The widget budget is small: show the first tanks only (accounts have 1-3).
const MAX_TANKS = 3;

const STATUS_LABELS = {
  active: msg('Active', 'Actif', 'Aktiv', 'Activo'),
  quiet: msg('Quiet', 'Silencieux', 'Ruhig', 'Silencioso'),
  offline: msg('Offline', 'Hors ligne', 'Offline', 'Sin conexión'),
};

function levelColor(tank, config) {
  if (tank.levelPercent === null) {
    return WIDGET_COLORS.NEUTRAL;
  }
  return tank.levelPercent < config.low_level_threshold
    ? WIDGET_COLORS.DANGER
    : WIDGET_COLORS.SUCCESS;
}

function statusColor(status) {
  if (status === 'offline') {
    return WIDGET_COLORS.DANGER;
  }
  return status === 'quiet' ? WIDGET_COLORS.WARNING : WIDGET_COLORS.SUCCESS;
}

// A widget content holds ONE status list: the rows of every tank go in it,
// prefixed with the tank name (labels are capped at 40 characters).
function tankGauge(gladys, tank) {
  const ids = tankDevice.tankIds(gladys, tank);
  const created = gladys.devices.some((device) => device.external_id === ids.device);
  const label = tank.name.slice(0, 24);
  // A tank the user already created is LIVE (follows the published states);
  // otherwise show the value read from the cloud.
  return created
    ? { type: 'gauge', device_feature: ids.feature(tankDevice.FEATURE.LEVEL), label }
    : { type: 'gauge', value: tank.levelPercent ?? 0, min: 0, max: 100, unit: '%', label };
}

function tankStatusItems(tank, config) {
  const name = tank.name.slice(0, 16);
  const prefix = (text) =>
    Object.fromEntries(Object.entries(text).map(([lang, value]) => [lang, `${name}: ${value}`]));
  const items = [
    {
      label: prefix(msg('gauge', 'jauge', 'Messgerät', 'medidor')),
      icon: 'activity',
      value: STATUS_LABELS[tank.status] ?? tank.status ?? '-',
      color: statusColor(tank.status),
    },
  ];
  if (tank.lastRead) {
    items.push({
      label: prefix(msg('last read', 'dernière lecture', 'letzte Messung', 'última lectura')),
      icon: 'clock',
      value: tank.lastRead.slice(0, 40),
      color: WIDGET_COLORS.NEUTRAL,
    });
  }
  if (tank.volumeLiters !== null) {
    items.push({
      label: prefix(msg('volume', 'volume', 'Volumen', 'volumen')),
      icon: 'droplet',
      value: `${Math.round(tank.volumeLiters)} L`,
      color: levelColor(tank, config),
    });
  }
  return items;
}

export const WIDGETS = {
  [TANK_LEVELS_WIDGET]: {
    async get(gladys, { hub, config }) {
      logger.debug(`onWidgetGet <- ${TANK_LEVELS_WIDGET}`);
      const components = [];
      if (!hasCredentials(config)) {
        components.push({
          type: 'text',
          text: msg(
            'Enter your Smart Oil Gauge account in the integration settings.',
            "Renseignez votre compte Smart Oil Gauge dans la configuration de l'intégration.",
            'Trage dein Smart-Oil-Gauge-Konto in den Einstellungen der Integration ein.',
            'Introduce tu cuenta de Smart Oil Gauge en los ajustes de la integración.',
          ),
        });
        return { ttl_seconds: 300, components };
      }
      let tanks = hub.tanks;
      try {
        tanks = (await hub.refresh(gladys, config)).tanks;
      } catch (err) {
        logger.warn(`Widget read failed: ${err.message}`);
      }
      if (tanks.length === 0) {
        components.push({
          type: 'text',
          text: msg(
            'No tank found.',
            'Aucune cuve trouvée.',
            'Kein Tank gefunden.',
            'Ningún tanque.',
          ),
        });
      }
      const shown = tanks.slice(0, MAX_TANKS);
      components.push(...shown.map((tank) => tankGauge(gladys, tank)));
      if (shown.length > 0) {
        components.push({
          type: 'status',
          items: shown.flatMap((tank) => tankStatusItems(tank, config)),
        });
      }
      components.push({
        type: 'button',
        label: msg('Refresh', 'Actualiser', 'Aktualisieren', 'Actualizar'),
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: ACTIONS.REFRESH },
      });
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, hub, config }) {
      logger.info(`onWidgetAction <- ${TANK_LEVELS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        const { tanks } = await hub.refresh(gladys, config, { force: true });
        return msg(
          `${tanks.length} tank(s) updated.`,
          `${tanks.length} cuve(s) mise(s) à jour.`,
          `${tanks.length} Tank(s) aktualisiert.`,
          `${tanks.length} tanque(s) actualizado(s).`,
        );
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
