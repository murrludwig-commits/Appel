# Entwicklungsstand

## Designstudio

- **Form:** Displaygröße, Breite und Höhe in Zoll, Dicke in Millimetern, Ecken rund, weich, 45° oder eckig (auch einzeln), Kanten rund, 45° oder glatt. Display und Akku wachsen auf Wunsch mit. Alternativ zeichnet man den Umriss frei.
- **Zeichnen:** Stift, Marker, Airbrush und Radierer direkt auf dem 3D-Gerät, mit Stiftdruck.
- **Chip-Studio:** Blöcke und Leitungen auf dem Silizium zeichnen, Kernzahlen direkt eingeben (bis 512 je CPU-Kernart, 2.000 GPU-Kerne, 20.000 TOPS), Fläche bis 60 × 60 mm.
- **Kameras und Display:** Direkt am Gerät einstellbar: bis neun Objektive mit Anordnung, Größe und Hauptobjektiv, bis vier Frontkameras als Punktloch, Pille, Kerbe oder Tropfen, dazu alle technischen Werte. Dabei entsteht automatisch ein eigenes Bauteil.
- **Sparsam:** Die 3D-Ansichten im Studio zeichnen nur bei Bewegung.
- **Software-Studio:** Stil, Hintergrund (auch gezeichnet), Startseite, Apps und Funktionen werden direkt an der Vorschau gestaltet. Vorschau und 3D-Gerät nutzen dieselbe Zeichnung (`homeLayout`, `drawScreen` in `src/three/screen.ts`). Das System belegt mit allen Funktionen unter 3 GB Arbeitsspeicher. Die System-Apps sind kleine Nachbildungen, Anrufe und Aufnahmen sind nur gespielt.
- **KI:** Im Claude-Artefakt fragt der KI-Designer Claude über das Konto der Person (`src/app/ai.ts`, `src/ui/AiDock.tsx`). Die Antwort ist JSON, wird auf erlaubte Felder und Grenzen geprüft und über die normalen Aktionen ausgeführt. Löschen ist nicht möglich, der letzte Schritt lässt sich zurücknehmen. Ohne Claude (etwa GitHub Pages) bleibt der Assistent im Handysystem regelbasiert.
- **Fachbegriffe:** `src/app/concepts.ts` legt fest, was etwa ein Gaming- oder Kamera-Handy ausmacht. Die KI (günstigstes Modell) wählt nur den Begriff und eigene Gestaltung, das Studio ergänzt die Bauteile, prüft Platz und Wärme und zeigt gerechnete Werte. Zahlen aus dem Wunsch haben Vorrang. Ohne Claude entwirft derselbe Teil neue Geräte allein.
- **KI-Zubehör:** KI-Server mit 4 bis 48 Einschüben (`src/sim/rack.ts`), Hologramm-Projektor und Studio-Display, dazu der Profi-Computer mit denselben Einschüben (3D-Modelle in `src/three/aidevices.ts`, Bedienung in `src/ui/pages/aidevices.tsx`). Chips gibt es auch als reine Grafik-, Leistungs- oder KI-Chips. Sie kommen in den Server oder als Zusatzchip in andere Geräte.
- **Platz im Gehäuse:** Akkus, Chips, Kühlungen, Speicher und Lautsprecher lassen sich mehrfach einbauen (`more` im Gerät, `roomOf` in `src/sim/engineering.ts`). Server und Profi-Computer bekommen beim Vergrößern mehr Einschübe (`baysFor`) und in der Tiefe größere Karten (`bayMax`).
- **Bedienung:** Beim Ändern bleiben Blickwinkel und Zoom erhalten, die 3D-Ansicht bleibt neben den Reglern stehen.
- **Store-Leistung:** Feste Teile werden zusammengefasst, Schatten nur bei Bedarf berechnet, die Auflösung passt sich laufend an. In der Testumgebung ohne Grafikkarte sank die Zahl der Zeichenaufrufe von rund 500 auf 45 bis 55.

## Funktioniert

