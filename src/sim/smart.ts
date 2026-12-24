import type { AiSpec, Cat, Dim, Kind, OwnExtra, ProductSpec } from './types.ts';

/* KI-Funktionen je Gerät, selbst gebaute Extras und die Lage einzelner Linsen. */
export interface AiFn { name: string; text: string; g: string; /** so viele TOPS braucht der KI-Chip für volles Tempo */ npu: number; up: Partial<Record<Dim, number>>; w: number; needs?: Kind[]; not?: Cat[]; only?: Cat[] }
const HAND: Cat[] = ['phone', 'tablet', 'fold'], SEE: Cat[] = ['phone', 'tablet', 'fold', 'laptop', 'desktop', 'mini', 'studio', 'monitor', 'tower', 'headset', 'glasses', 'tv', 'console', 'reader'];
export const AIF: Record<string, AiFn> = {
  assist: { name: 'Assistent', text: 'Hört zu, antwortet und erledigt kleine Aufgaben.', g: 'Sprache', npu: 8, up: { ai: 8, software: 3 }, w: 0.02, needs: ['mic'] },
  translate: { name: 'Live-Übersetzer', text: 'Übersetzt Gespräche, während sie laufen.', g: 'Sprache', npu: 12, up: { ai: 6 }, w: 0.02, needs: ['mic'] },
  notes: { name: 'Mitschrift', text: 'Schreibt Besprechungen mit und fasst sie zusammen.', g: 'Sprache', npu: 10, up: { ai: 4, software: 3 }, w: 0.01, needs: ['mic'] },
  calls: { name: 'Klare Anrufe', text: 'Filtert Wind, Verkehr und fremde Stimmen heraus.', g: 'Sprache', npu: 4, up: { audio: 5 }, w: 0.005, needs: ['mic'] },
  write: { name: 'Schreibhilfe', text: 'Formuliert um, kürzt und verbessert Texte.', g: 'Sprache', npu: 10, up: { software: 5, ai: 3 }, w: 0.01, only: SEE },
  scene: { name: 'Szenen erkennen', text: 'Stellt die Kamera auf Essen, Tiere, Himmel oder Schrift ein.', g: 'Kamera', npu: 6, up: { camera: 6 }, w: 0.01, needs: ['camera'] },
  portrait: { name: 'Porträtlicht', text: 'Trennt Person und Hintergrund und setzt das Licht neu.', g: 'Kamera', npu: 10, up: { camera: 5, ai: 2 }, w: 0.01, needs: ['camera'] },
  erase: { name: 'Zauberradierer', text: 'Entfernt störende Dinge aus dem Bild.', g: 'Kamera', npu: 16, up: { camera: 4, ai: 4 }, w: 0.01, needs: ['camera'], only: [...HAND, 'cam', 'laptop'] },
  superzoom: { name: 'KI-Zoom', text: 'Rechnet weit entfernte Motive wieder scharf.', g: 'Kamera', npu: 20, up: { camera: 8 }, w: 0.02, needs: ['camera'], only: [...HAND, 'cam', 'drone'] },
  night: { name: 'Nachtsicht', text: 'Setzt viele kurze Aufnahmen zu einem hellen Bild zusammen.', g: 'Kamera', npu: 12, up: { camera: 6 }, w: 0.01, needs: ['camera'] },
  look: { name: 'Frag die Kamera', text: 'Zeig auf etwas und frag, was es ist.', g: 'Kamera', npu: 18, up: { ai: 7 }, w: 0.02, needs: ['camera'] },
  paint: { name: 'Bilder erfinden', text: 'Macht aus deinen Worten ein Bild.', g: 'Kreativ', npu: 24, up: { ai: 6, software: 3 }, w: 0.02, only: SEE },
  sketch: { name: 'Skizze wird Bild', text: 'Verwandelt grobe Striche in eine fertige Zeichnung.', g: 'Kreativ', npu: 20, up: { ai: 4, design: 3 }, w: 0.01, only: [...HAND, 'laptop', 'desktop', 'monitor'] },
  music: { name: 'Klang nach Stimmung', text: 'Passt Musik und Klang an dich und den Raum an.', g: 'Kreativ', npu: 6, up: { audio: 6 }, w: 0.01, needs: ['speaker'] },
  battery: { name: 'Schlauer Akku', text: 'Lernt deinen Tag und spart Strom, wo du ihn nicht brauchst.', g: 'Alltag', npu: 4, up: { battery: 8 }, w: 0, needs: ['battery'] },
  boost: { name: 'Leistung nach Bedarf', text: 'Gibt Spielen und Programmen genau das Tempo, das sie brauchen.', g: 'Alltag', npu: 6, up: { perf: 5 }, w: 0.02, needs: ['chip'] },
  routine: { name: 'Routinen', text: 'Merkt sich Gewohnheiten und schlägt den nächsten Schritt vor.', g: 'Alltag', npu: 6, up: { ai: 3, software: 4 }, w: 0.005 },
  sort: { name: 'Mitteilungen sortieren', text: 'Zeigt Wichtiges sofort und den Rest gesammelt.', g: 'Alltag', npu: 5, up: { software: 5 }, w: 0.005, only: [...SEE, 'watch'] },
  find: { name: 'Alles finden', text: 'Sucht in Fotos, Texten und Einstellungen nach dem, was du meinst.', g: 'Alltag', npu: 14, up: { software: 5, ai: 3 }, w: 0.01, only: SEE },
  gesture: { name: 'Gesten verstehen', text: 'Erkennt Handbewegungen, ohne dass du etwas berührst.', g: 'Alltag', npu: 10, up: { software: 4, ai: 3 }, w: 0.02, needs: ['sensors'] },
  guard: { name: 'Betrugsschutz', text: 'Warnt bei falschen Anrufen, Nachrichten und Seiten.', g: 'Sicherheit', npu: 8, up: { software: 4, build: 2 }, w: 0.005, needs: ['radio'], only: [...SEE, 'watch'] },
  peek: { name: 'Blickschutz', text: 'Blendet Privates aus, wenn jemand mitliest.', g: 'Sicherheit', npu: 8, up: { display: 3, software: 3 }, w: 0.01, needs: ['camera', 'display'] },
  fall: { name: 'Sturz erkennen', text: 'Fragt nach einem Sturz nach dir und ruft auf Wunsch Hilfe.', g: 'Sicherheit', npu: 2, up: { connect: 4, software: 2 }, w: 0.002, needs: ['sensors'], only: ['watch', 'phone', 'ring', 'glasses', 'robot', 'fold'] },
  coach: { name: 'Persönlicher Coach', text: 'Plant Training und Erholung nach deinen Werten.', g: 'Gesundheit', npu: 4, up: { ai: 5, connect: 3 }, w: 0.002, needs: ['sensors'], only: ['watch', 'ring', 'headphones', 'phone', 'glasses'] },
  sleep: { name: 'Schlafanalyse', text: 'Erkennt Schlafphasen und weckt dich im passenden Moment.', g: 'Gesundheit', npu: 3, up: { ai: 4, connect: 3 }, w: 0.001, needs: ['sensors'], only: ['watch', 'ring'] },
  move: { name: 'Eigenständig unterwegs', text: 'Plant Wege und weicht Hindernissen von allein aus.', g: 'Bewegung', npu: 24, up: { ai: 9 }, w: 1, needs: ['chip'], only: ['drone', 'robot'] },
};
export const AI_WHERE: Record<NonNullable<AiSpec['where']>, { name: string; text: string }> = { device: { name: 'Im Gerät', text: 'Nichts verlässt das Gerät. Braucht einen starken KI-Chip und mehr Akku.' }, mix: { name: 'Beides', text: 'Kleines rechnet das Gerät, Großes die Cloud.' }, cloud: { name: 'In der Cloud', text: 'Läuft auch mit schwachem Chip, aber nur mit Internet.' } };
export const AI_TONES: Record<string, { name: string; how: string }> = { warm: { name: 'Herzlich', how: 'herzlich und aufmerksam' }, short: { name: 'Knapp', how: 'sehr knapp und sachlich, höchstens ein Satz' }, fun: { name: 'Witzig', how: 'mit trockenem Humor' }, wise: { name: 'Ausführlich', how: 'geduldig erklärend wie eine gute Lehrkraft' } };
/** Welche KI-Funktionen zu diesem Gerät passen. Fehlt nur ein Bauteil, steht es in miss. */
export function aiList(sp: ProductSpec): { id: string; f: AiFn; miss: Kind[] }[] { return Object.entries(AIF).filter(([, f]) => (!f.only || f.only.includes(sp.cat)) && !f.not?.includes(sp.cat)).map(([id, f]) => ({ id, f, miss: (f.needs ?? []).filter(k => !sp.parts[k]) })); }
export const aiOn = (sp: ProductSpec): [string, AiFn][] => { const on = sp.ai?.on ?? []; return on.length ? aiList(sp).filter(x => on.includes(x.id) && !x.miss.length).map(x => [x.id, x.f]) : []; };
/** Wirkung: k ist das Tempo von 0,25 bis 1, je nachdem wie viel der KI-Chip schafft */
export function aiEffect(sp: ProductSpec, npu: number): { need: number; k: number; watt: number; up: Partial<Record<Dim, number>> } {
  const l = aiOn(sp), where = sp.ai?.where ?? 'device', share = where === 'cloud' ? 0 : where === 'mix' ? 0.5 : 1, top = Math.max(0, ...l.map(x => x[1].npu)), rest = l.reduce((a, x) => a + x[1].npu, 0) - top; /* Selten läuft alles zugleich, darum zählt der größte Posten voll und der Rest zu einem Zehntel */ const need = Math.round((top + rest * 0.1) * share * 10) / 10, k = need ? Math.max(0.25, Math.min(1, npu / need)) : 1, up: Partial<Record<Dim, number>> = {}; for (const [, f] of l) for (const [d, v] of Object.entries(f.up) as [Dim, number][]) up[d] = (up[d] ?? 0) + v * k * (where === 'cloud' ? 0.8 : 1); if (l.length && where === 'device') up.software = (up.software ?? 0) + 2;
  return { need, k, watt: l.reduce((a, x) => a + x[1].w, 0) * (0.25 + share * 0.75), up };
}
export const AI_SETS: { name: string; text: string; ids: string[] }[] = [{ name: 'Das Wichtigste', text: 'Assistent, Akku, Sicherheit', ids: ['assist', 'battery', 'guard', 'sort', 'calls', 'scene', 'routine', 'fall', 'music'] }, { name: 'Foto und Kreativ', text: 'Alles rund ums Bild', ids: ['scene', 'portrait', 'erase', 'superzoom', 'night', 'look', 'paint', 'sketch', 'music'] }, { name: 'Unterwegs', text: 'Sprachen, Wege, Hilfe', ids: ['translate', 'calls', 'look', 'battery', 'fall', 'guard', 'move', 'coach'] }, { name: 'Alles', text: 'Jede passende Funktion', ids: Object.keys(AIF) }];

