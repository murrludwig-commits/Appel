import type { Cat, ProductSpec, Wear, WearItem } from './types.ts';

/** Zubehör, das sich nach den Maßen des Geräts richtet: Hülle, Armband, Ständer und Tasche */
export type WearKey = keyof Wear;
export const WEAR_KEYS: WearKey[] = ['case', 'band', 'stand', 'bag'];
export const WEAR_NAMES: Record<WearKey, string> = { case: 'Hülle', band: 'Armband', stand: 'Ladeständer', bag: 'Tasche' };
export const WEAR_KINDS: Record<WearKey, Record<string, { name: string; text: string }>> = {
  case: { slim: { name: 'Schlank', text: 'Dünne Schale für Rücken und Kanten' }, bumper: { name: 'Rahmen', text: 'Schützt nur die Kanten, der Rücken bleibt frei' }, rugged: { name: 'Robust', text: 'Dicke Ecken und griffige Seiten' }, flip: { name: 'Klapphülle', text: 'Mit Deckel für das Display' } },
  band: { sport: { name: 'Sport', text: 'Weiches Band mit Schließe' }, leather: { name: 'Klassisch', text: 'Vernäht, mit Schließe' }, link: { name: 'Glieder', text: 'Einzelne Metallglieder' }, loop: { name: 'Schlaufe', text: 'Fein gewebt, ohne Schließe' } },
  stand: { disc: { name: 'Rund', text: 'Runder Fuß mit Säule' }, block: { name: 'Block', text: 'Schwerer eckiger Fuß' }, wide: { name: 'Breit', text: 'Breite Ablage mit Platz daneben' } },
  bag: { sleeve: { name: 'Einstecktasche', text: 'Oben offen, schnell zur Hand' }, zip: { name: 'Etui', text: 'Rundum geschlossen mit Reißverschluss' }, sling: { name: 'Umhängetasche', text: 'Mit langem Trageriemen' } },
};
export const WEAR_MATS: Record<string, string> = { silicone: 'Silikon', leather: 'Leder', fabric: 'Stoff', clear: 'Durchsichtig', carbon: 'Kohlefaser', aluminium: 'Aluminium', steel: 'Edelstahl', titanium: 'Titan', walnut: 'Nussbaum', oak: 'Eiche', cork: 'Kork' };
const MATS: Record<WearKey, string[]> = { case: ['silicone', 'leather', 'clear', 'fabric', 'carbon', 'walnut', 'cork', 'aluminium'], band: ['silicone', 'leather', 'fabric'], stand: ['aluminium', 'steel', 'walnut', 'oak', 'silicone'], bag: ['leather', 'fabric', 'cork'] };
/** Ein Gliederarmband ist immer aus Metall */
export const matsFor = (k: WearKey, kind: string): string[] => k === 'band' && kind === 'link' ? ['steel', 'titanium', 'aluminium'] : k === 'band' && kind === 'loop' ? ['fabric', 'steel', 'silicone'] : k === 'case' && kind === 'flip' ? ['leather', 'fabric', 'silicone', 'cork'] : MATS[k];
const FITS: Record<WearKey, Cat[]> = { case: ['phone', 'tablet', 'reader'], band: ['watch'], stand: ['phone', 'tablet', 'reader', 'watch', 'headphones'], bag: ['phone', 'tablet', 'reader', 'laptop', 'headphones', 'console', 'cam', 'pad'] };
export const wearsOf = (c: Cat): WearKey[] => WEAR_KEYS.filter(k => FITS[k].includes(c));
export const hasWear = (sp: ProductSpec): boolean => !!sp.wear && WEAR_KEYS.some(k => sp.wear![k]);
export const freshWear = (k: WearKey): WearItem => ({ kind: Object.keys(WEAR_KINDS[k])[0]!, mat: { case: 'silicone', band: 'silicone', stand: 'aluminium', bag: 'leather' }[k], color: { case: '#2f5f9e', band: '#c8371e', stand: '#c9ccd1', bag: '#8a4f2c' }[k] });
/** Nur bekannte Werte speichern, unpassende Materialien ersetzen */
export function cleanWear(k: WearKey, x: Partial<WearItem>, old = freshWear(k)): WearItem {
  const kind = x.kind && WEAR_KINDS[k][x.kind] ? x.kind : old.kind, l = matsFor(k, kind), want = x.mat ?? old.mat, o: WearItem = { kind, mat: l.includes(want) ? want : l[0]!, color: /^#[0-9a-f]{6}$/i.test(x.color ?? '') ? x.color! : old.color };
  const text = String(x.text ?? old.text ?? '').slice(0, 18), plus = x.plus ?? old.plus; if (text && k !== 'band') o.text = text; if (plus) o.plus = true; return o;
}
/** Was das Extra je Teil bedeutet */
export const PLUS: Partial<Record<WearKey, string>> = { case: 'Magnetring auf der Rückseite', stand: 'Leuchtring im Fuß', bag: 'Fach für Kabel und Stift' };
/** Fertige Sets: alles aus einem Guss */
export const WEAR_SETS: { name: string; mat: Partial<Record<WearKey, string>>; kind: Partial<Record<WearKey, string>>; color: Record<WearKey, string> }[] = [
  { name: 'Leder', kind: { case: 'slim', band: 'leather', stand: 'disc', bag: 'sleeve' }, mat: { case: 'leather', band: 'leather', stand: 'walnut', bag: 'leather' }, color: { case: '#8a4f2c', band: '#8a4f2c', stand: '#6b4329', bag: '#8a4f2c' } },
  { name: 'Outdoor', kind: { case: 'rugged', band: 'loop', stand: 'block', bag: 'sling' }, mat: { case: 'silicone', band: 'fabric', stand: 'silicone', bag: 'fabric' }, color: { case: '#e06a1c', band: '#e06a1c', stand: '#26282b', bag: '#3c4a3a' } },
  { name: 'Klar', kind: { case: 'slim', band: 'sport', stand: 'disc', bag: 'zip' }, mat: { case: 'clear', band: 'silicone', stand: 'aluminium', bag: 'fabric' }, color: { case: '#ffffff', band: '#f1efea', stand: '#d5d8da', bag: '#b9bdc2' } },
  { name: 'Metall', kind: { case: 'bumper', band: 'link', stand: 'wide', bag: 'zip' }, mat: { case: 'aluminium', band: 'steel', stand: 'steel', bag: 'leather' }, color: { case: '#aeb3b9', band: '#c9ccd1', stand: '#c9ccd1', bag: '#1d1d20' } },
];
/** So viel höher darf das Gerät mit Hülle fallen */
export const caseGuard = (sp: ProductSpec): number => { const c = sp.wear?.case; if (!c) return 1; const k = { slim: 1.3, bumper: 1.45, rugged: 2.3, flip: 1.5 }[c.kind] ?? 1; return c.mat === 'silicone' ? k * 1.1 : ['aluminium', 'carbon', 'walnut'].includes(c.mat) ? k * 0.85 : k; };
/** Außenmaße des Geräts mit Hülle in mm */
export const casedSize = (sp: ProductSpec): { w: number; h: number; d: number } => { const t = CASE_T[sp.wear?.case?.kind ?? ''] ?? 0; return { w: sp.w + 2 * t, h: sp.h + 2 * t, d: sp.d + (t ? 0.6 + (sp.wear!.case!.kind === 'bumper' ? 0.6 : t) : 0) }; };
/** Wandstärke je Bauart in mm */
export const CASE_T: Record<string, number> = { slim: 1.5, bumper: 2, rugged: 3.2, flip: 1.6 };