| Bereich | Umfang |
|---|---|
| Fundament | Konten, lokale und zentrale Spielstände, Sicherungen, Konfliktschutz, Export, Migration, Fehlerprotokoll |
| Produkte | 9 Kategorien, Modellstufen, Generationen, Sondereditionen, Namensvorschläge, Vergleich im echten Größenverhältnis |
| Hardware | 13 Bauteilarten, eigene Bauteile, Innenaufbau, Wärme, Laufzeit, Kosten, Ausfälle |
| Design | Maße, Radien, Materialien, Farben, Kameraform, Explosionsansicht |
| Software | Eigene Systeme mit bedienbarer Vorschau, Versionen, Beta, Rollback, Dienste, App-Baukasten (`sim/appkit.ts`, `ui/AppRunner.tsx`, `ui/pages/appstudio.tsx`): 25 Bausteine, bis 8 Seiten, Aktionen und Bedingungen ohne Code, Ziehen am Gerät, 12 Vorlagen, Gedächtnis, dazu Skriptsprache |
| Forschung | 51 Technologien, eigene Erfindungen mit Risiko und Patenten |
| Unternehmen | 12 Abteilungen, einzelne Mitarbeiter, Bewerbungen, Gespräche, KI-Manager |
| Produktion | Werke, Linien, Wartung, Prüfung, Auftragsfertiger, Lieferketten |
| Finanzen | Hauptbuch, Bilanz, Steuern, Kredite, Beteiligungen, Insolvenz und Rettung |
| Markt | 14 Märkte, 6 Käufergruppen, Währungen, Zölle, Konjunktur, Ereignisse, Trends |
| Konkurrenz | 6 Unternehmen mit nachvollziehbarem Entscheidungsprotokoll |
| Marketing | Kampagnen, Werbestudio mit Foto und Video, Bundles, Keynotes, Kalender |
| Store | Begehbar, bis zu 3 Etagen und 4 Größen, freies Einrichten, Kunden, Beratung, Kamerafahrt, 4 Grafikstufen |
| Online-Store | Konfigurator, Wunschliste, Vorbestellung, Bestellstatus, Rückgabe, Beratung, 5 Sprachen |
| Service | Anfragen, Reparaturen, Garantie, Kulanz, Ersatzteile |

## Zerlegen, Extras und Bedienung in der Luft

- **Zerlegen:** Jedes Bauteil lässt sich einzeln ansehen und hat ein eigenes Feld mit Einstellungen (`Viewer.tsx`: `open`, `part`; `products.tsx`: `PartPanel`).
- **Mitwachsendes Gehäuse:** `growCase` in `engineering.ts` vergrößert Breite, Höhe und Tiefe, bis Display und Teile passen. `coolDown` baut Kühlung ein, bis der Chip nicht mehr drosselt.
- **Wasserfall-Display:** `fallGlass` in `geo.ts`, einstellbar über `wrap` und `fall`.
- **Extras je Geräteart:** `gear.ts`.
- **Hologramm:** spiegelt ein anderes Gerät. Tracking-Kamera und Smart-Ring sind eigene Geräte und für die Bedienung nötig (`AirControl.tsx`). Die Hand folgt Maus, Finger oder Stift; echte Handerkennung über eine Webcam gibt es nicht.

## Chips und passende Einstellungen

- **Chips:** bis 100.000 CPU- und 100.000 GPU-Kerne, 1.000.000 TOPS, 30 GHz, 0,2 nm und 200 mm Kantenlänge (`FREE_MAX`, `chip.ts`). `settle` schiebt Blöcke beiseite, `needScale` lässt die Fläche mit den Kernen wachsen.
- **Passende Einstellungen:** `fits` und `useful` in `gear.ts` legen je Geräteart fest, was angezeigt wird.

## Neue Gerätearten, Verbund und Vorstellung

- **Falt-Handy, smarte Brille, Spielkonsole, Fernseher, Drohne, Roboter:** Werte in `catalog.ts`, Extras und Bauformen (`FORMS`) in `gear.ts`, Modelle in `newdevices.ts`. `userData.live` bewegt sie (Klappen, Fliegen, Winken).
- **Geräte verbinden** (`connect.tsx`): Apps von einem Gerät aufs andere ziehen, Probeanruf, Musik und Nachrichten. Was ein Gerät kann, hängt an seinen Bauteilen. Der Anruf ist nachgespielt, `link: false` trennt ein Gerät.
- **Vorstellen** (`show.tsx`): Film mit Szenen, Kamerafahrten und Musik aus `music.ts` (vollständig im Browser erzeugt), Aufnahme als Video, Werbebilder in vier Formaten.

## Geprüft