/* ---------- Eigene Extras ---------- */
export const OWN_KINDS: Record<string, { name: string; text: string; s: number; up: Dim; w?: number; word?: string }> = {
  key: { name: 'Taste', text: 'Eine zusätzliche Taste, frei belegbar.', s: 0.13, up: 'software' }, wheel: { name: 'Drehrad', text: 'Zum Blättern, Zoomen oder für die Lautstärke.', s: 0.18, up: 'software' },
  light: { name: 'Lampe', text: 'Ein heller Punkt, zum Beispiel für Nachrichten.', s: 0.07, up: 'design', w: 0.01 }, ring: { name: 'Leuchtring', text: 'Leuchtet rundherum in deiner Farbe.', s: 0.32, up: 'design', w: 0.03 },
  bar: { name: 'Leuchtstreifen', text: 'Eine leuchtende Linie, drehbar.', s: 0.4, up: 'design', w: 0.03 }, screen: { name: 'Mini-Display', text: 'Zeigt einen eigenen kurzen Text.', s: 0.4, up: 'display', w: 0.02, word: '12:30' },
  lens: { name: 'Zusatzkamera', text: 'Noch ein Objektiv, genau wo du es willst.', s: 0.14, up: 'camera' }, sound: { name: 'Lautsprechergitter', text: 'Eine Fläche mit feinen Löchern.', s: 0.3, up: 'audio' },
  vent: { name: 'Lüftungsschlitze', text: 'Lassen warme Luft heraus.', s: 0.3, up: 'perf' }, solar: { name: 'Solarzelle', text: 'Lädt bei Tageslicht nach.', s: 0.5, up: 'battery' },
  magnet: { name: 'Magnetpunkt', text: 'Hält Zubehör genau an dieser Stelle.', s: 0.14, up: 'connect' }, loop: { name: 'Öse', text: 'Für Band, Karabiner oder Anhänger.', s: 0.12, up: 'build' },
  grip: { name: 'Griffnoppen', text: 'Weiche Punkte, damit nichts rutscht.', s: 0.32, up: 'build' }, gem: { name: 'Schmuckstein', text: 'Ein geschliffener Stein in deiner Farbe.', s: 0.12, up: 'design' },
};
export const OWN_MAX = 16;
const num = (v: unknown, a: number, b: number, d: number) => { const n = Number(v); return v === undefined || v === null || v === '' || !Number.isFinite(n) ? d : Math.max(a, Math.min(b, n)); }, str = (v: unknown, n: number) => String(v ?? '').slice(0, n), hex = (v: unknown, d: string) => /^#[0-9a-f]{6}$/i.test(String(v)) ? String(v) : d;
export function cleanOwn(raw: unknown): OwnExtra[] | undefined { if (!Array.isArray(raw)) return undefined; const ids = new Set<string>(), l = raw.filter(r => r && typeof r === 'object' && Object.hasOwn(OWN_KINDS, (r as OwnExtra).k)).slice(0, OWN_MAX).map((r: OwnExtra, i): OwnExtra => { const K = OWN_KINDS[r.k]!; let id = str(r.id, 20).replace(/[^\w-]/g, '') || `e${i}`; while (ids.has(id)) id += 'x'; ids.add(id); return { id, k: r.k, n: str(r.n, 32) || K.name, ...(r.t ? { t: str(r.t, 140) } : {}), ...(K.word ? { v: str(r.v, 14) } : {}), x: num(r.x, -0.5, 0.5, 0), y: num(r.y, -0.5, 0.5, 0), b: r.b ? 1 : 0, s: num(r.s, 0.02, 0.95, K.s), r: num(r.r, -180, 180, 0), c: hex(r.c, '#c8371e'), ...(r.up && r.up !== K.up && /^(perf|ai|display|camera|battery|audio|design|software|build|connect)$/.test(r.up) ? { up: r.up } : {}) }; }); return l.length ? l : undefined; }
/** Eigene Extras bringen je 2 % in ihrem Bereich, höchstens 10 % zusammen */
export function ownEffect(sp: ProductSpec): { up: Partial<Record<Dim, number>>; watt: number } { const up: Partial<Record<Dim, number>> = {}; let watt = 0; for (const o of sp.own ?? []) { const K = OWN_KINDS[o.k]; if (!K) continue; const d = o.up ?? K.up; up[d] = Math.min(10, (up[d] ?? 0) + 2); watt += K.w ?? 0; } return { up, watt }; }

