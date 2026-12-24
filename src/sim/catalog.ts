import type { Cat, Dept, Dim, Kind, Params, Scores } from './types.ts';

export const DIMS: Record<Dim, string> = { perf: 'Leistung', ai: 'KI', display: 'Display', camera: 'Kamera', battery: 'Akku', audio: 'Audio', design: 'Design', software: 'Software', build: 'Verarbeitung', connect: 'Konnektivität' };
export const DIM_KEYS = Object.keys(DIMS) as Dim[];
export const KINDS: Record<Kind, string> = { chip: 'Prozessor', display: 'Display', camera: 'Kamera', battery: 'Akku', memory: 'Arbeitsspeicher', storage: 'Speicher', cooling: 'Kühlung', speaker: 'Lautsprecher', mic: 'Mikrofone', radio: 'Funktechnik', sensors: 'Sensoren', ports: 'Anschlüsse', controls: 'Bedienelemente' };
export const KIND_KEYS = Object.keys(KINDS) as Kind[];

/* ---------- Bauteil-Schemata ---------- */
export interface Opt { v: string; label: string; tech?: string }
export interface Field { key: string; label: string; unit?: string; type: 'range' | 'select' | 'bool'; min?: number; max?: number; step?: number; opts?: Opt[]; tech?: string; caps?: [string, number][] }
/** caps: [Technologie, neues Maximum] – ohne Technologie gilt max. */
/** Obergrenzen beim freien Gestalten, weit über dem heutigen Stand der Technik. */
export const FREE_TECH = 'frei';
export const FREE_MAX: Partial<Record<Kind, Record<string, number>>> = {
  chip: { arch: 50, cpu: 100000, gpu: 100000, npu: 1000000, clock: 30 }, display: { ppi: 2400, hz: 1000, nits: 20000 }, camera: { lenses: 9, sensor: 2.5, mp: 1000, zoom: 100, fps: 960, isp: 10 }, battery: { charge: 1000, wireless: 300, cycles: 20000 },
  cooling: { size: 12 }, speaker: { drivers: 24, watt: 600, tuning: 10 }, mic: { count: 24, anc: 10 }, ports: { count: 12 }, controls: { buttons: 8, haptic: 10 },
};
export const FIELDS: Record<Kind, Field[]> = {
  chip: [
    { key: 'node', label: 'Fertigung', type: 'select', opts: [{ v: '7', label: '7 nm' }, { v: '5', label: '5 nm' }, { v: '4', label: '4 nm' }, { v: '3', label: '3 nm', tech: 'node3' }, { v: '2', label: '2 nm', tech: 'node2' }, { v: '1.4', label: '1,4 nm', tech: 'node14' }, { v: '1', label: '1 nm', tech: 'node1' }, { v: '0.7', label: '0,7 nm', tech: FREE_TECH }, { v: '0.5', label: '0,5 nm', tech: FREE_TECH }, { v: '0.2', label: '0,2 nm', tech: FREE_TECH }] },
    { key: 'arch', label: 'Architektur-Generation', type: 'range', min: 1, max: 1, step: 1, caps: [['arch2', 2], ['arch3', 3], ['arch4', 4], ['arch5', 6]] },
    { key: 'cpu', label: 'CPU-Kerne', type: 'range', min: 0, max: 12, step: 1, caps: [['arch2', 16], ['arch3', 24], ['arch4', 32]] },
    { key: 'gpu', label: 'GPU-Kerne', type: 'range', min: 0, max: 12, step: 1, caps: [['arch2', 24], ['arch3', 48], ['arch4', 80]] },
    { key: 'npu', label: 'Neural Engine', unit: 'TOPS', type: 'range', min: 0, max: 40, step: 5, caps: [['npu2', 90], ['npu3', 200], ['npu4', 500]] },
    { key: 'clock', label: 'Taktfrequenz', unit: 'GHz', type: 'range', min: 0.4, max: 3.6, step: 0.1, caps: [['arch2', 4.2], ['arch3', 4.8], ['arch4', 5.6]] },
  ],
  display: [
    { key: 'tech', label: 'Technologie', type: 'select', opts: [{ v: 'lcd', label: 'IPS-LCD' }, { v: 'oled', label: 'OLED' }, { v: 'ltpo', label: 'LTPO-OLED', tech: 'ltpo' }, { v: 'tandem', label: 'Tandem-OLED', tech: 'tandem' }, { v: 'micro', label: 'MicroLED', tech: 'microled' }, { v: 'holo', label: 'Lichtfeld', tech: 'lightfield' }] },
    { key: 'ppi', label: 'Pixeldichte', unit: 'ppi', type: 'range', min: 100, max: 460, step: 10, caps: [['ltpo', 560], ['microled', 1200]] },
    { key: 'hz', label: 'Bildwiederholrate', unit: 'Hz', type: 'range', min: 60, max: 120, step: 10, caps: [['ltpo', 165], ['tandem', 240]] },
    { key: 'nits', label: 'Spitzenhelligkeit', unit: 'nits', type: 'range', min: 300, max: 1600, step: 100, caps: [['ltpo', 2600], ['tandem', 4000], ['microled', 7000]] },
    { key: 'hdr', label: 'HDR', type: 'bool' },
  ],
  camera: [
    { key: 'lenses', label: 'Objektive', type: 'range', min: 1, max: 3, step: 1, caps: [['optics2', 5]] },
    { key: 'sensor', label: 'Sensorgröße', unit: 'Zoll', type: 'range', min: 0.2, max: 0.75, step: 0.05, caps: [['optics2', 1], ['optics3', 1.4]] },
    { key: 'mp', label: 'Auflösung', unit: 'MP', type: 'range', min: 2, max: 64, step: 2, caps: [['optics2', 120], ['optics3', 250]] },
    { key: 'zoom', label: 'Optischer Zoom', unit: '×', type: 'range', min: 1, max: 3, step: 0.5, caps: [['optics2', 6], ['optics3', 12]] },
    { key: 'video', label: 'Video', type: 'select', opts: [{ v: '1080', label: '1080p' }, { v: '4k', label: '4K' }, { v: '8k', label: '8K', tech: 'optics2' }] },
    { key: 'fps', label: 'Bildrate', unit: 'fps', type: 'range', min: 30, max: 120, step: 30, caps: [['optics3', 240]] },
    { key: 'isp', label: 'KI-Bildverarbeitung', type: 'range', min: 0, max: 2, step: 1, caps: [['compphoto', 4], ['compphoto2', 6]] },
    { key: 'night', label: 'Nachtmodus', type: 'bool' }, { key: 'macro', label: 'Makro und Tiefenmodus', type: 'bool' },
  ],
  battery: [
    { key: 'chem', label: 'Zellchemie', type: 'select', opts: [{ v: 'li', label: 'Lithium-Ionen' }, { v: 'sic', label: 'Silizium-Kohlenstoff', tech: 'sic' }, { v: 'solid', label: 'Festkörper', tech: 'solid' }] },
    { key: 'charge', label: 'Ladeleistung', unit: 'W', type: 'range', min: 5, max: 65, step: 5, caps: [['fastcharge', 150], ['solid', 300]] },
    { key: 'wireless', label: 'Kabelloses Laden', unit: 'W', type: 'range', min: 0, max: 15, step: 5, caps: [['fastcharge', 50]] },
    { key: 'cycles', label: 'Ladezyklen (80 %)', type: 'range', min: 400, max: 1000, step: 100, caps: [['sic', 1600], ['solid', 4000]] },
  ],
  memory: [{ key: 'type', label: 'Speichertyp', type: 'select', opts: [{ v: 'l5', label: 'LPDDR5' }, { v: 'l5x', label: 'LPDDR5X' }, { v: 'l6', label: 'LPDDR6', tech: 'mem2' }, { v: 'hbm', label: 'Gestapelter HBM', tech: 'mem3' }] }],
  storage: [
    { key: 'type', label: 'Flash-Typ', type: 'select', opts: [{ v: 'u3', label: 'UFS 3.1' }, { v: 'u4', label: 'UFS 4.0' }, { v: 'n5', label: 'NVMe Gen5', tech: 'mem2' }, { v: 'n6', label: 'NVMe Gen6', tech: 'mem3' }] },
    { key: 'enc', label: 'Hardware-Verschlüsselung', type: 'bool' }],
  cooling: [
    { key: 'type', label: 'Bauart', type: 'select', opts: [{ v: 'graphite', label: 'Graphitfolie' }, { v: 'pipe', label: 'Heatpipe' }, { v: 'vapor', label: 'Vapor Chamber', tech: 'vapor' }, { v: 'fan', label: 'Aktiver Lüfter' }, { v: 'liquid', label: 'Flüssigmetall-Kreislauf', tech: 'liquid' }] },
    { key: 'size', label: 'Kühlfläche', type: 'range', min: 1, max: 5, step: 1 }],
  speaker: [
    { key: 'drivers', label: 'Treiber', type: 'range', min: 1, max: 6, step: 1, caps: [['spatial', 12]] },
    { key: 'watt', label: 'Leistung', unit: 'W', type: 'range', min: 0.5, max: 60, step: 0.5, caps: [['spatial', 160]] },
    { key: 'tuning', label: 'Klangabstimmung', type: 'range', min: 1, max: 3, step: 1, caps: [['spatial', 5]] },
    { key: 'spatial', label: 'Raumklang', type: 'bool', tech: 'spatial' }],
  mic: [
    { key: 'count', label: 'Mikrofone', type: 'range', min: 1, max: 6, step: 1, caps: [['anc2', 10]] },
    { key: 'anc', label: 'Geräuschunterdrückung', type: 'range', min: 0, max: 2, step: 1, caps: [['anc2', 5]] }],
  radio: [
    { key: 'cell', label: 'Mobilfunk', type: 'select', opts: [{ v: 'none', label: 'Kein Mobilfunk' }, { v: '4g', label: '4G' }, { v: '5g', label: '5G' }, { v: '5ga', label: '5G Advanced', tech: 'radio2' }, { v: '6g', label: '6G', tech: 'radio3' }] },
    { key: 'wifi', label: 'WLAN', type: 'select', opts: [{ v: '0', label: 'Kein WLAN' }, { v: '6', label: 'Wi-Fi 6E' }, { v: '7', label: 'Wi-Fi 7' }, { v: '8', label: 'Wi-Fi 8', tech: 'radio2' }] },
    { key: 'uwb', label: 'Ultrabreitband', type: 'bool' }, { key: 'sat', label: 'Satellitenfunk', type: 'bool', tech: 'radio2' }],
  sensors: [
    { key: 'finger', label: 'Fingerabdruck', type: 'bool' }, { key: 'face', label: '3D-Gesichtserkennung', type: 'bool', tech: 'depth' }, { key: 'lidar', label: 'LiDAR', type: 'bool', tech: 'depth' },
    { key: 'eye', label: 'Eye-Tracking', type: 'bool', tech: 'xr' },
    { key: 'pulse', label: 'Puls und Sauerstoff', type: 'bool' }, { key: 'ecg', label: 'EKG', type: 'bool', tech: 'health' }, { key: 'glucose', label: 'Blutzucker (optisch)', type: 'bool', tech: 'health2' },
    { key: 'temp', label: 'Hauttemperatur', type: 'bool' }, { key: 'bp', label: 'Blutdruck', type: 'bool', tech: 'health' }, { key: 'sleep', label: 'Schlaf und Atmung', type: 'bool' }, { key: 'stress', label: 'Stress', type: 'bool' }, { key: 'hydra', label: 'Flüssigkeit', type: 'bool', tech: 'health' }, { key: 'motion', label: 'Bewegung und Sturz', type: 'bool' },
    { key: 'leds', label: 'Messlichter', type: 'range', min: 2, max: 24, step: 2 }, { key: 'rate', label: 'Messungen pro Stunde', type: 'range', min: 1, max: 3600, step: 1 }, { key: 'acc', label: 'Messgenauigkeit', type: 'range', min: 1, max: 5, step: 1 }],
  ports: [
    { key: 'usb', label: 'USB-Standard', type: 'select', opts: [{ v: 'none', label: 'Kein Port' }, { v: '2', label: 'USB 2.0' }, { v: '3', label: 'USB 3.2' }, { v: '4', label: 'USB4' }, { v: 'tb', label: 'Thunderbolt 5', tech: 'mem2' }] },
    { key: 'count', label: 'Anzahl', type: 'range', min: 0, max: 8, step: 1 }, { key: 'jack', label: 'Klinkenanschluss', type: 'bool' }, { key: 'mag', label: 'Magnetkontakt', type: 'bool' }],
  controls: [
    { key: 'buttons', label: 'Tasten', type: 'range', min: 0, max: 6, step: 1 }, { key: 'haptic', label: 'Haptik-Qualität', type: 'range', min: 0, max: 3, step: 1, caps: [['haptics', 5]] },
    { key: 'crown', label: 'Drehkrone', type: 'bool' }, { key: 'action', label: 'Aktionstaste', type: 'bool' }],
};

