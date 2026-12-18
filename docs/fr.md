# Smart Oil Gauge

Suivez le niveau de vos cuves de fioul via le cloud Smart Oil Gauge.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Smart Oil Gauge** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et saisissez l'**e-mail** et le **mot de passe** de votre compte Smart Oil Gauge (celui de app.smartoilgauge.com ; le service n'a pas de clé d'API). Autres réglages : l'intervalle de rafraîchissement (la jauge envoie une mesure environ toutes les heures, 3600 s par défaut) et le seuil de niveau bas (20 % par défaut). Le bouton **Tester la connexion** vérifie votre compte.

## Utilisation

Ouvrez l'onglet **Découverte** et ajoutez les cuves trouvées : chacune devient un appareil avec le niveau de fioul (%), le volume (litres, convertis depuis les gallons du service) et la pile de la jauge (bon = 100 %, correct = 50 %, faible = 10 %). Les valeurs viennent du cloud : l'intégration demande un accès Internet, aucun accès au réseau local (transport : cloud). Le service n'est pas limité à certains pays.

## Scènes et tableaux de bord

**Déclencheurs** : _Niveau de cuve bas_ (une cuve passe sous le seuil ; variables : nom, niveau, volume) et _Jauge hors ligne_ (le service voit la jauge hors ligne). Chacun se déclenche une fois par changement, avec un filtre sur la cuve.

**Action** : _Actualiser les niveaux de cuve_ lit le cloud immédiatement ; sorties : nombre de cuves et niveau le plus bas.

**Widget** : _Cuves de fioul_ affiche une jauge par cuve, l'état de la jauge, la dernière lecture et le volume, avec un bouton actualiser.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-smart-oil-gauge/issues).
