# Flagship – Tech-Konzern-Simulator

**Direkt spielen:** https://murrludwig-commits.github.io/Appel/ (Spielstände bleiben in deinem Browser)

Ein kreatives Designstudio im Browser. Du zeichnest eigene Chips, formst Geräte in Millimetern, malst mit Stift, Finger oder Maus direkt auf das 3D-Modell und stellst alles in deinem begehbaren Store aus. Geld ist ausgeblendet und lässt sich in den Einstellungen in zwei Stufen zuschalten: erst nur verdienen, dann auch ausgeben. Mit beiden Stufen wird daraus die vollständige Unternehmenssimulation.

## Unternehmenssimulation (optional)

Eine Unternehmenssimulation im Browser. Du gründest einen Technikkonzern, entwirfst Geräte aus einzelnen Bauteilen, forschst, produzierst, vermarktest und verkaufst sie in deinem eigenen, begehbaren 3D-Flagship-Store. Alle anderen Bereiche steuerst du über eine Verwaltungsoberfläche.

## Starten

Voraussetzung: Node.js ab Version 22.18.

```bash
npm install
npm run build
npm start          # http://localhost:8787, mit Konten und Serverspeicher
```

| Befehl | Zweck |
|---|---|
| `npm run dev` | Entwicklung mit Server und automatischem Neuladen |
| `npm test` | Automatische Tests |
| `npm run typecheck` | Typprüfung |
| `npm run build:single` | Alles in einer HTML-Datei ohne Server (`dist-single/index.html`) |
| `npm run longrun -- 6 7 normal` | Testspieler: Jahre, Startwert, Schwierigkeit |

Einstellungen für den Server stehen in `.env.example`. Hinter HTTPS sollte `COOKIE_SECURE=1` gesetzt sein.

## Erste Schritte im Spiel

1. **Produkte → Neues Produkt:** Bauteile, Design und Preis wählen, dann „Entwicklung starten“.
2. Zeit oben rechts laufen lassen (Leertaste hält an).
3. **Produktion:** Einer Linie das fertige Produkt zuweisen.
4. **Produkt ankündigen**, dazu eine Kampagne oder Keynote planen.
5. **Store einrichten:** Flächen bestücken und in **Flagship-Store** Kunden beraten.

Der KI-Assistent zeigt jederzeit, was gerade wichtig ist und warum.

## Weiterlesen

- [Architektur](docs/ARCHITEKTUR.md): Aufbau, Datenmodell, Erweiterung
- [Entwicklungsstand](docs/ENTWICKLUNGSSTAND.md): was funktioniert, was geprüft ist, bekannte Grenzen