/** Zulieferteile: drei Preisstufen je Bauteil. Sie werden jedes Spieljahr moderner. */
export const SUPPLIER: Record<Kind, [Params, Params, Params]> = {
  chip: [{ node: '7', arch: 1, cpu: 4, gpu: 2, npu: 5, clock: 2.2 }, { node: '4', arch: 1, cpu: 8, gpu: 5, npu: 20, clock: 3.2 }, { node: '3', arch: 2, cpu: 10, gpu: 10, npu: 45, clock: 3.9 }],
  display: [{ tech: 'lcd', ppi: 270, hz: 60, nits: 500, hdr: false }, { tech: 'oled', ppi: 400, hz: 120, nits: 1200, hdr: true }, { tech: 'ltpo', ppi: 480, hz: 120, nits: 2400, hdr: true }],
  camera: [{ lenses: 1, sensor: 0.35, mp: 12, zoom: 1, video: '1080', fps: 30, isp: 0, night: false, macro: false }, { lenses: 2, sensor: 0.6, mp: 50, zoom: 2, video: '4k', fps: 60, isp: 1, night: true, macro: false }, { lenses: 3, sensor: 0.95, mp: 50, zoom: 5, video: '4k', fps: 120, isp: 3, night: true, macro: true }],
  battery: [{ chem: 'li', charge: 15, wireless: 0, cycles: 500 }, { chem: 'li', charge: 30, wireless: 10, cycles: 800 }, { chem: 'sic', charge: 80, wireless: 25, cycles: 1200 }],
  memory: [{ type: 'l5' }, { type: 'l5x' }, { type: 'l6' }],
  storage: [{ type: 'u3', enc: false }, { type: 'u4', enc: true }, { type: 'n5', enc: true }],
  cooling: [{ type: 'graphite', size: 1 }, { type: 'pipe', size: 2 }, { type: 'vapor', size: 3 }],
  speaker: [{ drivers: 1, watt: 1, tuning: 1, spatial: false }, { drivers: 2, watt: 6, tuning: 2, spatial: false }, { drivers: 6, watt: 40, tuning: 4, spatial: true }],
  mic: [{ count: 1, anc: 0 }, { count: 3, anc: 1 }, { count: 6, anc: 3 }],
  radio: [{ cell: 'none', wifi: '6', uwb: false, sat: false }, { cell: '5g', wifi: '6', uwb: false, sat: false }, { cell: '5ga', wifi: '7', uwb: true, sat: true }],
  sensors: [{ finger: false, face: false, lidar: false, pulse: false, ecg: false, glucose: false, eye: false, temp: false, bp: false, sleep: false, stress: false, hydra: false, motion: true, leds: 4, rate: 6, acc: 1 }, { finger: true, face: false, lidar: false, pulse: true, ecg: false, glucose: false, eye: false, temp: false, bp: false, sleep: true, stress: false, hydra: false, motion: true, leds: 4, rate: 12, acc: 2 }, { finger: true, face: true, lidar: true, pulse: true, ecg: true, glucose: false, eye: true, temp: true, bp: false, sleep: true, stress: true, hydra: false, motion: true, leds: 8, rate: 60, acc: 3 }],
  ports: [{ usb: '2', count: 1, jack: false, mag: false }, { usb: '3', count: 2, jack: true, mag: false }, { usb: '4', count: 3, jack: true, mag: true }],
  controls: [{ buttons: 2, haptic: 1, crown: false, action: false }, { buttons: 3, haptic: 2, crown: true, action: false }, { buttons: 3, haptic: 4, crown: true, action: true }],
};
export const TIER_NAMES = ['Basis', 'Standard', 'Premium'];