- 3D-Modelle überarbeitet (`src/three/classics.ts`): Uhrarmband, Kopfhörer, VR-Brille, Lautsprecher, Ladegerät, Laptopdetails, Rückseiten von Bildschirm, Server und Profi-Computer
- Feines Standbild (`src/three/still.ts`): Im Stillstand werden 40 bis 100 Teilbilder mit wanderndem Licht gemischt (weiche Schatten, glatte Kanten). In niedriger Qualität und während der Bewegung aus
- Store-Ausbau (`src/three/interior.ts`): Wandfelder mit Lichtfugen, Lichtdecke, Eingangsportal, Leuchtbilder der eigenen Geräte, neue Möbel. Lamellen sind außer auf Ultra eine vorgezeichnete Fläche
- Tempo (`src/three/merge.ts`): Teile mit gleichen Materialwerten werden zusammengefasst; geschlossene Geräte zeigt die Ansicht als vereinfachten Zwilling
- Abteilungen (`src/sim/areas.ts`): 10 Bereiche mit Modellen als Startpunkt. Neu: Mini- und Studio-Computer (`src/three/compact.ts`), vier Laptops, Sport-Uhr
- Gesundheit (`src/sim/health.ts`): 9 Sensoren, Messlichter, Messhäufigkeit und Qualität, nur für Uhr und Ring
- Chip-Studio: Startauswahl mit Bildern, eigene Chips als Leiste, Reiter Kerne, Block, Technik, 3D, automatisches Ergänzen und Verbinden
- Realistische Größen (`limits`, `tooBig` in `engineering.ts`): Geräte bleiben in echten Maßen, was nicht passt, wird mit Begründung abgelehnt. In den Einstellungen abschaltbar (`wild`). Ältere, größere Geräte bleiben erhalten.
- Fertige Größen für jede Geräteart und Ringgrößen nach Fingerumfang (`sizes.ts`).
- Gewicht in Gramm (`heft`), leichter bedeutet weniger stabil.
- Zurück und Vor je Gerät (`store.ts`) und im Chip-Studio, auch mit Strg+Z. Der Verlauf gilt bis zum Neuladen.
- Wischgesten im eigenen System (`src/ui/OsLive.tsx`): Seiten, App-Bibliothek, Mitteilungen, Kontrollzentrum, Suche, offene Apps, Zurück und Startbildschirm folgen dem Finger. Dazu Sperrbildschirm, Startanimation mit Ton, Ordner, gezeichnete Symbole und vier Bewegungen beim Öffnen
- Hologramm im Store direkt bedienbar (`linkAll` in `AirControl.tsx` verbindet alles Fehlende), Geräte mit Bildschirm im Store ausprobieren
- Tempo-Messung (`src/ui/Tempo.tsx`), einschaltbar in den Einstellungen
- Oberflächen (`src/sim/skins.ts`, `src/three/skin.ts`): Holz, Leder, Marmor, Schiefer, Beton, Kork, Gold und Kupfer, sieben fühlbare Muster, Farbverläufe, eigene Farben je Teil, Gravuren und Firmenlogo. Alles wird im Shader aus der Lage im Gerät berechnet
- Testlabor (`src/sim/lab.ts`, `src/three/lab3d.ts`): Fall-, Wasser-, Hitze-, Akku- und Biegetest in 3D, mit Prüfbericht und Vorschlägen, die das Problem direkt am Gerät beheben
- Chips: Schichten stapeln, bis 8 Chips verbinden (3D mit Brücken), Wärmebild, fließende Daten, Wettrennen und Wertevergleich (`src/ui/ChipCompare.tsx`)
- Neue Geräte (`src/three/homedevices.ts`): Kamera, E-Reader, Gamecontroller, Tastatur, Maus, Eingabestift, Smart-Home (Lampe, Thermostat, Türklingel, Steckdose), dazu Dreifach-Falter und rollbares Handy. Bauformen mit eigenen Maßen über `formSet`
- Drei Entwürfe zur Auswahl (`src/app/propose.ts`): von Claude oder mit dem Fachwissen des Studios, in einer Kopie gebaut, erst die Auswahl ändert das Studio
- Uhr und Gesundheit (`src/three/faces.ts`, `src/ui/HealthApp.tsx`): acht Zifferblätter mit eigenen Farben und Anzeigen, Gesundheits-App mit Tagesringen, Schlafphasen, Training und Sensorwerten (Beispielwerte)
- Verpackung (`src/sim/pack.ts`, `src/three/pack3d.ts`, `src/ui/pages/pack.tsx`): Deckelbox, Klappbox und Schuber mit Einlage in Geräteform, Aufdruck, Zubehör und Auspacken als Animation
- Store (`src/sim/storefit.ts`, `src/three/decor.ts`, `src/ui/pages/storeextras.tsx`): Schaufenster, Vorführtisch, eigene Möbel mit Form, Maßen und Material, Tageszeiten, Dekoration (Weihnachten, Sommer, Neon) und Fotomodus
- Zubehör (`src/sim/wear.ts`, `src/three/wear.ts`, `src/ui/pages/wear.tsx`): Hülle, Armband, Ladeständer und Tasche nach den Maßen des Geräts, mit Aussparungen für Kamera, Tasten und Anschluss
- Falt-Handys in sechs Bauformen, die faltbaren mit Außendisplay (`buildFold`, `buildFlip`)
- Menü mit fünf Bereichen, auf kleinen Bildschirmen als Leiste unten, größere Tasten bei Fingerbedienung
- Große Vorstellung (`src/three/stage3d.ts`, `src/ui/pages/premiere.tsx`): Bühne mit Leinwand, Moderator, Publikum, Scheinwerfern, Applaus und Konfetti; spielt die Szenen des Films
- Store: Kleinteile weit entfernter Geräte werden nicht gezeichnet (`markMinor` in `src/three/merge.ts`)
- Falt-Handys schließen flach, mit runder Scharnierkante (`spine` in `src/three/newdevices.ts`); beim Dreifach-Falter legt sich das Display außen um die Kante
- Vorstellung und Film: Es läuft nur noch eine 3D-Szene, die Bühne vereinfacht sich bei Rucklern stufenweise selbst
- Regie (`src/app/film.ts`): Film und Vorstellung entstehen aus Geräteart und echter Ausstattung, mit Vergleichsbalken gegen das Vorgängermodell oder ein Standardteil; „Neuer Vorschlag“ liefert andere Fassungen, gespeicherte Filme bleiben erhalten
- Software lässt sich vorstellen (`osStage`, `makeOsFilm`); Displays zeigen dabei Sperrbildschirm, Kontrollzentrum und Apps (`src/three/screenviews.ts`)
- Software: Schriftart, Leiste oben und unten, Widget-Größen und Farben, neue Widgets, Hintergrundwirkung, Name des Assistenten, eigene Stile zum Speichern
- Geräte: Kamera, einzelne Linsen, Frontkamera und eigene Extras lassen sich am Modell ziehen (`Grab` in `src/three/extras.ts`), Kamera auch genau in der Mitte; 26 KI-Funktionen mit Bedarf an Rechenleistung und 14 Arten eigener Extras (`src/sim/smart.ts`, `src/ui/pages/smarttabs.tsx`)
- 160 automatische Tests: Reproduzierbarkeit, Produktweg vom Entwurf bis zum Verkauf, Preiswirkung, Abgleich von Hauptbuch und Kontostand, Migration, Skriptsprache, Server, vier Jahre Dauerlauf.
- Browsertests in Chromium: alle Seiten am Desktop, zwölf Ansichten im Handyformat, vollständiger Spielablauf mit Konto, Export und Import.
- Der Browsertest lief mit Software-Rendering. **Bildraten auf echten Grafikkarten, Handys und Tablets sind nicht gemessen**, ebenso andere Browser.

