# Installatie

## Via Marketplace (Home Assistant 2026.11 en nieuwer)

1. Open **Instellingen → Marketplace**.
2. Zoek **Wekker-card**. Als hij niet in de catalogus staat, kies **Toevoegen via link** en gebruik `https://github.com/datahaag/Wekker-card`.
3. Installeer **Wekker-card** en herstart Home Assistant als daarom wordt gevraagd.
4. Open **Instellingen → Apparaten & diensten → Integratie toevoegen**.
5. Zoek **Wekker-card** en bevestig de installatie.
6. Voeg `custom:wekker-card` of `custom:wekker-card-modern` aan een dashboard toe.

## Via HACS (Home Assistant-versies ouder dan 2026.11)

1. Open **HACS → ⋮ → Aangepaste repositories**.
2. Voeg `https://github.com/datahaag/Wekker-card` toe als type **Integratie**.
3. Download **Wekker-card** en herstart Home Assistant.
4. Voeg **Wekker-card** toe via **Instellingen → Apparaten & diensten → Integratie toevoegen**.

Alle runtimebestanden staan in `custom_components/wekker_card`. De integratie registreert de kaart zelf; een Lovelace-resource is niet nodig.

## Migratie vanaf 1.x

Versie 2.0 importeert bestaande instellingen bij de eerste activering. Verwijder of schakel daarna `/config/packages/wekker_card.yaml` uit en herstart Home Assistant nogmaals. Laat de oude en nieuwe wekker niet gelijktijdig actief.

## Verwijderen

Verwijder eerst Wekker-card onder **Instellingen → Apparaten & diensten** en verwijder daarna de download via Marketplace (of HACS op oudere versies). Zelf opgeslagen integratie-instellingen verdwijnen bij het verwijderen van de config-entry.