/* ---------- Produktkategorien ---------- */
export interface CatDef {
  name: string; plural: string; tech?: string; req: Kind[]; opt: Kind[];
  diag?: [number, number]; ratio?: number; wh: [number, number]; ram: number[]; stor: number[];
  w: [number, number]; h: [number, number]; d: [number, number];
  ref: { perf: number; life: number; price: number; ppi: number; watt: number; duty: number; vol: number; cool: number; weight: number };
  weights: Partial<Scores>; units: number; growth: number; season: number; assembly: number; minutes: number; work: number; platform: string;
  def: { diag: number; wh: number; ram: number; stor: number; w: number; h: number; d: number; corner: number; edge: number; tiers: Partial<Record<Kind, number>> };
}
/** units = Weltmarkt in Mio. Stück pro Jahr; duty = mittlere Chip-Auslastung; vol = nutzbarer Volumenanteil. */
export const CATS: Record<Cat, CatDef> = {
  phone: { name: 'Smartphone', plural: 'Smartphones', req: ['chip', 'display', 'battery', 'memory', 'storage', 'speaker', 'mic', 'radio', 'ports', 'controls'], opt: ['camera', 'cooling', 'sensors'],
    diag: [4.7, 7.6], ratio: 2.16, wh: [8, 32], ram: [4, 6, 8, 12, 16, 24], stor: [64, 128, 256, 512, 1024, 2048], w: [60, 90], h: [120, 180], d: [5, 14],
    ref: { perf: 100, life: 17, price: 620, ppi: 440, watt: 5, duty: 0.022, vol: 0.62, cool: 8, weight: 195 },
    weights: { perf: 14, ai: 8, display: 15, camera: 19, battery: 14, audio: 3, design: 10, software: 10, build: 4, connect: 3 }, units: 1150, growth: 0.015, season: 0.35, assembly: 9, minutes: 1, work: 230, platform: 'mobile',
    def: { diag: 6.3, wh: 16, ram: 8, stor: 128, w: 71.5, h: 149.5, d: 8, corner: 10, edge: 0.5, tiers: { chip: 1, display: 1, camera: 1, battery: 1, memory: 1, storage: 0, speaker: 0, mic: 0, radio: 1, ports: 0, controls: 1, cooling: 0, sensors: 1 } } },
  tablet: { name: 'Tablet', plural: 'Tablets', tech: 'cat_tablet', req: ['chip', 'display', 'battery', 'memory', 'storage', 'speaker', 'mic', 'radio', 'ports', 'controls'], opt: ['camera', 'cooling', 'sensors'],
    diag: [7, 15], ratio: 1.42, wh: [18, 60], ram: [4, 6, 8, 12, 16, 24], stor: [64, 128, 256, 512, 1024, 2048], w: [120, 260], h: [180, 330], d: [4.5, 12],
    ref: { perf: 110, life: 12, price: 520, ppi: 260, watt: 10, duty: 0.05, vol: 0.55, cool: 9, weight: 480 },
    weights: { perf: 16, ai: 6, display: 24, camera: 4, battery: 15, audio: 8, design: 9, software: 12, build: 4, connect: 2 }, units: 140, growth: 0.02, season: 0.4, assembly: 12, minutes: 1.4, work: 230, platform: 'tablet',
    def: { diag: 11, wh: 30, ram: 8, stor: 128, w: 178, h: 248, d: 6.8, corner: 10, edge: 0.4, tiers: { chip: 1, display: 0, battery: 1, memory: 1, storage: 0, speaker: 1, mic: 0, radio: 0, ports: 0, controls: 0, camera: 0, cooling: 0, sensors: 1 } } },
  laptop: { name: 'Laptop', plural: 'Laptops', tech: 'cat_computer', req: ['chip', 'display', 'battery', 'memory', 'storage', 'cooling', 'speaker', 'mic', 'radio', 'ports', 'controls'], opt: ['camera', 'sensors'],
    diag: [11, 18], ratio: 1.55, wh: [35, 100], ram: [8, 16, 24, 32, 64, 128], stor: [256, 512, 1024, 2048, 4096], w: [250, 400], h: [180, 290], d: [9, 28],
    ref: { perf: 170, life: 13, price: 1050, ppi: 220, watt: 28, duty: 0.075, vol: 0.4, cool: 22, weight: 1450 },
    weights: { perf: 27, ai: 7, display: 17, camera: 1, battery: 14, audio: 5, design: 9, software: 11, build: 6, connect: 3 }, units: 205, growth: 0.015, season: 0.3, assembly: 26, minutes: 3, work: 380, platform: 'computer',
    def: { diag: 14, wh: 60, ram: 16, stor: 512, w: 312, h: 221, d: 15.5, corner: 9, edge: 0.35, tiers: { chip: 2, display: 0, battery: 1, memory: 1, storage: 1, cooling: 1, speaker: 1, mic: 1, radio: 0, ports: 1, controls: 1, sensors: 1, camera: 0 } } },
  desktop: { name: 'All-in-One-Computer', plural: 'Desktop-Computer', tech: 'cat_computer', req: ['chip', 'display', 'memory', 'storage', 'cooling', 'speaker', 'mic', 'radio', 'ports'], opt: ['camera', 'controls', 'sensors'],
    diag: [21, 34], ratio: 1.78, wh: [0, 0], ram: [16, 24, 32, 64, 128, 256], stor: [512, 1024, 2048, 4096, 8192], w: [480, 830], h: [300, 500], d: [10, 60],
    ref: { perf: 240, life: 1, price: 1500, ppi: 200, watt: 70, duty: 0.1, vol: 0.4, cool: 60, weight: 5500 },
    weights: { perf: 35, ai: 8, display: 22, camera: 1, battery: 0, audio: 7, design: 10, software: 11, build: 3, connect: 3 }, units: 62, growth: -0.005, season: 0.2, assembly: 40, minutes: 4.5, work: 360, platform: 'computer',
    def: { diag: 24, wh: 0, ram: 16, stor: 512, w: 550, h: 330, d: 22, corner: 10, edge: 0.3, tiers: { chip: 2, display: 0, memory: 1, storage: 1, cooling: 1, speaker: 1, mic: 1, radio: 0, ports: 2, camera: 0 } } },
  mini: { name: 'Mini-Computer', plural: 'Mini-Computer', tech: 'cat_computer', req: ['chip', 'memory', 'storage', 'cooling', 'radio', 'ports'], opt: ['speaker', 'mic'],
    wh: [0, 0], ram: [8, 16, 24, 32, 64, 128], stor: [256, 512, 1024, 2048, 4096, 8192], w: [90, 260], h: [28, 120], d: [90, 260],
    ref: { perf: 210, life: 1, price: 650, ppi: 1, watt: 45, duty: 0.1, vol: 0.5, cool: 40, weight: 720 },
    weights: { perf: 42, ai: 14, display: 0, camera: 0, battery: 0, audio: 2, design: 16, software: 13, build: 6, connect: 7 }, units: 30, growth: 0.03, season: 0.2, assembly: 18, minutes: 2, work: 300, platform: 'computer',
    def: { diag: 0, wh: 0, ram: 16, stor: 512, w: 127, h: 50, d: 127, corner: 28, edge: 0.4, tiers: { chip: 2, memory: 1, storage: 1, cooling: 1, speaker: 0, radio: 1, ports: 1 } } },
  studio: { name: 'Studio-Computer', plural: 'Studio-Computer', tech: 'cat_computer', req: ['chip', 'memory', 'storage', 'cooling', 'radio', 'ports'], opt: ['speaker', 'mic'],
    wh: [0, 0], ram: [32, 64, 96, 128, 256, 512], stor: [512, 1024, 2048, 4096, 8192, 16384], w: [140, 360], h: [60, 240], d: [140, 360],
    ref: { perf: 520, life: 1, price: 2300, ppi: 1, watt: 150, duty: 0.15, vol: 0.5, cool: 150, weight: 2900 },
    weights: { perf: 46, ai: 17, display: 0, camera: 0, battery: 0, audio: 2, design: 13, software: 9, build: 6, connect: 7 }, units: 12, growth: 0.04, season: 0.15, assembly: 45, minutes: 4, work: 440, platform: 'computer',
    def: { diag: 0, wh: 0, ram: 64, stor: 1024, w: 197, h: 95, d: 197, corner: 38, edge: 0.4, tiers: { chip: 2, memory: 2, storage: 2, cooling: 2, speaker: 1, radio: 1, ports: 2 } } },
  watch: { name: 'Smartwatch', plural: 'Smartwatches', tech: 'cat_watch', req: ['chip', 'display', 'battery', 'memory', 'storage', 'radio', 'sensors', 'controls'], opt: ['speaker', 'mic', 'cooling'],
    diag: [1.2, 2.2], ratio: 1.18, wh: [0.8, 3], ram: [1, 2, 4], stor: [16, 32, 64, 128], w: [32, 50], h: [36, 56], d: [8, 16],
    ref: { perf: 24, life: 30, price: 290, ppi: 330, watt: 0.5, duty: 0.008, vol: 0.42, cool: 2.2, weight: 42 },
    weights: { perf: 8, ai: 6, display: 14, camera: 0, battery: 21, audio: 2, design: 18, software: 14, build: 9, connect: 8 }, units: 160, growth: 0.04, season: 0.45, assembly: 8, minutes: 0.8, work: 210, platform: 'watch',
    def: { diag: 1.8, wh: 1.4, ram: 2, stor: 32, w: 40, h: 46, d: 11, corner: 11, edge: 0.8, tiers: { chip: 0, display: 1, battery: 0, memory: 0, storage: 0, radio: 0, sensors: 1, controls: 1 } } },
  headset: { name: 'VR-/AR-Brille', plural: 'VR- und AR-Geräte', tech: 'cat_headset', req: ['chip', 'display', 'battery', 'memory', 'storage', 'cooling', 'speaker', 'mic', 'radio', 'sensors'], opt: ['camera', 'ports', 'controls'],
    diag: [1.8, 4], ratio: 1.1, wh: [10, 45], ram: [6, 8, 12, 16, 24], stor: [128, 256, 512, 1024], w: [150, 200], h: [80, 120], d: [40, 110],
    ref: { perf: 130, life: 2.6, price: 900, ppi: 1000, watt: 14, duty: 0.45, vol: 0.4, cool: 14, weight: 520 },
    weights: { perf: 20, ai: 9, display: 27, camera: 7, battery: 9, audio: 6, design: 9, software: 9, build: 2, connect: 2 }, units: 12, growth: 0.28, season: 0.5, assembly: 45, minutes: 4, work: 520, platform: 'xr',
    def: { diag: 2.8, wh: 24, ram: 12, stor: 256, w: 172, h: 98, d: 72, corner: 30, edge: 1, tiers: { chip: 2, display: 2, camera: 1, battery: 1, memory: 1, storage: 1, cooling: 2, speaker: 1, mic: 1, radio: 0, sensors: 2 } } },
  headphones: { name: 'Kopfhörer', plural: 'Kopfhörer', req: ['battery', 'speaker', 'radio', 'controls'], opt: ['mic', 'chip', 'sensors', 'ports'],
    wh: [1, 6], ram: [0], stor: [0], w: [150, 200], h: [160, 220], d: [60, 95],
    ref: { perf: 6, life: 36, price: 210, ppi: 1, watt: 0.3, duty: 0.05, vol: 0.14, cool: 3, weight: 270 },
    weights: { perf: 1, ai: 4, display: 0, camera: 0, battery: 19, audio: 42, design: 16, software: 5, build: 9, connect: 4 }, units: 340, growth: 0.03, season: 0.55, assembly: 7, minutes: 0.6, work: 130, platform: 'audio',
    def: { diag: 0, wh: 2.6, ram: 0, stor: 0, w: 172, h: 190, d: 78, corner: 30, edge: 1, tiers: { battery: 0, speaker: 1, mic: 1, radio: 0, controls: 1 } } },
  speaker: { name: 'Lautsprecher', plural: 'Lautsprecher', tech: 'cat_speaker', req: ['chip', 'speaker', 'radio'], opt: ['mic', 'battery', 'ports', 'controls', 'cooling', 'sensors'],
    wh: [0, 60], ram: [1, 2, 4], stor: [8, 16, 32], w: [80, 260], h: [80, 380], d: [80, 260],
    ref: { perf: 14, life: 14, price: 190, ppi: 1, watt: 3, duty: 0.1, vol: 0.5, cool: 12, weight: 1500 },
    weights: { perf: 2, ai: 13, display: 0, camera: 0, battery: 4, audio: 44, design: 17, software: 10, build: 5, connect: 5 }, units: 150, growth: 0.03, season: 0.5, assembly: 9, minutes: 0.9, work: 140, platform: 'audio',
    def: { diag: 0, wh: 0, ram: 1, stor: 8, w: 140, h: 170, d: 140, corner: 40, edge: 1, tiers: { chip: 0, speaker: 1, mic: 1, radio: 0 } } },
  accessory: { name: 'Zubehör', plural: 'Zubehör', req: ['battery'], opt: ['ports', 'controls', 'radio', 'sensors'],
    wh: [5, 100], ram: [0], stor: [0], w: [50, 120], h: [50, 170], d: [6, 35],
    ref: { perf: 1, life: 1, price: 65, ppi: 1, watt: 0.1, duty: 0.1, vol: 0.62, cool: 4, weight: 170 },
    weights: { perf: 0, ai: 0, display: 0, camera: 0, battery: 46, audio: 0, design: 28, software: 0, build: 18, connect: 8 }, units: 520, growth: 0.03, season: 0.35, assembly: 3, minutes: 0.3, work: 60, platform: 'none',
    def: { diag: 0, wh: 18, ram: 0, stor: 0, w: 68, h: 104, d: 11, corner: 10, edge: 0.7, tiers: { battery: 1, ports: 0 } } },
  server: { name: 'KI-Server', plural: 'KI-Server', req: ['ports'], opt: ['controls', 'sensors'],
    wh: [0, 0], ram: [0], stor: [0], w: [200, 700], h: [120, 1100], d: [200, 800],
    ref: { perf: 7500, life: 1, price: 24000, ppi: 1, watt: 900, duty: 0.6, vol: 0.5, cool: 1200, weight: 26000 },
    weights: { perf: 34, ai: 36, display: 0, camera: 0, battery: 0, audio: 0, design: 6, software: 6, build: 8, connect: 10 }, units: 3, growth: 0.2, season: 0.05, assembly: 420, minutes: 20, work: 900, platform: 'none',
    def: { diag: 0, wh: 0, ram: 0, stor: 0, w: 370, h: 350, d: 480, corner: 14, edge: 0.4, tiers: { ports: 2 } } },
  holo: { name: 'Hologramm-Projektor', plural: 'Hologramm-Projektoren', req: ['chip', 'memory', 'storage', 'ports'], opt: ['radio', 'speaker', 'mic', 'cooling', 'battery'],
    wh: [0, 120], ram: [8, 16, 24, 32, 64], stor: [128, 256, 512, 1024, 2048], w: [80, 500], h: [20, 160], d: [80, 500],
    ref: { perf: 130, life: 5, price: 1900, ppi: 1, watt: 30, duty: 0.4, vol: 0.5, cool: 26, weight: 1700 },
    weights: { perf: 10, ai: 16, display: 34, camera: 2, battery: 0, audio: 10, design: 14, software: 8, build: 3, connect: 3 }, units: 4, growth: 0.35, season: 0.4, assembly: 60, minutes: 5, work: 560, platform: 'none',
    def: { diag: 0, wh: 0, ram: 16, stor: 256, w: 220, h: 46, d: 220, corner: 110, edge: 0.6, tiers: { chip: 2, memory: 2, storage: 1, speaker: 1, mic: 2, radio: 1, ports: 1, cooling: 2 } } },
  monitor: { name: 'Studio-Display', plural: 'Studio-Displays', req: ['display', 'ports', 'speaker'], opt: ['camera', 'mic', 'chip', 'cooling', 'radio', 'controls', 'sensors'],
    diag: [22, 57], ratio: 1.778, wh: [0, 0], ram: [0], stor: [0], w: [480, 1300], h: [280, 760], d: [8, 70],
    ref: { perf: 10, life: 1, price: 1500, ppi: 218, watt: 40, duty: 1, vol: 0.5, cool: 40, weight: 6200 },
    weights: { perf: 0, ai: 0, display: 56, camera: 3, battery: 0, audio: 9, design: 18, software: 2, build: 6, connect: 6 }, units: 22, growth: 0.03, season: 0.3, assembly: 32, minutes: 3, work: 320, platform: 'none',
    def: { diag: 27, wh: 0, ram: 0, stor: 0, w: 622, h: 361, d: 19, corner: 12, edge: 0.3, tiers: { display: 2, ports: 2, speaker: 2, camera: 1, mic: 2 } } },
  tower: { name: 'Profi-Computer', plural: 'Profi-Computer', tech: 'cat_computer', req: ['ports', 'radio'], opt: ['controls', 'sensors', 'speaker'],
    wh: [0, 0], ram: [0], stor: [0], w: [150, 520], h: [150, 1100], d: [200, 650],
    ref: { perf: 2600, life: 1, price: 7500, ppi: 1, watt: 450, duty: 0.35, vol: 0.5, cool: 800, weight: 17000 },
    weights: { perf: 44, ai: 18, display: 0, camera: 0, battery: 0, audio: 1, design: 14, software: 9, build: 7, connect: 7 }, units: 6, growth: 0.04, season: 0.15, assembly: 160, minutes: 12, work: 620, platform: 'computer',
    def: { diag: 0, wh: 0, ram: 0, stor: 0, w: 258, h: 350, d: 420, corner: 18, edge: 0.5, tiers: { ports: 2, radio: 1 } } },
  tracker: { name: 'Tracking-Kamera', plural: 'Tracking-Kameras', req: ['camera', 'chip', 'ports'], opt: ['radio', 'battery', 'mic', 'cooling'],
    wh: [0, 40], ram: [0], stor: [0], w: [50, 300], h: [20, 80], d: [14, 80],
    ref: { perf: 60, life: 6, price: 190, ppi: 1, watt: 4, duty: 0.3, vol: 0.55, cool: 7, weight: 190 },
    weights: { perf: 14, ai: 10, display: 0, camera: 44, battery: 0, audio: 0, design: 14, software: 8, build: 5, connect: 5 }, units: 9, growth: 0.3, season: 0.4, assembly: 12, minutes: 1.2, work: 190, platform: 'none',
    def: { diag: 0, wh: 0, ram: 0, stor: 0, w: 128, h: 32, d: 28, corner: 15, edge: 0.7, tiers: { camera: 1, chip: 0, ports: 0, radio: 1 } } },
  ring: { name: 'Smart-Ring', plural: 'Smart-Ringe', req: ['battery', 'sensors', 'radio'], opt: ['controls', 'mic'],
    wh: [0.04, 0.4], ram: [0], stor: [0], w: [17.6, 31], h: [3, 12], d: [1.8, 4],
    ref: { perf: 2, life: 120, price: 240, ppi: 1, watt: 0.01, duty: 0.01, vol: 2.1, cool: 1, weight: 5 },
    weights: { perf: 0, ai: 0, display: 0, camera: 0, battery: 30, audio: 0, design: 32, software: 10, build: 14, connect: 14 }, units: 14, growth: 0.35, season: 0.5, assembly: 7, minutes: 0.8, work: 170, platform: 'none',
    def: { diag: 0, wh: 0.09, ram: 0, stor: 0, w: 22, h: 8, d: 2.6, corner: 4, edge: 0.8, tiers: { battery: 1, sensors: 1, radio: 0 } } },
  fold: { name: 'Falt-Handy', plural: 'Falt-Handys', req: ['chip', 'display', 'battery', 'memory', 'storage', 'speaker', 'mic', 'radio', 'ports', 'controls'], opt: ['camera', 'cooling', 'sensors'],
    diag: [6, 13], ratio: 1.1, wh: [8, 34], ram: [6, 8, 12, 16, 24], stor: [128, 256, 512, 1024, 2048], w: [110, 280], h: [110, 200], d: [3.8, 9],
    ref: { perf: 105, life: 14, price: 1500, ppi: 370, watt: 6, duty: 0.026, vol: 0.6, cool: 9, weight: 240 },
    weights: { perf: 13, ai: 8, display: 22, camera: 13, battery: 14, audio: 3, design: 12, software: 9, build: 4, connect: 2 }, units: 28, growth: 0.22, season: 0.35, assembly: 34, minutes: 2.4, work: 420, platform: 'mobile',
    def: { diag: 8, wh: 17, ram: 12, stor: 256, w: 143, h: 156, d: 5.2, corner: 11, edge: 0.4, tiers: { chip: 2, display: 1, camera: 1, battery: 1, memory: 1, storage: 1, speaker: 1, mic: 1, radio: 1, ports: 0, controls: 1, sensors: 1 } } },
  glasses: { name: 'Smarte Brille', plural: 'Smarte Brillen', req: ['chip', 'battery', 'speaker', 'mic', 'radio'], opt: ['camera', 'sensors', 'controls', 'memory', 'storage'],
    wh: [0.3, 4], ram: [1, 2, 4, 8], stor: [8, 16, 32, 64, 128], w: [120, 165], h: [32, 64], d: [130, 170],
    ref: { perf: 14, life: 12, price: 380, ppi: 1, watt: 0.4, duty: 0.02, vol: 0.02, cool: 2, weight: 48 },
    weights: { perf: 6, ai: 20, display: 0, camera: 12, battery: 16, audio: 10, design: 20, software: 8, build: 4, connect: 4 }, units: 16, growth: 0.4, season: 0.4, assembly: 16, minutes: 1.4, work: 300, platform: 'xr',
    def: { diag: 0, wh: 0.9, ram: 2, stor: 32, w: 142, h: 46, d: 150, corner: 14, edge: 0.6, tiers: { chip: 0, battery: 0, speaker: 0, mic: 1, radio: 0, camera: 0, sensors: 0, memory: 0, storage: 0 } } },
  console: { name: 'Spielkonsole', plural: 'Spielkonsolen', req: ['chip', 'display', 'battery', 'memory', 'storage', 'cooling', 'speaker', 'radio', 'ports', 'controls'], opt: ['mic', 'camera', 'sensors'],
    diag: [5, 11], ratio: 1.78, wh: [12, 90], ram: [8, 12, 16, 24, 32, 64], stor: [128, 256, 512, 1024, 2048, 4096], w: [170, 340], h: [85, 170], d: [10, 40],
    ref: { perf: 150, life: 5, price: 450, ppi: 220, watt: 17, duty: 0.5, vol: 0.45, cool: 18, weight: 520 },
    weights: { perf: 34, ai: 3, display: 20, camera: 0, battery: 14, audio: 7, design: 8, software: 8, build: 4, connect: 2 }, units: 24, growth: 0.06, season: 0.6, assembly: 24, minutes: 2.2, work: 340, platform: 'mobile',
    def: { diag: 7, wh: 40, ram: 16, stor: 512, w: 262, h: 104, d: 17, corner: 34, edge: 0.7, tiers: { chip: 2, display: 1, battery: 1, memory: 2, storage: 1, cooling: 2, speaker: 1, radio: 0, ports: 1, controls: 2, mic: 0 } } },
  tv: { name: 'Fernseher', plural: 'Fernseher', req: ['display', 'chip', 'speaker', 'ports', 'radio', 'memory', 'storage'], opt: ['mic', 'camera', 'cooling', 'sensors'],
    diag: [32, 120], ratio: 1.778, wh: [0, 0], ram: [2, 4, 8, 16], stor: [16, 32, 64, 128, 256], w: [700, 2700], h: [400, 1550], d: [8, 90],
    ref: { perf: 60, life: 1, price: 1200, ppi: 80, watt: 110, duty: 0.3, vol: 0.4, cool: 120, weight: 21000 },
    weights: { perf: 5, ai: 4, display: 48, camera: 0, battery: 0, audio: 18, design: 12, software: 9, build: 2, connect: 2 }, units: 210, growth: 0.005, season: 0.45, assembly: 48, minutes: 4, work: 300, platform: 'computer',
    def: { diag: 65, wh: 0, ram: 4, stor: 64, w: 1450, h: 822, d: 26, corner: 8, edge: 0.3, tiers: { display: 1, chip: 1, speaker: 2, ports: 2, radio: 1, memory: 1, storage: 0 } } },
  drone: { name: 'Drohne', plural: 'Drohnen', req: ['chip', 'camera', 'battery', 'radio', 'sensors'], opt: ['storage', 'memory', 'cooling', 'speaker', 'ports'],
    wh: [5, 260], ram: [1, 2, 4, 8], stor: [32, 64, 128, 256, 512, 1024], w: [120, 900], h: [40, 260], d: [120, 900],
    ref: { perf: 30, life: 0.6, price: 850, ppi: 1, watt: 90, duty: 0.8, vol: 0.09, cool: 40, weight: 720 },
    weights: { perf: 7, ai: 12, display: 0, camera: 36, battery: 20, audio: 0, design: 10, software: 3, build: 8, connect: 4 }, units: 9, growth: 0.12, season: 0.4, assembly: 38, minutes: 3, work: 360, platform: 'none',
    def: { diag: 0, wh: 60, ram: 2, stor: 64, w: 300, h: 92, d: 300, corner: 26, edge: 0.8, tiers: { chip: 1, camera: 2, battery: 1, radio: 1, sensors: 1, storage: 0, memory: 0 } } },
  robot: { name: 'Roboter', plural: 'Roboter', req: ['chip', 'battery', 'camera', 'mic', 'speaker', 'radio', 'sensors', 'memory', 'storage'], opt: ['cooling', 'ports', 'controls'],
    wh: [40, 3000], ram: [8, 16, 32, 64, 128, 256], stor: [128, 256, 512, 1024, 2048, 4096], w: [160, 900], h: [240, 1900], d: [130, 700],
    ref: { perf: 220, life: 6, price: 9000, ppi: 1, watt: 120, duty: 0.5, vol: 0.22, cool: 120, weight: 16000 },
    weights: { perf: 16, ai: 34, display: 0, camera: 11, battery: 15, audio: 4, design: 8, software: 4, build: 6, connect: 2 }, units: 1.5, growth: 0.5, season: 0.1, assembly: 900, minutes: 30, work: 1100, platform: 'none',
    def: { diag: 0, wh: 500, ram: 32, stor: 512, w: 400, h: 760, d: 320, corner: 60, edge: 0.9, tiers: { chip: 2, battery: 2, camera: 1, mic: 2, speaker: 1, radio: 1, sensors: 2, memory: 2, storage: 1, cooling: 2 } } },
  cam: { name: 'Kamera', plural: 'Kameras', req: ['camera', 'chip', 'battery', 'storage', 'memory', 'controls'], opt: ['display', 'mic', 'radio', 'ports', 'sensors', 'cooling'],
    diag: [2, 4.5], ratio: 1.5, wh: [4, 40], ram: [2, 4, 8, 16], stor: [32, 64, 128, 256, 512, 1024, 2048], w: [95, 170], h: [60, 130], d: [28, 90],
    ref: { perf: 28, life: 5, price: 1400, ppi: 260, watt: 3, duty: 0.24, vol: 0.3, cool: 10, weight: 560 },
    weights: { perf: 6, ai: 8, display: 6, camera: 48, battery: 10, audio: 0, design: 10, software: 4, build: 6, connect: 2 }, units: 9, growth: 0.02, season: 0.5, assembly: 42, minutes: 3.2, work: 380, platform: 'none',
    def: { diag: 3.2, wh: 15, ram: 4, stor: 128, w: 132, h: 92, d: 66, corner: 12, edge: 0.6, tiers: { camera: 2, chip: 1, battery: 1, storage: 1, memory: 1, controls: 2, display: 1, mic: 1, radio: 0, ports: 1, sensors: 1 } } },
  reader: { name: 'E-Reader', plural: 'E-Reader', req: ['display', 'chip', 'battery', 'memory', 'storage', 'radio'], opt: ['ports', 'controls', 'speaker', 'sensors', 'cooling'],
    diag: [5.5, 13.5], ratio: 1.333, wh: [2, 30], ram: [1, 2, 4], stor: [16, 32, 64, 128, 256], w: [95, 240], h: [130, 320], d: [4, 11],
    ref: { perf: 10, life: 40, price: 190, ppi: 300, watt: 0.6, duty: 0.02, vol: 0.5, cool: 4, weight: 200 },
    weights: { perf: 4, ai: 1, display: 34, camera: 0, battery: 28, audio: 1, design: 14, software: 8, build: 6, connect: 4 }, units: 22, growth: 0.03, season: 0.6, assembly: 9, minutes: 0.9, work: 170, platform: 'none',
    def: { diag: 7, wh: 6.5, ram: 1, stor: 32, w: 128, h: 172, d: 7.4, corner: 10, edge: 0.5, tiers: { display: 1, chip: 0, battery: 1, memory: 0, storage: 0, radio: 0, ports: 0, controls: 0 } } },
  pad: { name: 'Gamecontroller', plural: 'Gamecontroller', req: ['chip', 'battery', 'radio', 'controls'], opt: ['speaker', 'mic', 'sensors', 'ports'],
    wh: [1, 14], ram: [0], stor: [0], w: [115, 190], h: [75, 135], d: [36, 75],
    ref: { perf: 4, life: 30, price: 75, ppi: 1, watt: 0.3, duty: 0.05, vol: 0.2, cool: 3, weight: 270 },
    weights: { perf: 6, ai: 0, display: 0, camera: 0, battery: 24, audio: 3, design: 26, software: 4, build: 20, connect: 17 }, units: 95, growth: 0.05, season: 0.6, assembly: 8, minutes: 0.9, work: 130, platform: 'none',
    def: { diag: 0, wh: 5, ram: 0, stor: 0, w: 156, h: 106, d: 58, corner: 20, edge: 0.8, tiers: { chip: 0, battery: 1, radio: 1, controls: 2, speaker: 0, ports: 0 } } },
  keys: { name: 'Tastatur', plural: 'Tastaturen', req: ['chip', 'battery', 'radio', 'controls'], opt: ['ports', 'sensors'],
    wh: [1, 40], ram: [0], stor: [0], w: [240, 480], h: [95, 190], d: [6, 42],
    ref: { perf: 4, life: 200, price: 110, ppi: 1, watt: 0.2, duty: 0.006, vol: 0.2, cool: 5, weight: 520 },
    weights: { perf: 2, ai: 0, display: 0, camera: 0, battery: 22, audio: 0, design: 34, software: 4, build: 26, connect: 12 }, units: 140, growth: 0.03, season: 0.4, assembly: 8, minutes: 0.8, work: 110, platform: 'none',
    def: { diag: 0, wh: 6, ram: 0, stor: 0, w: 300, h: 124, d: 13, corner: 9, edge: 0.5, tiers: { chip: 0, battery: 1, radio: 1, controls: 1, ports: 0 } } },
  mouse: { name: 'Maus', plural: 'Mäuse', req: ['chip', 'battery', 'radio', 'controls'], opt: ['sensors', 'ports'],
    wh: [0.4, 8], ram: [0], stor: [0], w: [48, 90], h: [85, 140], d: [18, 70],
    ref: { perf: 4, life: 100, price: 70, ppi: 1, watt: 0.2, duty: 0.005, vol: 0.3, cool: 5, weight: 95 },
    weights: { perf: 4, ai: 0, display: 0, camera: 0, battery: 24, audio: 0, design: 34, software: 4, build: 20, connect: 14 }, units: 160, growth: 0.02, season: 0.3, assembly: 5, minutes: 0.6, work: 90, platform: 'none',
    def: { diag: 0, wh: 2.2, ram: 0, stor: 0, w: 62, h: 114, d: 34, corner: 20, edge: 0.8, tiers: { chip: 0, battery: 1, radio: 1, controls: 1, sensors: 0 } } },
  pen: { name: 'Eingabestift', plural: 'Eingabestifte', req: ['chip', 'battery', 'radio'], opt: ['controls'],
    wh: [0.02, 0.8], ram: [0], stor: [0], w: [6, 15], h: [100, 185], d: [6, 15],
    ref: { perf: 3, life: 12, price: 95, ppi: 1, watt: 0.05, duty: 0.003, vol: 0.4, cool: 4.4, weight: 19 },
    weights: { perf: 4, ai: 0, display: 0, camera: 0, battery: 26, audio: 0, design: 34, software: 8, build: 12, connect: 16 }, units: 45, growth: 0.12, season: 0.4, assembly: 5, minutes: 0.5, work: 110, platform: 'none',
    def: { diag: 0, wh: 0.32, ram: 0, stor: 0, w: 9, h: 166, d: 9, corner: 4, edge: 0.6, tiers: { chip: 0, battery: 0, radio: 0 } } },
  home: { name: 'Smart-Home-Gerät', plural: 'Smart-Home-Geräte', req: ['chip', 'radio'], opt: ['sensors', 'camera', 'speaker', 'mic', 'battery', 'controls'],
    wh: [0, 40], ram: [0], stor: [0], w: [40, 320], h: [40, 420], d: [14, 320],
    ref: { perf: 6, life: 24, price: 90, ppi: 1, watt: 0.6, duty: 0.05, vol: 0.2, cool: 6, weight: 240 },
    weights: { perf: 4, ai: 10, display: 0, camera: 0, battery: 0, audio: 0, design: 38, software: 10, build: 14, connect: 24 }, units: 210, growth: 0.16, season: 0.4, assembly: 6, minutes: 0.6, work: 110, platform: 'none',
    def: { diag: 0, wh: 0, ram: 0, stor: 0, w: 130, h: 190, d: 130, corner: 20, edge: 0.7, tiers: { chip: 0, radio: 1, sensors: 0 } } },
};
export const CAT_KEYS = Object.keys(CATS) as Cat[];
export const PRODUCT_TIERS = ['Mini', 'Standard', 'Plus', 'Pro', 'Ultra', 'Eigene'];

