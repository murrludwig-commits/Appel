/** Liefert die Adresse einer mitgelieferten 3D-Datei. Die Dateien liegen neben der index.html unter assets3d/. */
export const asset = (p: string): string => new URL('assets3d/' + p, document.baseURI).href;
