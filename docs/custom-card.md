# Custom cards

`custom:wekker-card` wordt samen met de integratie geïnstalleerd en automatisch geladen. Er zijn twee ontwerpen:

- **Wekker-card (Sonos retro)** (`custom:wekker-card`): retro digitale klok, een grote AAN/UIT-schakelaar, statusmeters, SNOOZE, STOP en een apart instellingentabblad.
- **Wekker-card (Sonos modern)** (`custom:wekker-card-modern`): een strakke donkere kaart zonder tabbladen. De wektijden voor ma–vr en za–zo zijn direct in de kaart aan te passen; volume, geluidsbron en licht worden alleen getoond. Alle overige instellingen regel je via de retro kaart of de entities.

Beide uitvoeringen worden in de kaartkiezer aangeboden. Als de moderne kaart eerder niet beschikbaar was, werk dan bij naar versie 2.1.1 of hoger en laad Home Assistant daarna volledig opnieuw.

Plaats hem via de kaartkiezer of handmatig:

```yaml
type: custom:wekker-card
# of
type: custom:wekker-card-modern
```

Je kunt het ontwerp ook per kaart forceren met `style: retro` of `style: modern`.

De lichtlijst toont alle lampen als `LAMP · …` en alle schakelaars als `SCHAKELAAR · …`. Een lamp volgt de geleidelijke opbouw; een schakelaar wordt alleen aan/uit gestuurd.

De favorietenlijst leest de officiële Sonos Favorites-sensor. Voeg een radiostation eerst in de Sonos-app aan Mijn Sonos/Favorieten toe en schakel de Favorites-sensor in Home Assistant in.