export const MATERIALS: Record<string, { name: string; cost: number; design: number; strength: number; density: number; metal: number; rough: number; color?: string; tech?: string }> = {
  plastic: { name: 'Polycarbonat', cost: 1, design: 0, strength: 0.75, density: 1.2, metal: 0, rough: 0.45 },
  recycled: { name: 'Recycling-Aluminium', cost: 4, design: 10, strength: 0.95, density: 2.7, metal: 1, rough: 0.42 },
  aluminium: { name: 'Eloxiertes Aluminium', cost: 5, design: 12, strength: 1, density: 2.7, metal: 1, rough: 0.34 },
  steel: { name: 'Polierter Edelstahl', cost: 12, design: 18, strength: 1.15, density: 7.8, metal: 1, rough: 0.1 },
  glass: { name: 'Mattglas', cost: 7, design: 16, strength: 0.85, density: 2.5, metal: 0.1, rough: 0.28 },
  titanium: { name: 'Titan', cost: 24, design: 24, strength: 1.3, density: 4.5, metal: 1, rough: 0.38, tech: 'titanium' },
  ceramic: { name: 'Keramik', cost: 28, design: 27, strength: 1.2, density: 5.6, metal: 0.05, rough: 0.12, tech: 'ceramic' },
  carbon: { name: 'Kohlefaser', cost: 32, design: 22, strength: 1.35, density: 1.6, metal: 0.25, rough: 0.4, tech: 'ceramic', color: '#2b2d31' },
  walnut: { name: 'Nussbaum', cost: 14, design: 21, strength: 0.85, density: 0.7, metal: 0, rough: 0.55, color: '#6b4329' },
  oak: { name: 'Eiche', cost: 12, design: 19, strength: 0.9, density: 0.75, metal: 0, rough: 0.6, color: '#c49a66' },
  leather: { name: 'Leder', cost: 13, design: 20, strength: 0.75, density: 0.95, metal: 0, rough: 0.62, color: '#8a4f2c' },
  marble: { name: 'Marmor', cost: 22, design: 25, strength: 0.8, density: 2.7, metal: 0, rough: 0.16, color: '#efece6' },
  slate: { name: 'Schiefer', cost: 11, design: 18, strength: 0.8, density: 2.75, metal: 0, rough: 0.85, color: '#4a4f55' },
  concrete: { name: 'Feinbeton', cost: 6, design: 15, strength: 0.85, density: 2.3, metal: 0, rough: 0.92, color: '#a9a6a0' },
  cork: { name: 'Kork', cost: 5, design: 13, strength: 0.6, density: 0.25, metal: 0, rough: 0.9, color: '#b98a58' },
  gold: { name: 'Vergoldetes Metall', cost: 60, design: 24, strength: 1.05, density: 9, metal: 1, rough: 0.16, color: '#d9a94a' },
  copper: { name: 'Kupfer', cost: 9, design: 18, strength: 0.95, density: 8.9, metal: 1, rough: 0.24, color: '#c4764a' },
  fabric: { name: 'Technisches Gewebe', cost: 3, design: 9, strength: 0.8, density: 1, metal: 0, rough: 0.95 },
};
export const COLORS: Record<string, string> = { Graphit: '#33363a', Silber: '#d5d8da', Mitternacht: '#1c2736', Porzellan: '#efece6', Kupfer: '#b4694a', Moosgrün: '#4f6350', Gletscher: '#a9c3cf', Bordeaux: '#6d2233', Sand: '#c9b79a', Lavendel: '#a79fc2', Signalrot: '#c43a2b', Honig: '#d4a13c' };

