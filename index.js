// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration (Smart Oil Gauge).
//
// SDK wiring only: handlers are registered BEFORE connect(). The cloud logic
// lives in src/hub.js, the tank device in src/devices/tank.js.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { hasCredentials, normalizeConfig } from './src/config.js';
import { tank as tankDevice } from './src/devices/index.js';
import { Hub } from './src/hub.js';
import { msg } from './src/i18n.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

// Application-level status shown in the Configuration screen.
const hub = new Hub({
  onConnectionChange: (error) => {
    const report = error
      ? gladys.setConnectionStatus(
          false,
          error.code === 'auth'
            ? msg(
                'Sign-in refused: check the e-mail and password.',
                'Connexion refusée : vérifiez l’e-mail et le mot de passe.',
                'Anmeldung abgelehnt: E-Mail und Passwort prüfen.',
                'Inicio de sesión rechazado: revisa el correo y la contraseña.',
              )
            : msg(
                'Smart Oil Gauge cloud unreachable.',
                'Cloud Smart Oil Gauge injoignable.',
                'Smart-Oil-Gauge-Cloud nicht erreichbar.',
                'Nube de Smart Oil Gauge inaccesible.',
              ),
        )
      : gladys.setConnectionStatus(true);
    report.catch(() => {});
  },
});

async function publishTanks() {
  const { tanks } = await hub.refresh(gladys, config, { force: true });
  await gladys.publishDiscoveredDevices(tanks.map((tank) => tankDevice.buildDevice(gladys, tank)));
}

// --- Discovery: Gladys asks for the list of devices --------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> reading the tanks');
  await publishTanks();
});

// --- Polling: one cloud read feeds every tank, at the user's interval --------
gladys.onPoll(async (device) => {
  logger.debug(`onPoll <- ${device.external_id}`);
  await hub.refresh(gladys, config);
});

// --- Manifest action: "Test the connection" button ---------------------------
gladys.onAction('test_connection', async () => {
  const { tanks } = await hub.refresh(gladys, config, { force: true });
  return msg(
    `Connected: ${tanks.length} tank(s) found.`,
    `Connecté : ${tanks.length} cuve(s) trouvée(s).`,
    `Verbunden: ${tanks.length} Tank(s) gefunden.`,
    `Conectado: ${tanks.length} tanque(s) encontrado(s).`,
  );
});

// --- Scene actions and dashboard widgets -------------------------------------
for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, hub, config }));
}
for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, hub, config }));
  gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, hub, config }),
  );
}

// --- Configuration updated by the user ---------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  hub.reset();
  if (hasCredentials(config)) {
    await publishTanks().catch((err) => logger.warn(`Tanks not read: ${err.message}`));
  }
  refreshWidgets(gladys);
});

// --- Connection lifecycle ----------------------------------------------------
gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await gladys.getDevices();
    if (hasCredentials(config)) {
      await publishTanks();
    } else {
      await gladys.setConnectionStatus(
        false,
        msg(
          'Enter your Smart Oil Gauge e-mail and password.',
          'Renseignez l’e-mail et le mot de passe Smart Oil Gauge.',
          'Trage E-Mail und Passwort von Smart Oil Gauge ein.',
          'Introduce el correo y la contraseña de Smart Oil Gauge.',
        ),
      );
    }
    refreshWidgets(gladys);
  } catch (err) {
    // The hub already reported a cloud failure through setConnectionStatus.
    logger.error('Post-connection initialization failed', err.message);
  }
});

// --- Graceful shutdown -------------------------------------------------------
gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the Smart Oil Gauge integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