## Bekannte Grenzen

- **Grafik:** Menschen, Materialien, Pflanzen und Sofa stammen aus gemeinfreien 3D- und Fotodaten, Geräte und übrige Möbel aus Programmcode. Das Ergebnis ist deutlich realistischer als zuvor, erreicht aber keine Filmqualität: Gesichter haben wenig Mimik, Haare und Kleidung bewegen sich nicht einzeln, es gibt 14 verschiedene Kunden und 2 Mitarbeiter, die sich wiederholen.
- **Kein Raytracing.** Der Store nimmt sein eigenes Licht mit einer Sonde in der Raummitte auf; das ergibt stimmige Aufhellung und Spiegelungen, aber keine exakten. Dazu kommen Bodenspiegel und Umgebungsverdeckung in den Stufen Hoch und Ultra.
- **Ladezeit:** Beim ersten Öffnen des Stores werden rund 9 MB geladen, dazu 1,0 bis 1,7 MB je neuer Figur. Bis dahin sind einfachere Materialien zu sehen.
- **KI:** Assistent und Manager arbeiten mit festen, nachvollziehbaren Regeln auf den Spieldaten. Es ist kein Sprachmodell angebunden.
- **Freies Gestalten** heißt: Regler für Form, Maße, Material und Bauteile. Freies Modellieren einzelner Flächen gibt es nicht.
- **Sprachen:** Der Online-Store ist in fünf Sprachen verfügbar, die Verwaltung nur auf Deutsch. Einzelne Texte im Online-Store sind noch deutsch.
- **Kundenbewertungen und Einzelkunden:** Käufe weltweit werden nach Käufergruppen berechnet. Einzeln simuliert sind nur die Besucher des Flagship-Stores.
- **Mehrspieler** gibt es nicht.

## Sinnvolle nächste Schritte

1. Messung auf echten Geräten, danach gezielte Optimierung.
2. Mehr Figuren, Sitzen und Gespräche als Bewegungen, kleinere Modellfassungen für schwache Geräte.
3. Optional ein Sprachmodell für den Assistenten anbinden.
4. Balancing nach echtem Spielfeedback, besonders in späten Jahren.