/* ---------- Technologiebaum ---------- */
export interface Tech { id: string; name: string; branch: string; cost: number; req: string[]; text: string; year?: number }
export const BRANCHES: Record<string, string> = { chip: 'Chips', display: 'Display', camera: 'Optik', energy: 'Energie', radio: 'Funk und Sensorik', audio: 'Audio und Haptik', material: 'Material', software: 'Software und KI', production: 'Produktion', category: 'Produktfelder' };
const T = (id: string, name: string, branch: string, cost: number, req: string[], text: string): Tech => ({ id, name, branch, cost, req, text });
export const TECHS: Tech[] = [
  T('cat_speaker', 'Smart-Audio', 'category', 60, [], 'Schaltet Lautsprecher als Produktkategorie frei.'),
  T('cat_tablet', 'Großformat-Mobilgeräte', 'category', 90, [], 'Schaltet Tablets frei.'),
  T('cat_watch', 'Wearables', 'category', 130, [], 'Schaltet Smartwatches frei.'),
  T('cat_computer', 'Personal Computing', 'category', 200, [], 'Schaltet Laptops und All-in-One-Computer frei.'),
  T('cat_headset', 'Räumliches Rechnen', 'category', 480, ['cat_computer'], 'Schaltet VR- und AR-Brillen frei.'),
  T('arch2', 'Eigene Mikroarchitektur', 'chip', 180, [], 'Architektur-Generation 2, bis 16 CPU-Kerne und 4,2 GHz.'),
  T('node3', '3-nm-Fertigung', 'chip', 260, ['arch2'], 'Chips in 3 nm: kleiner, sparsamer, schneller.'),
  T('npu2', 'Neural Engine 2', 'chip', 220, ['arch2'], 'KI-Beschleuniger bis 90 TOPS.'),
  T('arch3', 'Breite Kerne', 'chip', 520, ['node3'], 'Architektur-Generation 3, bis 24 Kerne.'),
  T('node2', '2-nm-Fertigung', 'chip', 820, ['arch3'], 'Chips in 2 nm.'),
  T('npu3', 'Transformer-Beschleuniger', 'chip', 760, ['npu2', 'arch3'], 'Bis 200 TOPS für lokale Sprachmodelle.'),
  T('arch4', 'Chiplet-Design', 'chip', 1300, ['node2'], 'Architektur-Generation 4, bis 32 Kerne und 80 GPU-Kerne.'),
  T('node14', '1,4-nm-Fertigung', 'chip', 2200, ['arch4'], 'Chips in 1,4 nm.'),
  T('npu4', 'Neuromorphe Kerne', 'chip', 2400, ['npu3', 'arch4'], 'Bis 500 TOPS.'),
  T('arch5', 'Optische Interconnects', 'chip', 3600, ['node14'], 'Architektur-Generationen 5 und 6.'),
  T('node1', '1-nm-Fertigung', 'chip', 5200, ['arch5'], 'Die physikalische Grenze klassischer Transistoren.'),
  T('mem2', 'Schnelle Speicher', 'chip', 300, ['arch2'], 'LPDDR6, NVMe Gen5 und Thunderbolt 5.'),
  T('mem3', '3D-Stapelspeicher', 'chip', 1500, ['mem2', 'node2'], 'HBM auf dem Chip und NVMe Gen6.'),
  T('ltpo', 'LTPO-Ansteuerung', 'display', 200, [], 'Variable Bildrate, 2.600 nits, 560 ppi.'),
  T('tandem', 'Tandem-OLED', 'display', 620, ['ltpo'], 'Zwei Leuchtschichten, 4.000 nits, 240 Hz.'),
  T('microled', 'MicroLED-Massentransfer', 'display', 1900, ['tandem'], 'Anorganische LEDs ohne Einbrennen.'),
  T('lightfield', 'Lichtfeld-Display', 'display', 5000, ['microled'], 'Räumliche Bilder ohne Brille.'),
  T('compphoto', 'Computational Photography', 'camera', 180, [], 'KI-Bildverarbeitung bis Stufe 4.'),
  T('optics2', 'Periskop-Optik', 'camera', 320, [], 'Bis fünf Objektive, 1-Zoll-Sensor, 6× Zoom, 8K.'),
  T('compphoto2', 'Neuronale Bildsynthese', 'camera', 1100, ['compphoto', 'npu2'], 'KI-Bildverarbeitung bis Stufe 6.'),
  T('optics3', 'Metaoptik', 'camera', 1700, ['optics2'], 'Flache Nanolinsen, 12× Zoom, 240 fps.'),
  T('fastcharge', 'Hochstrom-Laden', 'energy', 160, [], 'Bis 150 W per Kabel und 50 W kabellos.'),
  T('sic', 'Silizium-Anoden', 'energy', 340, ['fastcharge'], '17 % mehr Energiedichte und 1.600 Zyklen.'),
  T('solid', 'Festkörperakku', 'energy', 2100, ['sic'], '57 % mehr Energiedichte und 4.000 Zyklen.'),
  T('vapor', 'Vapor Chamber', 'energy', 140, [], 'Flache Dampfkammer für dauerhafte Leistung.'),
  T('liquid', 'Flüssigmetall-Kühlung', 'energy', 900, ['vapor'], 'Geschlossener Kreislauf ohne Lüftergeräusch.'),
  T('radio2', 'Eigenes Modem', 'radio', 520, [], '5G Advanced, Wi-Fi 8 und Satellitenfunk.'),
  T('radio3', '6G-Forschung', 'radio', 2300, ['radio2'], 'Terahertz-Funk.'),
  T('depth', 'Tiefensensorik', 'radio', 260, [], '3D-Gesichtserkennung und LiDAR.'),
  T('health', 'Medizinische Sensorik', 'radio', 420, ['cat_watch'], 'EKG am Handgelenk.'),
  T('health2', 'Optische Blutzuckermessung', 'radio', 2600, ['health'], 'Messung ohne Nadel.'),
  T('xr', 'Blicksteuerung', 'radio', 520, ['cat_headset'], 'Eye-Tracking für Brillen.'),
  T('spatial', 'Raumklang', 'audio', 220, [], 'Bis 12 Treiber, Abstimmung Stufe 5.'),
  T('anc2', 'Adaptive Geräuschunterdrückung', 'audio', 240, [], 'Bis 10 Mikrofone, Stufe 5.'),
  T('haptics', 'Präzisionshaptik', 'audio', 160, [], 'Haptik bis Stufe 5.'),
  T('titanium', 'Titanbearbeitung', 'material', 260, [], 'Titan für Rahmen und Rückseiten.'),
  T('ceramic', 'Keramik und Kohlefaser', 'material', 700, ['titanium'], 'Hochfeste Premium-Materialien.'),
  T('green', 'Kreislauf-Fertigung', 'material', 480, [], 'Senkt Materialkosten um 5 % und stärkt das Ansehen.'),
  T('os_core', 'Eigener Systemkern', 'software', 150, [], 'Voraussetzung für eigene Betriebssysteme.'),
  T('ai1', 'Sprachassistent', 'software', 240, ['os_core'], 'KI-Assistent mit Sprachsteuerung.'),
  T('ai2', 'Lokale Sprachmodelle', 'software', 900, ['ai1', 'npu2'], 'Generative KI direkt auf dem Gerät.'),
  T('ai3', 'Agentensysteme', 'software', 2600, ['ai2', 'npu3'], 'Die KI erledigt mehrstufige Aufgaben selbst.'),
  T('eco', 'Ökosystem-Dienste', 'software', 260, ['os_core'], 'Cloud, Zwischenablage, Nachrichten und Geräteübergabe.'),
  T('robot', 'Robotik-Montage', 'production', 240, [], 'Fertigungslinien mit Industrierobotern.'),
  T('smart', 'Selbstoptimierende Fabrik', 'production', 1000, ['robot'], 'Linien mit KI-Steuerung, höchster Durchsatz.'),
  T('inspect', 'Optische KI-Prüfung', 'production', 380, ['robot'], 'Senkt die Fehlerquote um ein Drittel.'),
];
export const TECH: Record<string, Tech> = Object.fromEntries(TECHS.map(t => [t.id, t]));

