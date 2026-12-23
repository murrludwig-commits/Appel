# Architektur

## Grundidee

Die Simulation ist vollständig von der Darstellung getrennt. `src/sim` enthält reine Funktionen ohne Browserzugriff. Sie läuft deshalb im Browser, in Tests und in Skripten gleich.

```
src/sim       Spiellogik (rein, reproduzierbar)
src/app       Zustand, Zeitsteuerung, Speichern, Skriptsprache
src/three     3D: Geräte, Möbel, Figuren, Store, Ansichten
src/ui        Oberfläche: Bausteine, Rahmen, Seiten
server        Konten, Spielstände, Fehlerprotokoll
tests         Automatische Tests
scripts       Langzeittest mit Testspieler
```

## Datenfluss

1. `app.act('announce', id, 14)` ruft eine Funktion aus `src/sim/actions.ts` auf.
2. Die Funktion prüft die Eingaben, ändert den `GameState` und meldet Erfolg oder Grund der Ablehnung.
3. Die Oberfläche zeichnet sich neu.

Spieler, KI-Manager und Testspieler nutzen dieselben Aktionen. Kein System kann die Regeln umgehen.

## Zeit

`advance(state, stunden)` rückt die Welt vor. Stündlich rechnet der Store, täglich alles andere, monatlich Konkurrenz und Abschluss, vierteljährlich die Steuer. Das Ergebnis hängt nicht von der Schrittweite ab. Der Zufall steckt im Spielstand, gleicher Startwert ergibt gleichen Verlauf. Die Rechenzeit je Takt ist begrenzt, damit die Oberfläche flüssig bleibt.

## Wichtige Module

| Modul | Aufgabe |
|---|---|
| `types.ts` | Datenmodell, vollständig als JSON speicherbar |
| `catalog.ts` | Alle Inhalte: Kategorien, Bauteile, Technologien, Märkte, Möbel |
| `engineering.ts` | Technische Simulation: Leistung, Wärme, Laufzeit, Volumen, Kosten, Ausfälle |
| `market.ts` | Nachfrage, Kundenentscheidungen, Bewertungen, Konkurrenz, Konjunktur, Store-Besuche |
| `company.ts` | Personal, Forschung, Entwicklung, Fertigung, Logistik, Service, Finanzen |
| `assistant.ts` | Hinweise, KI-Manager, Antworten, Auswertung von Kundenstimmen |
| `newgame.ts` | Neues Spiel und Migration alter Spielstände |

### Designstudio

`sim/chip.ts` leitet aus dem gezeichneten Grundriss die Chipwerte ab, `three/chip3d.ts` zeichnet ihn. `three/geo.ts` baut Gehäuse mit freien Ecken und Kanten (`block`), `three/art.ts` projiziert Zeichnungen auf das Gerät, `three/merge.ts` fasst feste Teile des Stores zusammen. Die weiten Grenzen des freien Modus stehen in `FREE_MAX` (`sim/catalog.ts`) und `limits` (`sim/engineering.ts`).

## Speichern

- **Lokal:** IndexedDB, alle 30 Sekunden und beim Verlassen. Bis zu sechs rotierende Sicherungen je Spielstand.
- **Server:** SQLite, komprimiert, mit Revisionsnummer. Baut ein Gerät auf einem alten Stand auf, meldet der Server einen Konflikt, statt neuere Daten zu überschreiben.
- **Datei:** Export und Import als JSON.

## Sicherheit

Passwörter werden mit scrypt und eigenem Salt gespeichert, Sitzungen nur als Hash. Das Cookie ist `HttpOnly` und `SameSite=Strict`. Der Server prüft die Herkunft schreibender Anfragen, begrenzt Anmeldeversuche und setzt eine Content-Security-Policy. App-Skripte laufen in einem eigenen Interpreter ohne `eval` und mit Schrittgrenze.

## Erweitern

- **Neue Technologie, neues Möbel, neuer Markt:** Eintrag in `catalog.ts`.
- **Neue Produktkategorie:** Eintrag in `CATS`, dazu ein Modell in `three/device.ts`.
- **Neue Aktion:** Funktion in `actions.ts`, sie ist danach typgeprüft über `act` verfügbar.
- **Neues Feld im Spielstand:** `VERSION` erhöhen und einen Schritt in `STEPS` (`newgame.ts`) ergänzen.
- **Neue Seite:** Eintrag in `NAV` (`ui/Shell.tsx`), sie erscheint automatisch in Menü und Suche.

## 3D-Dateien

Die Dateien unter `public/assets3d` werden beim Öffnen des Stores nachgeladen (`src/three/assets.ts`). Fehlen sie, etwa beim Öffnen der Einzeldatei ohne Webserver, zeigt das Spiel die errechneten Materialien und einfache Figuren.

- `scripts/assets/people.py` setzt Figuren aus MakeHuman-Daten zusammen: Körperform, Gesicht, Haut, Haare, Kleidung, 25 Knochen und zwei Gesichtsformen.
- `scripts/assets/kit.py` übernimmt Materialien und Möbel von Poly Haven.
- `src/three/avatars.ts` bewegt die Figuren mit Gelenkwinkeln aus der Ganganalyse, `src/three/geo.ts` baut die Gerätekörper, `src/three/aopass.ts` berechnet die Umgebungsverdeckung.

Die Herkunft aller Dateien steht in `public/assets3d/NACHWEISE.md`.
