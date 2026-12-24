import { FIELDS } from './catalog.ts';
import { HEALTH_TUNE, SENSE_KEYS } from './health.ts';
import type { Cat, Dim, Kind, ProductSpec } from './types.ts';

/** Besondere Ausstattung. Jede Geräteart hat ihre eigene Liste. up: Verbesserung je Bereich in Prozent, w: Mehrverbrauch in Watt, seen: am 3D-Modell sichtbar. */
export interface Gear { name: string; text: string; up: Partial<Record<Dim, number>>; w?: number; seen?: boolean; /** Gibt es schon als Bauteil-Einstellung. Nur noch sichtbar, wenn es eingebaut ist. */ twin?: boolean }
const magnets: Gear = { name: 'Magnetring', text: 'Hält Ladegeräte und Zubehör auf der Rückseite.', up: { connect: 5, battery: 2 }, seen: true }, leds: Gear = { name: 'Lichtstreifen', text: 'Leuchtet in deiner Markenfarbe.', up: { design: 4 }, w: 0.05, seen: true }, pen: Gear = { name: 'Eingabestift', text: 'Haftet seitlich am Gehäuse.', up: { software: 4, design: 2 }, seen: true }, finger: Gear = { name: 'Fingerabdruck-Sensor', text: 'Entsperrt das Gerät in einem Augenblick.', up: { software: 3 }, twin: true }, sat: Gear = { name: 'Satellitenfunk', text: 'Nachrichten auch ohne Mobilfunknetz.', up: { connect: 10 }, twin: true };
const lightbar: Gear = { name: 'Lichtleiste oben', text: 'Beleuchtet den Schreibtisch, ohne zu blenden.', up: { design: 3 }, w: 5, seen: true }, hood: Gear = { name: 'Blendschutz', text: 'Schirmt Seitenlicht ab, für genaue Farben.', up: { display: 5 }, seen: true };
export const GEAR: Record<Cat, Record<string, Gear>> = {
  phone: { magnets, triggers: { name: 'Schultertasten', text: 'Zwei zusätzliche Tasten für Spiele.', up: { perf: 3 }, seen: true }, leds, pen, finger, sat },
  tablet: { pen, magnets, leds, finger },
  laptop: { finger, sat: { ...sat, name: 'Mobilfunk', text: 'Internet unterwegs, ganz ohne WLAN.' }, haptic: { name: 'Haptisches Trackpad', text: 'Fühlt sich wie ein Klick an, ohne sich zu bewegen.', up: { software: 3, build: 3 } } },
  desktop: { lightbar, hood, finger },
  mini: { leds, vesa: { name: 'Halterung für den Bildschirm', text: 'Klemmt den Computer unsichtbar hinter das Display.', up: { design: 3 } }, wake: { name: 'Immer bereit', text: 'Startet sofort und lädt Neues im Schlaf.', up: { software: 5 }, w: 0.4 } },
  studio: { leds, front: { name: 'Kartenleser vorn', text: 'Speicherkarten und Kabel direkt an der Vorderseite.', up: { connect: 6 }, seen: true }, quiet: { name: 'Flüsterlüfter', text: 'Zwei langsame Lüfter, kaum zu hören.', up: { build: 5, design: 2 } } },
  monitor: { lightbar, hood, calib: { name: 'Farbsensor', text: 'Misst das Display und hält die Farben genau.', up: { display: 7 } } },
  watch: { crown: { name: 'Zweite Krone', text: 'Noch ein Drehrad auf der anderen Seite.', up: { software: 4 }, seen: true }, ecg: { name: 'EKG-Messung', text: 'Zeichnet den Herzrhythmus auf.', up: { connect: 6 }, twin: true }, dive: { name: 'Tauchmodus', text: 'Zeigt Tiefe und Tauchzeit.', up: { build: 6 } } },
  headset: { eyes: { name: 'Blicksteuerung', text: 'Du wählst mit den Augen aus.', up: { software: 7 }, w: 0.4 }, hands: { name: 'Handsteuerung', text: 'Bedienen ganz ohne Controller.', up: { software: 7 }, w: 0.5 }, leds },
  headphones: { heart: { name: 'Pulsmessung im Ohr', text: 'Misst den Puls beim Hören.', up: { connect: 6 }, twin: true }, spatial: { name: 'Raumklang mit Kopfbewegung', text: 'Der Klang bleibt im Raum stehen.', up: { audio: 7 }, w: 0.02 } },
  speaker: { handle: { name: 'Tragegriff', text: 'Zum Mitnehmen in jedes Zimmer.', up: { design: 3 }, seen: true }, room: { name: 'Raumvermessung', text: 'Passt den Klang an dein Zimmer an.', up: { audio: 8 } } },
  accessory: { leds, flash: { name: 'Schnellladen', text: 'Lädt andere Geräte doppelt so schnell.', up: { battery: 8 } } },
  server: { leds, dual: { name: 'Doppelte Stromwege', text: 'Fällt ein Netzteil aus, läuft er weiter.', up: { build: 8 } }, lock: { name: 'Schloss', text: 'Schützt die Einschübe vor Zugriff.', up: { software: 4 } } },
  tower: { leds, quiet: { name: 'Schalldämmung', text: 'Bleibt auch unter Last leise.', up: { build: 5, design: 2 } } },
  holo: { haptic: { name: 'Ultraschall-Tastgefühl', text: 'Du spürst Knöpfe in der Luft.', up: { software: 8 }, w: 6, seen: true }, wide: { name: 'Zusätzliche Projektoren', text: 'Vier weitere Linsen für ein kräftigeres Bild.', up: { display: 8 }, w: 8, seen: true } },
  tracker: { ir: { name: 'Infrarot-Licht', text: 'Erkennt Hände auch im Dunkeln.', up: { camera: 7 }, w: 1.5, seen: true }, two: { name: 'Zwei Personen', text: 'Verfolgt vier Hände gleichzeitig.', up: { software: 6, perf: 3 } } },
  ring: { pad: { name: 'Touchfläche', text: 'Mit dem Daumen wischen und tippen.', up: { software: 6 }, seen: true }, vibra: { name: 'Vibration', text: 'Bestätigt jeden Griff in der Luft.', up: { connect: 5 }, w: 0.0004 }, nfc: { name: 'Bezahlen und Türen öffnen', text: 'Hält den Schlüssel am Finger bereit.', up: { connect: 6 } } },
  fold: { magnets, pen, leds, sat, cover: { name: 'Zweites Display außen', text: 'Auch zugeklappt siehst du Uhr, Nachrichten und Apps.', up: { display: 6, software: 3 }, w: 0.05, seen: true } },
  glasses: { hud: { name: 'Bild im Glas', text: 'Zeigt Wege, Nachrichten und Übersetzungen direkt vor deinem Auge.', up: { software: 9 }, w: 0.06, seen: true }, tint: { name: 'Selbsttönende Gläser', text: 'Werden in der Sonne von allein dunkel.', up: { design: 4 }, seen: true }, trans: { name: 'Live-Übersetzer', text: 'Flüstert dir fremde Sprachen übersetzt ins Ohr.', up: { ai: 8 }, w: 0.03 } },
  console: { triggers: { name: 'Zusatztasten hinten', text: 'Zwei Paddel unter den Fingern, frei belegbar.', up: { perf: 3 }, seen: true }, leds, stand: { name: 'Ausklappständer', text: 'Stellt die Konsole auf den Tisch.', up: { design: 3 }, seen: true }, dock: { name: 'Bild auf den Fernseher', text: 'Spielt auf dem großen Bildschirm weiter.', up: { software: 6 } } },
  tv: { ambi: { name: 'Umgebungslicht', text: 'Färbt die Wand passend zum Bild.', up: { display: 5 }, w: 8, seen: true }, bar: { name: 'Klangleiste', text: 'Kräftiger Ton unter dem Bild.', up: { audio: 12 }, w: 6, seen: true }, frame: { name: 'Bilderrahmen-Modus', text: 'Zeigt Kunst, wenn niemand schaut.', up: { design: 6 }, w: 2 } },
  drone: { guard: { name: 'Propellerschutz', text: 'Schützt Finger und Wände.', up: { build: 7 }, seen: true }, light: { name: 'Suchscheinwerfer', text: 'Leuchtet den Weg im Dunkeln aus.', up: { camera: 3 }, w: 6, seen: true }, follow: { name: 'Folgt dir von allein', text: 'Bleibt an dir dran, ohne Steuerung.', up: { ai: 9 }, w: 1 } },
  robot: { arms: { name: 'Greifarme', text: 'Zwei Arme mit Händen, die Dinge holen und tragen.', up: { software: 8, design: 3 }, w: 12, seen: true }, tray: { name: 'Tablett', text: 'Bringt Getränke, ohne zu kleckern.', up: { design: 3 }, seen: true }, clean: { name: 'Räumt auf', text: 'Erkennt Gegenstände und bringt sie an ihren Platz.', up: { ai: 8 }, w: 6 } },
};
/** Bauformen je Geräteart. Die erste ist die Vorgabe. */
export const FORMS: Partial<Record<Cat, [string, string][]>> = {
  glasses: [['square', 'Eckig'], ['round', 'Rund'], ['pilot', 'Pilot'], ['sport', 'Sport']], console: [['hand', 'Aus einem Stück'], ['split', 'Seiten zum Abnehmen']], drone: [['quad', '4 Propeller'], ['hexa', '6 Propeller'], ['octo', '8 Propeller']], robot: [['wheels', 'Rollen'], ['legs', 'Beine'], ['tracks', 'Ketten']],
};
export const formOf = (sp: ProductSpec): string => { const l = FORMS[sp.cat] ?? []; return l.some(f => f[0] === sp.form) ? sp.form! : l[0]?.[0] ?? ''; };
/** Geräte mit quer liegendem Display */
export const isLand = (c: Cat): boolean => ['laptop', 'desktop', 'monitor', 'console', 'tv'].includes(c);
/** Geräte, deren Display über die Kanten laufen kann */
export const canWrap = (c: Cat): boolean => ['phone', 'tablet', 'desktop', 'monitor', 'tv'].includes(c);
export const gearOf = (sp: ProductSpec): [string, Gear][] => (sp.gear ?? []).filter((g, i, l) => GEAR[sp.cat][g] && l.indexOf(g) === i).map(g => [g, GEAR[sp.cat][g]!]);
/** Geräte mit eigenem Bild, das sich in ein Hologramm spiegeln lässt. Geräte ohne Display zeigen dort ihre Steuerung. */
export const canMirror = (c: Cat) => !['holo', 'tracker', 'ring', 'drone', 'robot'].includes(c);