/* ---------- Märkte ---------- */
export interface MarketDef { name: string; region: string; share: number; income: number; cur: string; fx: number; vat: number; tax: number; tariff: number; ship: number; entry: number; lang: string; likes: Partial<Scores>; wage: number }
export const MARKETS: Record<string, MarketDef> = {
  de: { name: 'Deutschland', region: 'Europa', share: 0.021, income: 1.15, cur: 'EUR', fx: 1, vat: 0.19, tax: 0.3, tariff: 0, ship: 2, entry: 0, lang: 'de', likes: { build: 1.3, battery: 1.1 }, wage: 3600 },
  fr: { name: 'Frankreich', region: 'Europa', share: 0.017, income: 1.02, cur: 'EUR', fx: 1, vat: 0.2, tax: 0.25, tariff: 0, ship: 3, entry: 350e3, lang: 'fr', likes: { design: 1.3 }, wage: 3300 },
  uk: { name: 'Großbritannien', region: 'Europa', share: 0.019, income: 1.1, cur: 'GBP', fx: 0.86, vat: 0.2, tax: 0.25, tariff: 0.02, ship: 4, entry: 400e3, lang: 'en', likes: { software: 1.1 }, wage: 3300 },
  eu: { name: 'Übriges Europa', region: 'Europa', share: 0.07, income: 0.85, cur: 'EUR', fx: 1, vat: 0.21, tax: 0.21, tariff: 0, ship: 4, entry: 700e3, lang: 'en', likes: {}, wage: 1900 },
  us: { name: 'USA', region: 'Nordamerika', share: 0.115, income: 1.35, cur: 'USD', fx: 1.09, vat: 0.07, tax: 0.25, tariff: 0.05, ship: 8, entry: 2.2e6, lang: 'en', likes: { ai: 1.25, software: 1.2 }, wage: 3900 },
  ca: { name: 'Kanada', region: 'Nordamerika', share: 0.014, income: 1.15, cur: 'CAD', fx: 1.48, vat: 0.13, tax: 0.26, tariff: 0.02, ship: 9, entry: 350e3, lang: 'en', likes: { build: 1.15 }, wage: 3300 },
  br: { name: 'Lateinamerika', region: 'Südamerika', share: 0.105, income: 0.5, cur: 'BRL', fx: 5.9, vat: 0.18, tax: 0.34, tariff: 0.16, ship: 14, entry: 800e3, lang: 'es', likes: { battery: 1.25, camera: 1.1 }, wage: 900 },
  cn: { name: 'China', region: 'Asien', share: 0.225, income: 0.78, cur: 'CNY', fx: 7.8, vat: 0.13, tax: 0.25, tariff: 0.08, ship: 11, entry: 3e6, lang: 'zh', likes: { camera: 1.2, perf: 1.15 }, wage: 1050 },
  jp: { name: 'Japan', region: 'Asien', share: 0.026, income: 1, cur: 'JPY', fx: 162, vat: 0.1, tax: 0.31, tariff: 0, ship: 11, entry: 700e3, lang: 'ja', likes: { design: 1.2, build: 1.25 }, wage: 2700 },
  kr: { name: 'Südkorea', region: 'Asien', share: 0.014, income: 1, cur: 'KRW', fx: 1480, vat: 0.1, tax: 0.24, tariff: 0, ship: 11, entry: 450e3, lang: 'en', likes: { display: 1.3 }, wage: 2500 },
  in: { name: 'Indien', region: 'Asien', share: 0.135, income: 0.4, cur: 'INR', fx: 91, vat: 0.18, tax: 0.25, tariff: 0.18, ship: 12, entry: 900e3, lang: 'en', likes: { battery: 1.3, perf: 1.1 }, wage: 420 },
  me: { name: 'Naher Osten', region: 'Asien', share: 0.05, income: 0.95, cur: 'AED', fx: 4, vat: 0.05, tax: 0.09, tariff: 0.05, ship: 9, entry: 500e3, lang: 'en', likes: { design: 1.3, camera: 1.1 }, wage: 1200 },
  af: { name: 'Afrika', region: 'Afrika', share: 0.09, income: 0.36, cur: 'ZAR', fx: 20, vat: 0.15, tax: 0.27, tariff: 0.12, ship: 14, entry: 500e3, lang: 'en', likes: { battery: 1.4 }, wage: 480 },
  au: { name: 'Australien', region: 'Ozeanien', share: 0.012, income: 1.2, cur: 'AUD', fx: 1.65, vat: 0.1, tax: 0.3, tariff: 0, ship: 14, entry: 350e3, lang: 'en', likes: { camera: 1.15 }, wage: 3700 },
};
export const MARKET_KEYS = Object.keys(MARKETS);
export const REGIONS = ['Europa', 'Nordamerika', 'Südamerika', 'Asien', 'Afrika', 'Ozeanien'];

