import type { Cat, Dim, ProductSpec } from './types.ts';

/** Besondere Ausstattung. Jede Geräteart hat ihre eigene Liste. up: Verbesserung je Bereich in Prozent, w: Mehrverbrauch in Watt, seen: am 3D-Modell sichtbar. */
export interface Gear { name: string; text: string; up: Partial<Record<Dim, number>>; w?: number; seen?: boolean }
const magnets: Gear = { name: 'Magnetring', text: 'Hält Ladegeräte und Zubehör auf der Rückseite.', up: { connect: 5, battery: 2 }, seen: true }, leds: Gear = { name: 'Lichtstreifen', text: 'Leuchtet in deiner Markenfarbe.', up: { design: 4 }, w: 0.05, seen: true }, pen: Gear = { name: 'Eingabestift', text: 'Haftet seitlich am Gehäuse.', up: { software: 4, design: 2 }, seen: true }, finger: Gear = { name: 'Fingerabdruck-Sensor', text: 'Entsperrt das Gerät in einem Augenblick.', up: { software: 3 } }, sat: Gear = { name: 'Satellitenfunk', text: 'Nachrichten auch ohne Mobilfunknetz.', up: { connect: 10 } };
const lightbar: Gear = { name: 'Lichtleiste oben', text: 'Beleuchtet den Schreibtisch, ohne zu blenden.', up: { design: 3 }, w: 5, seen: true }, hood: Gear = { name: 'Blendschutz', text: 'Schirmt Seitenlicht ab, für genaue Farben.', up: { display: 5 }, seen: true };
export const GEAR: Record<Cat, Record<string, Gear>> = {
  phone: { magnets, triggers: { name: 'Schultertasten', text: 'Zwei zusätzliche Tasten für Spiele.', up: { perf: 3 }, seen: true }, leds, pen, finger, sat },
  tablet: { pen, magnets, leds, finger },
  laptop: { finger, sat: { ...sat, name: 'Mobilfunk', text: 'Internet unterwegs, ganz ohne WLAN.' }, haptic: { name: 'Haptisches Trackpad', text: 'Fühlt sich wie ein Klick an, ohne sich zu bewegen.', up: { software: 3, build: 3 } } },
  desktop: { lightbar, hood, finger },
  monitor: { lightbar, hood, calib: { name: 'Farbsensor', text: 'Misst das Display und hält die Farben genau.', up: { display: 7 } } },
  watch: { crown: { name: 'Zweite Krone', text: 'Noch ein Drehrad auf der anderen Seite.', up: { software: 4 }, seen: true }, ecg: { name: 'EKG-Messung', text: 'Zeichnet den Herzrhythmus auf.', up: { connect: 6 } }, dive: { name: 'Tauchmodus', text: 'Zeigt Tiefe und Tauchzeit.', up: { build: 6 } } },
  headset: { eyes: { name: 'Blicksteuerung', text: 'Du wählst mit den Augen aus.', up: { software: 7 }, w: 0.4 }, hands: { name: 'Handsteuerung', text: 'Bedienen ganz ohne Controller.', up: { software: 7 }, w: 0.5 }, leds },
  headphones: { heart: { name: 'Pulsmessung im Ohr', text: 'Misst den Puls beim Hören.', up: { connect: 6 } }, spatial: { name: 'Raumklang mit Kopfbewegung', text: 'Der Klang bleibt im Raum stehen.', up: { audio: 7 }, w: 0.02 } },
  speaker: { handle: { name: 'Tragegriff', text: 'Zum Mitnehmen in jedes Zimmer.', up: { design: 3 }, seen: true }, room: { name: 'Raumvermessung', text: 'Passt den Klang an dein Zimmer an.', up: { audio: 8 } } },
  accessory: { leds, flash: { name: 'Schnellladen', text: 'Lädt andere Geräte doppelt so schnell.', up: { battery: 8 } } },
  server: { leds, dual: { name: 'Doppelte Stromwege', text: 'Fällt ein Netzteil aus, läuft er weiter.', up: { build: 8 } }, lock: { name: 'Schloss', text: 'Schützt die Einschübe vor Zugriff.', up: { software: 4 } } },
  tower: { leds, quiet: { name: 'Schalldämmung', text: 'Bleibt auch unter Last leise.', up: { build: 5, design: 2 } } },
  holo: { haptic: { name: 'Ultraschall-Tastgefühl', text: 'Du spürst Knöpfe in der Luft.', up: { software: 8 }, w: 6, seen: true }, wide: { name: 'Zusätzliche Projektoren', text: 'Vier weitere Linsen für ein kräftigeres Bild.', up: { display: 8 }, w: 8, seen: true } },
  tracker: { ir: { name: 'Infrarot-Licht', text: 'Erkennt Hände auch im Dunkeln.', up: { camera: 7 }, w: 1.5, seen: true }, two: { name: 'Zwei Personen', text: 'Verfolgt vier Hände gleichzeitig.', up: { software: 6, perf: 3 } } },
  ring: { pad: { name: 'Touchfläche', text: 'Mit dem Daumen wischen und tippen.', up: { software: 6 }, seen: true }, vibra: { name: 'Vibration', text: 'Bestätigt jeden Griff in der Luft.', up: { connect: 5 }, w: 0.0004 }, nfc: { name: 'Bezahlen und Türen öffnen', text: 'Hält den Schlüssel am Finger bereit.', up: { connect: 6 } } },
};
export const gearOf = (sp: ProductSpec): [string, Gear][] => (sp.gear ?? []).filter((g, i, l) => GEAR[sp.cat][g] && l.indexOf(g) === i).map(g => [g, GEAR[sp.cat][g]!]);
/** Geräte mit eigenem Bild, das sich in ein Hologramm spiegeln lässt. Geräte ohne Display zeigen dort ihre Steuerung. */
export const canMirror = (c: Cat) => !['holo', 'tracker', 'ring'].includes(c);
