# Wekker-card voor Home Assistant

[![Validate](https://github.com/datahaag/Wekker-card/actions/workflows/validate.yml/badge.svg)](https://github.com/datahaag/Wekker-card/actions/workflows/validate.yml)

Wekker-card is één Home Assistant Marketplace-integratie met een retro dashboardkaart, een moderne dashboardkaart, een gebeurtenisgestuurde Sonos-wekker en een optionele lichtwekker. Vanaf versie 2.0 zijn geen ZIP, Terminal-opdracht, package of wijzigingen in `configuration.yaml` meer nodig.

### App-icoon

![Wekker-card app-icoon](custom_components/wekker_card/brand/icon-pack/wekker-card-icon-256.png)

Het [iconpakket](custom_components/wekker_card/brand/icon-pack/) bevat PNG-versies van 80, 256, 512 en 1024 pixels en twee originelen. Het 256-pixel icoon is ook ingesteld als `brand/icon.png`.

### Retro-uitvoering

![Voorbeeld van Wekker-card retro met apart instellingentabblad](https://raw.githubusercontent.com/datahaag/Wekker-card/main/docs/wekker-card-preview.svg)

### Moderne uitvoering

![Voorbeeld van Wekker-card modern met minder instellingen op het hoofdscherm](https://raw.githubusercontent.com/datahaag/Wekker-card/main/docs/wekker-card-modern-preview.svg)

## Functies

- aparte week- en weekendwektijd;
- duidelijke actuele tijd, volgende wektijd en beide ingestelde tijden;
- Sonos-speler kiezen uit de officiële Sonos-integratie;
- Radio 538, Qmusic, Sublime en andere opgeslagen Mijn Sonos/Favorieten kiezen;
- geleidelijke volume-opbouw zonder periodieke statuscontrole;
- optionele lamp die dezelfde opbouw volgt;
- alle `light.*`- en `switch.*`-entiteiten, duidelijk gemarkeerd als `LAMP` of `SCHAKELAAR`;
- onbeperkte snooze en STOP voor alleen de actuele wekcyclus;
- persistente instellingen die na een herstart worden hersteld;
- kaart en backend samen onder `custom_components/wekker_card`.

## Installeren: één geheel via Marketplace

1. Open **Instellingen → Marketplace**.
2. Zoek **Wekker-card**. Als je hem niet in de catalogus vindt, kies **Toevoegen via link** en voeg `https://github.com/datahaag/Wekker-card` toe.
3. Open Wekker-card en installeer de integratie.
4. Herstart Home Assistant als daarom wordt gevraagd.
5. Open **Instellingen → Apparaten & diensten → Integratie toevoegen**.
6. Zoek **Wekker-card** en kies **Toevoegen**.

Op Home Assistant-versies ouder dan 2026.11 verloopt de installatie via HACS.

De integratie registreert de frontendkaart zelf. Er hoeft geen dashboardbron te worden aangemaakt.

## Kaart toevoegen

Na het installeren van de integratie open je een dashboard en kies je **Dashboard bewerken → Kaart toevoegen**. Kies **Wekker-card (Sonos retro)** voor de klassieke kaart met instellingentabblad, of **Wekker-card (Sonos modern)** voor de compacte kaart. Beide kaarten bedienen dezelfde wekker; je kunt dus ook beide ontwerpen op je dashboards gebruiken.

Handmatig toevoegen kan met een van deze kaarttypen:

```yaml
type: custom:wekker-card
# of
type: custom:wekker-card-modern
```

## Wekker bedienen

Klik bovenaan op **SONOS SMART ALARM** om het weekschema in of uit te schakelen. De punt is rood wanneer de wekker uitstaat en groen wanneer hij actief is. **STOP** stopt de muziek en het licht van alleen de huidige cyclus; het weekschema blijft ingeschakeld. **SNOOZE** pauzeert de actieve cyclus gedurende de ingestelde snoozeduur. Daarna beginnen volume en een dimbare lamp op 1% en lopen ze in 30 seconden lineair op naar de ingestelde eindwaarden.

Open **INSTELLINGEN** om de Sonos-speler, favoriet of stream, tijden, volumes, lichtbron en helderheid te kiezen. Druk op **VERVERS** wanneer een nieuwe Sonos-speler, favoriet, lamp of schakelaar is toegevoegd.

## Externe schakelaars en knoppen

De wekker kan vanuit iedere aparte Home Assistant-automatisering worden bediend. Gebruik `switch.wekker_card_enabled` voor aan/uit en druk vanuit een automatisering op `button.wekker_card_snooze` of `button.wekker_card_stop`. Volledige voorbeelden staan in [docs/automations.md](docs/automations.md).

## Bijwerken via Marketplace

Nieuwe releases verschijnen als update in Marketplace. Open **Instellingen → Marketplace → Wekker-card → Bijwerken** en herstart Home Assistant als daarom wordt gevraagd. De integratie gebruikt bij iedere versie een nieuwe frontend-URL, zodat de bijgewerkte kaart niet door een oude browsercache wordt vervangen.

## Migratie vanaf 1.x

De integratie leest bestaande `input_*`-instellingen van het oude `packages/wekker_card.yaml` eenmalig in. Daarna gebruikt versie 2.0 eigen persistente entiteiten. Schakel de oude package vervolgens uit of verwijder hem om te voorkomen dat twee wekkers tegelijk actief worden. De integratie schakelt de oude algemene wekkerhelper bij de eerste start uit wanneer deze nog aanstaat.

## Architectuur

De backend plant alleen exacte callbacks voor de starttijd, wektijd en eventuele snoozetijd. Alleen tijdens een actieve volume-/lichtopbouw worden noodzakelijke apparaatcommando's verstuurd. Er is geen `time_pattern`-poller en er worden geen periodieke statussen vastgelegd.

De runtime bestaat volledig uit:

```text
custom_components/wekker_card/
```

## Veilig gebruik

Test eerst met een laag volume, een tijd enkele minuten in de toekomst en een korte opbouw. Controleer Sonos, licht, SNOOZE, STOP en herstel na een Home Assistant-herstart voordat je de wekker voor belangrijke afspraken gebruikt.

## Licentie

[MIT](LICENSE). Home Assistant en Sonos zijn handelsmerken van hun respectieve eigenaren.