/* ---------- Kundengruppen ---------- */
export interface Seg { name: string; share: number; mult: number; price: number; brand: number; w: Partial<Scores>; text: string }
export const SEGS: Record<string, Seg> = {
  budget: { name: 'Preisbewusste', share: 0.31, mult: 0.45, price: 2.7, brand: 0.7, w: { battery: 1.4, build: 1.2, camera: 0.9, design: 0.7, ai: 0.5 }, text: 'Achten zuerst auf den Preis, dann auf Akku und Haltbarkeit.' },
  main: { name: 'Breite Mitte', share: 0.33, mult: 0.95, price: 1.9, brand: 1.1, w: { camera: 1.15, software: 1.1 }, text: 'Wollen ein ausgewogenes Gerät mit guter Kamera.' },
  premium: { name: 'Premium-Käufer', share: 0.13, mult: 1.7, price: 0.95, brand: 1.7, w: { design: 1.7, build: 1.4, display: 1.15 }, text: 'Zahlen für Material, Design und Marke.' },
  tech: { name: 'Technik-Fans', share: 0.09, mult: 1.35, price: 1.35, brand: 0.6, w: { perf: 1.8, ai: 1.4, display: 1.2, design: 0.6 }, text: 'Vergleichen Benchmarks und kaufen früh.' },
  creative: { name: 'Kreative', share: 0.07, mult: 1.4, price: 1.25, brand: 1.1, w: { camera: 1.7, display: 1.5, audio: 1.4, perf: 1.1 }, text: 'Brauchen Kamera, Display und Ton auf Top-Niveau.' },
  business: { name: 'Geschäftskunden', share: 0.07, mult: 1.25, price: 1.2, brand: 1.2, w: { software: 1.6, battery: 1.4, connect: 1.6, build: 1.2, camera: 0.5 }, text: 'Erwarten Sicherheit, Laufzeit und Zuverlässigkeit.' },
};
export const SEG_KEYS = Object.keys(SEGS);

/* ---------- Unternehmen ---------- */
export const DEPTS: Record<Dept, { name: string; job: string; text: string; salary: number }> = {
  exec: { name: 'Geschäftsleitung', job: 'Strategie', text: 'Hebt Motivation und Leistung aller Abteilungen.', salary: 9500 },
  rnd: { name: 'Forschung und Entwicklung', job: 'Forschung', text: 'Erzeugt Forschungspunkte.', salary: 6400 },
  hw: { name: 'Hardwareentwicklung', job: 'Hardware', text: 'Entwickelt Bauteile und Produkte.', salary: 6000 },
  sw: { name: 'Softwareentwicklung', job: 'Software', text: 'Entwickelt Betriebssysteme, Dienste und Apps.', salary: 6100 },
  prod: { name: 'Produktion', job: 'Fertigungsleitung', text: 'Steigert Durchsatz und Maschinenzustand.', salary: 4600 },
  qc: { name: 'Qualitätskontrolle', job: 'Prüfung', text: 'Findet Fehler, bevor Kunden sie finden.', salary: 4500 },
  mkt: { name: 'Marketing', job: 'Kampagnen', text: 'Macht Werbung wirksamer.', salary: 4900 },
  sales: { name: 'Vertrieb', job: 'Verkauf', text: 'Erhöht die Reichweite in allen Märkten.', salary: 4800 },
  service: { name: 'Kundenservice', job: 'Betreuung', text: 'Bearbeitet Anfragen, Garantie und Reparaturen.', salary: 3500 },
  fin: { name: 'Finanzen', job: 'Controlling', text: 'Senkt Zinsen und Steuerlast.', salary: 5600 },
  hr: { name: 'Personalabteilung', job: 'Recruiting', text: 'Bringt bessere Bewerbungen und Zufriedenheit.', salary: 4400 },
  log: { name: 'Logistik', job: 'Versand', text: 'Erhöht die tägliche Versandkapazität.', salary: 3800 },
};
export const DEPT_KEYS = Object.keys(DEPTS) as Dept[];
export const LEVELS = ['Junior', 'Fachkraft', 'Senior', 'Leitend', 'Direktion'];
export const TRAITS: Record<string, { text: string; out: number; sat: number }> = {
  Perfektionist: { text: 'Arbeitet gründlich, aber etwas langsamer.', out: 0.97, sat: 0 }, Antreiber: { text: 'Sehr produktiv, belastet die eigene Zufriedenheit.', out: 1.18, sat: -6 },
  Teamplayer: { text: 'Hebt die Stimmung.', out: 1.02, sat: 8 }, Querdenker: { text: 'Hohe Leistung bei neuen Themen.', out: 1.12, sat: 0 }, Ruhepol: { text: 'Kündigt selten.', out: 1, sat: 12 },
  Einzelgänger: { text: 'Schwankende Zufriedenheit.', out: 1.04, sat: -5 }, Sprinter: { text: 'Schnell, aber wechselfreudig.', out: 1.14, sat: -10 }, Mentor: { text: 'Bringt andere voran.', out: 1.05, sat: 5 },
};
export const FIRST = ['Mira', 'Jonas', 'Aylin', 'Tomasz', 'Leila', 'Noah', 'Yuki', 'Priya', 'Mateo', 'Ingrid', 'Kofi', 'Chiara', 'Emre', 'Sofia', 'Liam', 'Hana', 'Viktor', 'Zoë', 'Omar', 'Freya', 'Dmitri', 'Amara', 'Lukas', 'Nadia', 'Rafael', 'Mei', 'Oskar', 'Selin', 'Elias', 'Ruth', 'Tariq', 'Greta', 'Hugo', 'Anouk', 'Bence', 'Clara', 'Idris', 'Maja', 'Paul', 'Rosa'];
export const LAST = ['Berger', 'Tanaka', 'Novak', 'Okafor', 'Silva', 'Lindqvist', 'Yılmaz', 'Weber', 'Rossi', 'Patel', 'Kowalski', 'Dubois', 'Hansen', 'Chen', 'Moreau', 'Schulz', 'Petrov', 'García', 'Nguyen', 'Haddad', 'Keller', 'Brandt', 'Mendes', 'Sato', 'Fischer', 'Adeyemi', 'Larsen', 'Vogel', 'Costa', 'Park'];

export const LINES: Record<string, { name: string; cap: number; price: number; workers: number; energy: number; defect: number; tech?: string }> = {
  manual: { name: 'Handmontage', cap: 60, price: 180e3, workers: 14, energy: 90, defect: 1.25 },
  semi: { name: 'Halbautomatik', cap: 280, price: 850e3, workers: 26, energy: 420, defect: 1 },
  robot: { name: 'Roboterlinie', cap: 1300, price: 4.2e6, workers: 30, energy: 1900, defect: 0.7, tech: 'robot' },
  smart: { name: 'KI-Smartline', cap: 6000, price: 19e6, workers: 36, energy: 7200, defect: 0.45, tech: 'smart' },
};
export const HALL_PRICE = 900e3; export const FACTORY_PRICE = 1.6e6; export const LINES_PER_HALL = 4;
export const CMS: Record<string, { name: string; markup: number; min: number; days: number; defect: number; cap: number; text: string }> = {
  kyoto: { name: 'Hayate Precision', markup: 0.3, min: 500, days: 24, defect: 0.7, cap: 40e3, text: 'Teuer, sehr sorgfältig, kleine Mengen möglich.' },
  shen: { name: 'Lianhe Electronics', markup: 0.15, min: 5000, days: 32, defect: 1, cap: 600e3, text: 'Großserie zu guten Preisen.' },
  viet: { name: 'Mekong Assembly', markup: 0.08, min: 20000, days: 45, defect: 1.4, cap: 2e6, text: 'Am günstigsten, längere Lieferzeit, mehr Fehler.' },
};
export const WAREHOUSE_COST = 24e3;
export const SHIP_LEVELS: Record<string, { name: string; cost: number; speed: number }> = { eco: { name: 'Seefracht', cost: 0.6, speed: 1.8 }, std: { name: 'Standard', cost: 1, speed: 1 }, express: { name: 'Express', cost: 2.4, speed: 0.45 } };

export const CHANNELS: Record<string, { name: string; reach: number; aware: number; hype: number; min: number; segs: Record<string, number>; text: string }> = {
  social: { name: 'Social Media', reach: 1.1, aware: 0.9, hype: 1.2, min: 500, segs: { tech: 1.2, creative: 1.3, main: 1.1 }, text: 'Günstige Reichweite bei jungen Zielgruppen.' },
  influencer: { name: 'Influencer', reach: 0.85, aware: 0.8, hype: 1.9, min: 2000, segs: { creative: 1.6, main: 1.2, premium: 1.1 }, text: 'Baut Vorfreude auf einzelne Produkte auf.' },
  search: { name: 'Suchmaschinen', reach: 0.8, aware: 0.45, hype: 1.5, min: 500, segs: { budget: 1.4, tech: 1.2, business: 1.2 }, text: 'Erreicht Menschen kurz vor dem Kauf.' },
  tv: { name: 'Fernsehen', reach: 1.35, aware: 1.5, hype: 0.7, min: 15000, segs: { main: 1.3, budget: 1.1 }, text: 'Teuer, macht die Marke breit bekannt.' },
  outdoor: { name: 'Außenwerbung', reach: 1, aware: 1.2, hype: 0.6, min: 5000, segs: { premium: 1.4, business: 1.2 }, text: 'Sichtbar in Innenstädten und Flughäfen.' },
  press: { name: 'Fachpresse', reach: 0.55, aware: 0.6, hype: 1.3, min: 1000, segs: { tech: 1.7, business: 1.4, creative: 1.2 }, text: 'Glaubwürdig bei Kennern.' },
};