/* ---------- Kamera ---------- */
/** Lage einer frei gesetzten Linse, von hinten gesehen, 0 bis 1. Nummer n ist das Blitzlicht. */
export function lensAt(sp: ProductSpec, i: number): [number, number] { const c = sp.cam, a = c.at?.[i]; if (a) return a; const q = c.x > 0.5 ? -1 : 1, v = c.y > 0.5 ? -1 : 1; return [Math.max(0.06, Math.min(0.94, c.x + q * (i % 2) * 0.27)), Math.max(0.04, Math.min(0.96, c.y + v * Math.floor(i / 2) * 0.13))]; }
export const allLenses = (sp: ProductSpec, n: number): [number, number][] => Array.from({ length: n + 1 }, (_, i) => lensAt(sp, i));
/** Höhe des Logos, an der keine freie Linse sitzt */
export const emblemAt = (sp: ProductSpec, n: number): number => { const l = allLenses(sp, n), free = (y: number) => Math.min(...l.map(a => Math.hypot((a[0] - 0.5) * sp.w, (0.5 - a[1] - y) * sp.h))); return [-0.02, -0.3, 0.2, -0.15, 0.32, -0.42].find((y, i, a) => free(y) > sp.w * 0.27 || (i === a.length - 1)) ?? -0.3; };
/** Kamera, die (fast) in der Mitte der Rückseite sitzt */
export const midCam = (sp: ProductSpec) => sp.cam.style !== 'free' && !!sp.parts.camera && sp.cam.y > 0.33 && sp.cam.y < 0.67;
