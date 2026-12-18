# Smart Oil Gauge

Heizöl-Tankstand über die Smart-Oil-Gauge-Cloud überwachen.

## Installation

1. Öffne in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suche **Smart Oil Gauge** und klicke auf **Installieren**.
3. Warte, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffne den Tab **Konfiguration** und gib **E-Mail** und **Passwort** deines Smart-Oil-Gauge-Kontos ein (das von app.smartoilgauge.com; der Dienst hat keinen API-Schlüssel). Weitere Einstellungen: das Aktualisierungsintervall (das Messgerät sendet etwa stündlich, Standard 3600 s) und die Schwelle für niedrigen Stand (Standard 20 %). Mit **Verbindung testen** prüfst du dein Konto.

## Nutzung

Öffne den Tab **Entdeckung** und füge die gefundenen Tanks hinzu: Jeder wird ein Gerät mit Füllstand (%), Volumen (Liter, aus den Gallonen des Dienstes umgerechnet) und Messgerätebatterie (gut = 100 %, ok = 50 %, schwach = 10 %). Die Werte kommen aus der Cloud: Die Integration braucht Internet, keinen Zugriff auf das lokale Netz (Transport: Cloud). Der Dienst ist nicht auf bestimmte Länder beschränkt.

## Szenen und Dashboards

**Auslöser**: _Tankstand niedrig_ (ein Tank fällt unter die Schwelle; Variablen: Name, Stand, Volumen) und _Messgerät offline_ (der Dienst zeigt das Messgerät offline). Jeder löst einmal pro Änderung aus, mit Filter auf den Tank.

**Aktion**: _Tankstände aktualisieren_ liest die Cloud sofort; Ausgaben: Anzahl der Tanks und niedrigster Stand.

**Widget**: _Öltanks_ zeigt pro Tank ein Messgerät, den Gerätestatus, die letzte Messung und das Volumen, mit Aktualisieren-Taste.

## Hilfe

Eine Frage oder ein Problem? Frage im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffne ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-smart-oil-gauge/issues).