/** Einstellungen, die nur bei bestimmten Geräten Sinn ergeben. Alles andere gilt überall. */
const ONLY: Record<string, Cat[]> = {
  'sensors.finger': ['phone', 'tablet', 'laptop', 'desktop', 'fold'], 'sensors.face': ['phone', 'tablet', 'laptop', 'desktop', 'monitor', 'fold', 'tv', 'robot'], 'sensors.lidar': ['phone', 'tablet', 'headset', 'fold', 'drone', 'robot'], ...Object.fromEntries([...SENSE_KEYS, ...HEALTH_TUNE].map(k => [`sensors.${k}`, ['watch', 'ring'] as Cat[]])), 'sensors.eye': ['headset', 'glasses'],
  'controls.buttons': ['phone', 'tablet', 'watch', 'headset', 'headphones', 'speaker', 'accessory', 'monitor', 'ring', 'fold', 'glasses', 'console', 'robot'], 'controls.haptic': ['phone', 'tablet', 'laptop', 'watch', 'headset', 'ring', 'fold', 'console'], 'controls.crown': ['watch', 'headset', 'headphones'], 'controls.action': ['phone', 'tablet', 'watch', 'headset', 'headphones', 'fold', 'glasses', 'console'],
  'ports.jack': ['phone', 'tablet', 'laptop', 'desktop', 'mini', 'studio', 'monitor', 'tower', 'headphones', 'speaker', 'console', 'tv'], 'ports.mag': ['phone', 'tablet', 'laptop', 'headset', 'headphones', 'accessory', 'fold', 'console'],
  'radio.cell': ['phone', 'tablet', 'laptop', 'watch', 'headset', 'fold', 'glasses', 'drone', 'robot'], 'radio.sat': ['phone', 'tablet', 'watch', 'fold', 'drone'], 'radio.uwb': ['phone', 'tablet', 'watch', 'headset', 'headphones', 'speaker', 'accessory', 'tracker', 'ring', 'fold', 'glasses', 'console', 'drone', 'robot'],
  'camera.lenses': ['phone', 'tablet', 'headset', 'tracker', 'fold', 'glasses', 'drone', 'robot'], 'camera.zoom': ['phone', 'tablet', 'fold', 'drone'], 'camera.macro': ['phone', 'tablet', 'fold'], 'camera.night': ['phone', 'tablet', 'headset', 'tracker', 'fold', 'drone', 'robot'],
  'battery.wireless': ['phone', 'tablet', 'watch', 'headset', 'headphones', 'speaker', 'accessory', 'ring', 'holo', 'fold', 'glasses', 'robot'],
};
export const fits = (c: Cat, k: Kind, key: string): boolean => ONLY[`${k}.${key}`]?.includes(c) ?? true;
/** Bauteile ohne eine einzige passende Einstellung braucht das Gerät nicht. */
export const useful = (c: Cat, k: Kind): boolean => FIELDS[k].some(f => fits(c, k, f.key));
