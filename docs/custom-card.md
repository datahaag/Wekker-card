# Custom cards

`custom:wekker-card` wordt samen met de integratie geïnstalleerd en automatisch geladen. Er zijn twee ontwerpen:

- **Wekker-card (Sonos retro)** (`custom:wekker-card`): retro digitale klok, een grote AAN/UIT-schakelaar, statusmeters, SNOOZE, STOP en een apart instellingentabblad.
- **Wekker-card (Sonos modern)** (`custom:wekker-card-modern`): een compacte aluminiumkleurige kaart met een zwartglazen klokdisplay, zonder instellingsblokken. Statusinformatie staat op één kleine regel; alle instellingen regel je via de retro kaart of de Home Assistant-entiteiten.

Beide uitvoeringen worden in de kaartkiezer aangeboden. De moderne kaart is beschikbaar vanaf versie 2.1.1. Vanaf versie 2.1.3 is ook de registrywissel in Home Assistant 2026.8 en nieuwer afgevangen. Na een update laad Home Assistant en de browser volledig opnieuw.

Plaats hem via de kaartkiezer of handmatig:

```yaml
type: custom:wekker-card
# of
type: custom:wekker-card-modern
```

Je kunt het ontwerp ook per kaart forceren met `style: retro` of `style: modern`.

De lichtlijst toont alle lampen als `LAMP · …` en alle schakelaars als `SCHAKELAAR · …`. Een lamp volgt de geleidelijke opbouw; een schakelaar wordt alleen aan/uit gestuurd.

De favorietenlijst leest de officiële Sonos Favorites-sensor. Voeg een radiostation eerst in de Sonos-app aan Mijn Sonos/Favorieten toe en schakel de Favorites-sensor in Home Assistant in.