/* ---------- Software ---------- */
export const PLATFORMS: Record<string, { name: string; ram: number; ref: string }> = { mobile: { name: 'Smartphone-System', ram: 0.9, ref: 'phone' }, tablet: { name: 'Tablet-System', ram: 1, ref: 'tablet' }, computer: { name: 'Computer-System', ram: 1.9, ref: 'laptop' }, watch: { name: 'Uhren-System', ram: 0.25, ref: 'watch' }, xr: { name: 'Brillen-System', ram: 1.7, ref: 'headset' }, audio: { name: 'Audio-Firmware', ram: 0, ref: 'headphones' } };
/** Arbeitsspeicher in GB, der dauerhaft belegt ist. Vorbild sind heutige Systeme; das Sprachmodell wird nur in Teilen geladen. */
export interface Feature { id: string; name: string; group: string; ram: number; drain: number; score: number; ai: number; bugs: number; work: number; tech?: string; not?: string[] }
const F = (id: string, name: string, group: string, work: number, score: number, ram: number, drain: number, bugs: number, ai = 0, tech?: string, not?: string[]): Feature => ({ id, name, group, work, score, ram, drain, bugs, ai, tech, not });
export const FEATURES: Feature[] = [
  F('home', 'Startbildschirm', 'Oberfläche', 30, 7, 0.09, 0.4, 3, 0, undefined, ['audio']), F('widgets', 'Widgets', 'Oberfläche', 25, 5, 0.06, 1, 3, 0, undefined, ['audio']), F('control', 'Kontrollzentrum', 'Oberfläche', 18, 4, 0.02, 0.2, 2, 0, undefined, ['audio']),
  F('motion', 'Flüssige Animationen', 'Oberfläche', 24, 5, 0.05, 1.4, 3, 0, undefined, ['audio']), F('dark', 'Dunkler Modus', 'Oberfläche', 10, 2, 0, -1.5, 1, 0, undefined, ['audio']), F('multitask', 'Mehrere Fenster', 'Oberfläche', 34, 6, 0.15, 1.5, 5, 0, undefined, ['audio', 'watch']),
  F('secure', 'Sicherer Startvorgang', 'Sicherheit', 26, 5, 0.01, 0.1, 1), F('sandbox', 'App-Isolierung', 'Sicherheit', 28, 5, 0.04, 0.3, 2, 0, undefined, ['audio']), F('privacy', 'Datenschutz-Zentrale', 'Sicherheit', 18, 4, 0.01, 0.1, 1), F('find', 'Gerätesuche', 'Sicherheit', 16, 4, 0.01, 0.6, 2),
  F('power', 'Energieverwaltung', 'System', 28, 5, 0.01, -9, 3), F('notify', 'Intelligente Mitteilungen', 'System', 16, 3, 0.02, 0.5, 2, 1, undefined, ['audio']), F('camera', 'Pro-Kamera-App', 'System', 30, 5, 0.08, 0.6, 3, 0, undefined, ['audio', 'watch']), F('health', 'Gesundheits-App', 'System', 26, 4, 0.03, 0.8, 2, 0, undefined, ['audio', 'computer']), F('eq', 'Adaptiver Klang', 'System', 16, 5, 0.01, 0.6, 1),
  F('assist', 'KI-Assistent mit Sprachsteuerung', 'KI', 50, 7, 0.12, 2, 5, 22, 'ai1'), F('photoai', 'KI-Bild- und Videobearbeitung', 'KI', 40, 5, 0.15, 1, 4, 14, 'ai1', ['audio', 'watch']), F('diag', 'Selbstdiagnose', 'KI', 24, 4, 0.02, 0.3, -4, 6, 'ai1'), F('habits', 'Vorausschauende Vorschläge', 'KI', 28, 4, 0.04, -2, 3, 10, 'ai1'),
  F('llm', 'Lokales Sprachmodell', 'KI', 90, 8, 0.7, 4, 7, 32, 'ai2', ['audio', 'watch']), F('translate', 'Live-Übersetzung', 'KI', 44, 6, 0.12, 1.5, 4, 14, 'ai2'), F('agent', 'KI-Agent', 'KI', 140, 11, 0.2, 4, 9, 45, 'ai3', ['audio', 'watch']),
];
export const FEATURE: Record<string, Feature> = Object.fromEntries(FEATURES.map(f => [f.id, f]));
export const SERVICES: Record<string, { name: string; work: number; server: number; fee: number; text: string }> = {
  cloud: { name: 'Cloud-Speicher', work: 60, server: 0.05, fee: 0.42, text: 'Fotos und Dateien überall. Bringt monatliche Abo-Einnahmen.' }, sync: { name: 'Datei-Synchronisation', work: 45, server: 0.02, fee: 0, text: 'Dokumente auf allen Geräten gleich.' },
  clip: { name: 'Gemeinsame Zwischenablage', work: 25, server: 0.005, fee: 0, text: 'Kopieren am Telefon, einfügen am Computer.' }, msg: { name: 'Nachrichten', work: 55, server: 0.02, fee: 0, text: 'Verschlüsselte Chats zwischen allen Geräten.' }, call: { name: 'Telefonie', work: 50, server: 0.03, fee: 0, text: 'Anrufe auf jedem Gerät annehmen.' },
  home: { name: 'Smart Home', work: 60, server: 0.02, fee: 0.05, text: 'Licht, Heizung und Lautsprecher steuern.' }, handoff: { name: 'Nahtloser Gerätewechsel', work: 50, server: 0.01, fee: 0, text: 'Arbeit am nächsten Gerät fortsetzen.' },
};

/* ---------- Store ---------- */
export interface FurnDef { name: string; w: number; d: number; slots: number; price: number; appeal: number; wall?: boolean; text: string; cats?: Cat[] }
export const FURN: Record<string, FurnDef> = {
  table: { name: 'Eichentisch', w: 2.6, d: 1.2, slots: 4, price: 9000, appeal: 3, text: 'Vier Geräte zum Ausprobieren.' }, hero: { name: 'Hero-Podest', w: 1.8, d: 1.8, slots: 1, price: 26000, appeal: 9, text: 'Bühne für ein Produkt, mit drehender Großansicht.' },
  shelf: { name: 'Produktwand', w: 3, d: 0.5, slots: 6, price: 15000, appeal: 5, wall: true, text: 'Beleuchtete Wand mit sechs Plätzen.' }, vitrine: { name: 'Glasvitrine', w: 1, d: 1, slots: 1, price: 14000, appeal: 6, text: 'Für Sondereditionen.' },
  screen: { name: 'Videowand', w: 4, d: 0.3, slots: 1, price: 48000, appeal: 12, wall: true, text: 'Zeigt das zugewiesene Produkt in Bewegung.' }, counter: { name: 'Kasse und Service', w: 3, d: 0.9, slots: 0, price: 12000, appeal: 2, text: 'Ohne Kasse kein Verkauf im Store.' },
  bench: { name: 'Sitzbank', w: 2, d: 0.6, slots: 0, price: 3200, appeal: 2, text: 'Verlängert die Verweildauer.' }, tree: { name: 'Olivenbaum', w: 1.2, d: 1.2, slots: 0, price: 5500, appeal: 5, text: 'Bringt Leben in den Raum.' }, plant: { name: 'Pflanzkübel', w: 0.7, d: 0.7, slots: 0, price: 1400, appeal: 2, text: 'Kleines Grün.' },
  lamp: { name: 'Lichtskulptur', w: 1, d: 1, slots: 0, price: 11000, appeal: 6, text: 'Schwebende Leuchtringe.' }, xrbay: { name: 'Erlebnisbereich', w: 3, d: 3, slots: 2, price: 38000, appeal: 9, text: 'Freifläche zum Testen von Brillen und Audio.' }, window: { name: 'Schaufenster', w: 3, d: 0.9, slots: 3, price: 18000, appeal: 7, text: 'Drei Podeste direkt an der Glasfront, von draußen zu sehen.' }, demo: { name: 'Vorführtisch', w: 2.2, d: 1.1, slots: 1, price: 22000, appeal: 8, text: 'Zerlegt dein Gerät langsam in seine Schichten und setzt es wieder zusammen.' }, custom: { name: 'Eigenes Möbel', w: 1.8, d: 0.9, slots: 2, price: 9000, appeal: 4, text: 'Form, Größe, Material und Plätze bestimmst du.' },
  partition: { name: 'Glas-Trennwand', w: 3, d: 0.15, slots: 0, price: 6500, appeal: 3, text: 'Teilt Räume ab, ohne Licht zu nehmen.' },
};
export const FLOOR_MATS: Record<string, { name: string; color: string; rough: number; price: number }> = { terrazzo: { name: 'Terrazzo', color: '#cfcac2', rough: 0.28, price: 0 }, oak: { name: 'Eichendielen', color: '#b08d64', rough: 0.45, price: 18000 }, marble: { name: 'Marmor', color: '#e9e8e6', rough: 0.12, price: 60000 }, slate: { name: 'Schiefer', color: '#3b3f42', rough: 0.3, price: 35000 } };
export const WALL_MATS: Record<string, { name: string; color: string; price: number }> = { plaster: { name: 'Kalkputz', color: '#ece9e3', price: 0 }, concrete: { name: 'Sichtbeton', color: '#a7a6a2', price: 15000 }, walnut: { name: 'Nussbaum', color: '#6f5644', price: 40000 }, stone: { name: 'Sandstein', color: '#cdbb9d', price: 45000 } };
export const LIGHTS: Record<string, { name: string; appeal: number }> = { day: { name: 'Tageslicht', appeal: 4 }, warm: { name: 'Abendwärme', appeal: 6 }, gallery: { name: 'Galerie', appeal: 7 }, launch: { name: 'Launch-Nacht', appeal: 8 } };
export const STORE_SIZES = [{ w: 18, d: 14, price: 0, rent: 14e3 }, { w: 24, d: 18, price: 450e3, rent: 26e3 }, { w: 30, d: 22, price: 1.3e6, rent: 48e3 }, { w: 38, d: 28, price: 3.5e6, rent: 90e3 }];
export const FLOOR_PRICE = 900e3;

export const LEDGER: Record<string, { name: string; pnl: boolean; cash: boolean; sign: 1 | -1 }> = {
  umsatz: { name: 'Geräteverkauf', pnl: true, cash: true, sign: 1 }, store: { name: 'Flagship-Store', pnl: true, cash: true, sign: 1 }, dienste: { name: 'Dienste und Apps', pnl: true, cash: true, sign: 1 }, sonstig: { name: 'Sonstige Erträge', pnl: true, cash: true, sign: 1 },
  waren: { name: 'Wareneinsatz', pnl: true, cash: false, sign: -1 }, personal: { name: 'Personal', pnl: true, cash: true, sign: -1 }, abteilung: { name: 'Abteilungsbudgets', pnl: true, cash: true, sign: -1 }, forschung: { name: 'Forschung', pnl: true, cash: true, sign: -1 }, entwicklung: { name: 'Entwicklung', pnl: true, cash: true, sign: -1 },
  marketing: { name: 'Marketing', pnl: true, cash: true, sign: -1 }, fabrik: { name: 'Fabrikbetrieb', pnl: true, cash: true, sign: -1 }, lager: { name: 'Lager und Versand', pnl: true, cash: true, sign: -1 }, miete: { name: 'Mieten und Verwaltung', pnl: true, cash: true, sign: -1 }, service: { name: 'Service und Garantie', pnl: true, cash: true, sign: -1 }, server: { name: 'Server', pnl: true, cash: true, sign: -1 }, zinsen: { name: 'Zinsen', pnl: true, cash: true, sign: -1 }, steuern: { name: 'Steuern', pnl: true, cash: true, sign: -1 }, markt: { name: 'Markteintritt', pnl: true, cash: true, sign: -1 }, afa: { name: 'Abschreibungen', pnl: true, cash: false, sign: -1 },
  produktion: { name: 'Produktion (Lageraufbau)', pnl: false, cash: true, sign: -1 }, invest: { name: 'Investitionen', pnl: false, cash: true, sign: -1 }, kapital: { name: 'Kredite und Kapital', pnl: false, cash: true, sign: 1 },
};
export const AUTO_AREAS: Record<string, { name: string; text: string }> = {
  prod: { name: 'Produktion', text: 'Passt Zielbestände an die Nachfrage an und wartet Maschinen.' }, price: { name: 'Preise', text: 'Reagiert mit Rabatten auf Überbestand und mit Preisen auf Engpässe.' }, research: { name: 'Forschung', text: 'Wählt das nächste sinnvolle Projekt.' }, hr: { name: 'Personal', text: 'Besetzt Engpässe und verhindert Kündigungen.' },
  marketing: { name: 'Marketing', text: 'Startet Kampagnen für Neuheiten und stoppt schwache.' }, service: { name: 'Kundenservice', text: 'Bearbeitet Tickets und hält Ersatzteile vor.' }, software: { name: 'Software', text: 'Veröffentlicht Fehlerbehebungen.' }, finance: { name: 'Finanzen', text: 'Sichert Liquidität und tilgt teure Kredite.' }, log: { name: 'Logistik', text: 'Hält Bauteilpuffer und richtet Regionallager ein.' },
};
export const CONTENT_LIMIT = { people: 420, visits: 60, shipments: 240, notes: 120 };
