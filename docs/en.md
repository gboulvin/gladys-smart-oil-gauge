# Smart Oil Gauge

Monitor your heating oil tank levels from the Smart Oil Gauge cloud.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Smart Oil Gauge** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and enter the **e-mail** and **password** of your Smart Oil Gauge account (the one used on app.smartoilgauge.com; the service has no API key). Other settings: the refresh interval (the gauge uploads about once an hour, 3600 s by default) and the low level threshold (20 % by default). Use **Test the connection** to check your account.

## Usage

Open the **Discovery** tab and add the tanks found: each one becomes a device with the oil level (%), the volume (liters, converted from the gallons of the service) and the gauge battery (good = 100 %, ok = 50 %, poor = 10 %). Values come from the cloud: the integration needs an Internet connection and no local network access (transport: cloud). The service is not limited to some countries.

## Scenes and dashboards

**Triggers**: _Tank level low_ (a tank dropped below the threshold; variables: tank name, level, volume) and _Gauge offline_ (the service shows the gauge offline). Each fires once per change, with a filter on the tank.

**Action**: _Refresh the tank levels_ reads the cloud now; outputs: number of tanks and lowest level.

**Widget**: _Oil tanks_ shows a gauge per tank, the gauge status, last read and volume, with a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-smart-oil-gauge/issues).
