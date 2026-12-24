import type { Mark, ProductSpec } from './types.ts';

/** Muster in der Oberfläche. Die Reihenfolge entspricht der Nummer im Shader. */
export const PATTERNS: [string, string, number][] = [['ribs', 'Rillen', 3], ['waves', 'Wellen', 6], ['honey', 'Waben', 6], ['dots', 'Noppen', 4], ['knurl', 'Rauten', 2.4], ['rings', 'Ringe', 4], ['dunes', 'Dünen', 9]];
export const PAT_IDS = PATTERNS.map(p => p[0]);
export const FADES: [string, string][] = [['down', 'Oben nach unten'], ['side', 'Links nach rechts'], ['diag', 'Schräg'], ['round', 'Von der Mitte']];
export const MARK_FONTS: Record<string, { name: string; f: string }> = { bold: { name: 'Kräftig', f: '700 1px "Schibsted Grotesk Variable", system-ui, sans-serif' }, thin: { name: 'Fein', f: '300 1px "Helvetica Neue", "Segoe UI", system-ui, sans-serif' }, serif: { name: 'Klassisch', f: '500 1px Georgia, "Times New Roman", serif' }, script: { name: 'Handschrift', f: 'italic 500 1px "Snell Roundhand", "Segoe Script", "Brush Script MT", cursive' }, mono: { name: 'Technisch', f: '600 1px ui-monospace, Menlo, Consolas, monospace' } };
export const MARK_WAYS: [Mark['m'], string][] = [['cut', 'Graviert'], ['metal', 'Metall'], ['print', 'Gedruckt'], ['glow', 'Leuchtend']];
export const TINTS: [keyof NonNullable<ProductSpec['tint']>, string][] = [['frame', 'Rahmen'], ['back', 'Rückseite'], ['cam', 'Kamerainsel'], ['btn', 'Tasten']];
/** Braucht das Gerät die erweiterte Oberfläche? Dann bekommt es im Store ein eigenes Modell. */
export const dressed = (sp: ProductSpec): boolean => !!(sp.art?.length || sp.marks?.length || sp.skin || sp.fade || NATURAL.has(sp.frame) || NATURAL.has(sp.back));
/** Materialien mit gezeichneter Maserung und ihre Nummer im Shader */
export const GRAIN: Record<string, number> = { walnut: 1, oak: 1, leather: 2, marble: 3, carbon: 4, cork: 5, concrete: 6, slate: 7 };
const NATURAL = new Set(Object.keys(GRAIN));
