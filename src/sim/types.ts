/** Zentrales Datenmodell. Alles hier ist reines JSON und damit direkt speicherbar. */
export type Cat = 'phone' | 'tablet' | 'laptop' | 'desktop' | 'mini' | 'studio' | 'watch' | 'headset' | 'headphones' | 'speaker' | 'accessory' | 'server' | 'holo' | 'monitor' | 'tower' | 'tracker' | 'ring' | 'fold' | 'glasses' | 'console' | 'tv' | 'drone' | 'robot' | 'cam' | 'reader' | 'pad' | 'keys' | 'mouse' | 'pen' | 'home';
export type BayType = 'gpu' | 'cpu' | 'npu' | 'ram' | 'ssd' | 'net' | 'power' | 'cool';
/** Ein Einschub im Server. id: eigener Chip, n: Menge */
export interface Bay { t: BayType; n: number; id?: string }
export interface Holo { what: string; /** Gespiegeltes Gerät, Tracking-Kamera und Smart-Ring */ link?: string; eye?: string; ring?: string; pid?: string; text?: string; color: string; size: number; lumen: number; pts: number; spin: number }
export type Kind = 'chip' | 'display' | 'camera' | 'battery' | 'memory' | 'storage' | 'cooling' | 'speaker' | 'mic' | 'radio' | 'sensors' | 'ports' | 'controls';
export type Dim = 'perf' | 'ai' | 'display' | 'camera' | 'battery' | 'audio' | 'design' | 'software' | 'build' | 'connect';
export type Dept = 'exec' | 'rnd' | 'hw' | 'sw' | 'prod' | 'qc' | 'mkt' | 'sales' | 'service' | 'fin' | 'hr' | 'log';
export type Param = number | string | boolean;
export type Params = Record<string, Param>;
export type Scores = Record<Dim, number>;

export interface ComponentDesign {
  id: string; name: string; kind: Kind; params: Params; origin: 'supplier' | 'own';
  status: 'dev' | 'ready'; work: number; done: number; day: number; tier?: number; plan?: ChipPlan;
}
/** Ein Strich auf dem Gerät. p: x, y, Druck im Wechsel, bezogen auf die längste Seite. */
export interface Stroke { t: 'pen' | 'marker' | 'spray' | 'erase'; c: string; w: number; s: 0 | 1; p: number[] }
/** Gravur, Logo oder Schrift auf dem Gehäuse. x, y, s als Anteil der Zeichenfläche, b = 1 ist die Rückseite */
export interface Mark { id: string; k: 'text' | 'logo'; t: string; f: string; x: number; y: number; s: number; r: number; b: 0 | 1; m: 'cut' | 'metal' | 'print' | 'glow'; c: string }
/** Chip-Grundriss in Millimetern. Leitungen sind Punktlisten x, y. */
export interface ChipBlock { t: string; x: number; y: number; w: number; h: number; /** Selbst gewählte Zahl der Kerne oder TOPS */ n?: number }
export interface ChipPlan { w: number; h: number; blocks: ChipBlock[]; wires: number[][]; /** Zusätzliche Siliziumschichten auf dem Chip, von unten nach oben */ layers?: LayerType[]; /** So viele gleiche Chips sind im Gehäuse verbunden */ dies?: number }
export type LayerType = 'c' | 'n' | 'g' | 'm';
export interface XY { x: number; y: number }
/** Ein Zubehörteil: Bauart, Material, Farbe, Prägung und Extra */
export interface WearItem { kind: string; mat: string; color: string; text?: string; plus?: boolean }
export interface Wear { case?: WearItem; band?: WearItem; stand?: WearItem; bag?: WearItem }
/** KI eines Geräts: eingeschaltete Funktionen, Name und Art des Assistenten, Ort der Berechnung */
export interface AiSpec { on: string[]; name?: string; tone?: string; where?: 'device' | 'mix' | 'cloud' }
/** Selbst gebautes Extra. x und y von -0,5 bis 0,5 von vorn gesehen, b: 1 hinten, s: Größe zur kürzeren Seite, v: Text auf dem Display */
export interface OwnExtra { id: string; k: string; n: string; t?: string; v?: string; x: number; y: number; b: 0 | 1; s: number; r: number; c: string; up?: Dim }
export interface ProductSpec {
  ai?: AiSpec; own?: OwnExtra[];
  /** Eigenes Zubehör zum Gerät */ wear?: Wear;
  cat: Cat; tier: string; parts: Partial<Record<Kind, string>>;
  diag: number; ratio: number; wh: number; ram: number; stor: number; storOptions: number[];
  w: number; h: number; d: number; corner: number; edge: number; /** Innendurchmesser eines Rings in mm */ finger?: number; /** Gewicht gegenüber der normalen Bauweise, 1 ist normal */ heft?: number;
  frame: string; back: string; colors: string[]; /** Eigene Farben einzelner Teile */ tint?: { frame?: string; back?: string; cam?: string; btn?: string }; /** Fühlbares Muster */ skin?: { pat: string; size: number; depth: number; on: 'back' | 'all' }; fade?: { c: [string, string, string]; dir: string; on: 'back' | 'all' }; marks?: Mark[]; /** false: Standard-Logo ausblenden */ emblem?: boolean;
  cam: { x: number; y: number; style: string; /** Größe der Objektive, Abstand, Hauptobjektiv, jeweils als Faktor */ s?: number; gap?: number; big?: number; flash?: boolean; /** Drehung der ganzen Kamera in Grad, Rundung der Insel 0 bis 1, eigene Farbe der Linsenringe */ rot?: number; soft?: number; ring?: string; /** Bauart „free“: Lage und Größe jeder Linse, zuletzt das Blitzlicht */ at?: [number, number][]; sizes?: number[] }; notch: string; /** Frontkamera: Anzahl, seitliche Lage (-1 bis 1), Breite, Höhe und Abstand zum oberen Displayrand in mm */ front?: { n?: number; x?: number; w?: number; h?: number; y?: number }; portSide: string;
  layout: Partial<Record<Kind, XY>>; build: number; ip: number; osId: string; strap?: string; /** Bauform innerhalb einer Geräteart, zum Beispiel rund oder eckig */ form?: string; /** Öffnungswinkel eines Falt-Handys in Grad, 180 ist ganz offen */ angle?: number; /** Sichtbare Kühlung auf der Rückseite */ vent?: boolean; /** Einschübe eines Servers, null ist frei */ bays?: (Bay | null)[]; holo?: Holo; /** Standfuß eines Displays und Abstand zum Tisch in mm */ stand?: 'foot' | 'arm' | 'wall'; lift?: number; /** Front, Tragegriffe und Rollen eines Profi-Computers */ grill?: 'dots' | 'slats' | 'glass'; grips?: boolean; wheels?: boolean; /** Display läuft über alle Kanten, fall: wie weit es an der Seite hinunterreicht */ wrap?: 'waterfall'; fall?: number; /** Besondere Ausstattung */ gear?: string[]; /** Zusätzliche gleiche Bauteile, zum Beispiel ein zweiter Akku */ more?: Partial<Record<Kind, number>>; /** Zusätzlicher Chip neben dem Hauptchip */ chip2?: string; art?: Stroke[]; /** Selbst gezeichneter Umriss, x und y im Wechsel von -0,5 bis 0,5 */ outline?: number[]; /** Eckenform und Kantenform; ohne Angabe weich gerundet */ cstyle?: 'round' | 'soft' | 'chamfer' | 'sharp'; estyle?: 'round' | 'chamfer' | 'flat'; /** Kantenmaß in mm */ bevel?: number; /** Eckenmaße einzeln: oben links, oben rechts, unten rechts, unten links */ corners?: number[]; /** Kamerahöhe in mm */ bump?: number;
}
export type ProductStatus = 'draft' | 'dev' | 'ready' | 'announced' | 'live' | 'retired';
export interface Review { day: number; name: string; stars: number; text: string; market: string }
/** fx: Bild auf der Leinwand, view: was das Display zeigt, bars: Vergleichsbalken */
export interface Scene { title: string; text: string; shot: string; sec: number; fx?: string; view?: string; bars?: { l: string; v: number; t: string }[] }
export interface Film { scenes: Scene[]; music: string; mood: string }
export interface Product {
  id: string; name: string; model: string; line: string; gen: number; desc: string; special: boolean; limit: number;
  spec: ProductSpec; status: ProductStatus; price: number; prices: Record<string, number>;
  work: number; done: number; testing: number; createdDay: number; readyDay: number; releaseDay: number;
  hype: number; preorders: Record<string, number>; waitlist: Record<string, number>;
  sold: number; soldBy: Record<string, number>; revenue: number; soldDays: number[];
  returns: number; defect: number; rating: number; ratings: number; reviews: Review[];
  active: number; favorite: boolean; parent?: string; discount: number; /** Vorstellung als Film */ film?: Film; pack?: Pack; /** false: nimmt nicht am Verbund teil */ link?: boolean;
}
export interface Employee {
  id: string; name: string; dept: Dept; skill: number; exp: number; salary: number; sat: number; hours: number;
  level: number; trait: string; talent: string; hired: number; lead: boolean; training: number; perf: number;
}
export interface Applicant extends Employee { interviewed: boolean; expires: number; ask: number }
export interface DeptState { budget: number; target: number }
export interface Line { id: string; name: string; type: string; condition: number; productId: string | null; targetStock: number; retool: number; made: number; today: number; on: boolean }
export interface Factory { id: string; name: string; market: string; halls: number; lines: Line[]; workers: number; qc: number; maint: number; wage: number; ready: number; made: number; scrap: number; spend: number; auto: boolean }
export interface CmOrder { id: string; cm: string; productId: string; qty: number; eta: number; unit: number }
export interface Shipment { id: string; day: number; productId: string; market: string; qty: number; eta: number; state: 'queue' | 'transit' | 'done'; own?: boolean }
export interface Loan { id: string; amount: number; left: number; rate: number; monthly: number; day: number }
export interface MonthRow { m: number; label: string; by: Record<string, number>; revenue: number; profit: number; cash: number; value: number; units: number; share: number }
export interface Ticket { id: string; day: number; kind: 'defekt' | 'rueckgabe' | 'beschwerde' | 'beratung' | 'bestellung'; name: string; productId: string; text: string; market: string; warranty: boolean }
export interface Campaign { id: string; name: string; channel: string; productId: string | null; segs: string[]; markets: string[]; daily: number; start: number; end: number; spent: number; reach: number; sales: number; creative: number; aware: number }
export interface Shop { market: string; name: string; size: number; open: number; sales: number; revenue: number }
export interface CompProduct { id: string; cat: Cat; name: string; gen: number; tier: string; price: number; cost: number; scores: Scores; day: number; sold: number; soldDays: number }
export interface Competitor {
  id: string; name: string; color: string; strategy: string; cash: number; brand: number; tech: Partial<Record<Cat, number>>;
  focus: Dim; products: CompProduct[]; markets: string[]; alive: boolean; mktBudget: number; rndShare: number;
  revenue30: number; profit30: number; log: { day: number; text: string }[]; staff: number; acc: { rev: number; cost: number }; gens: Record<string, number>;
}
export interface OsVersion {
  id: string; ver: string; features: string[]; channel: 'beta' | 'stable'; status: 'dev' | 'live' | 'old';
  work: number; done: number; bugs: number; found: number; day: number; kind: 'major' | 'minor' | 'patch'; note: string; design?: OsDesign
}
/** Verpackung */
export interface Pack { kind: string; color: string; inner: string; ink: string; print: string; finish: string; line: string; extras: string[] }
/** Zifferblatt der Uhr */
export interface WatchFace { kind: string; /** kleine Anzeigen */ comps?: string[]; color?: string; hand?: string; bg?: string; ticks?: string; sec?: boolean }
export interface OsDesign { face?: WatchFace; accent: string; wall: string; icon: string; grid: number; font: number; glass: number; anim: string; widgets: string[]; controls: string[]; dark: boolean;
  /** Eigene Farben, Muster und Zeichnung des Hintergrunds */ bg?: [string, string, string]; style?: string; ink?: Ink[];
  /** Aussehen der Symbole und der Uhr */ look?: string; size?: number; names?: boolean; clock?: string; round?: number; dock?: number;
  /** Reihenfolge, ausgeblendete und angepasste Apps */ order?: string[]; hide?: string[]; own?: Record<string, { n?: string; c?: string; g?: number; /** selbst gezeichnetes Symbol */ ink?: Ink[] }>; mem?: string;
  folders?: { id: string; n: string; a: string[] }[]; /** Öffnen von Apps */ trans?: string;
  /** Schriftart, Statusleiste, Widgets, Leiste unten */ type?: string; bar?: { clock?: string; pct?: boolean; net?: string; off?: boolean }; wsize?: Record<string, string>; wcol?: string; wclear?: number; dockst?: string; flow?: string; /** Hintergrund weichzeichnen, abdunkeln */ blur?: number; dim?: number; shadow?: number; note?: string; helper?: string;
  lock?: { pos?: string; clock?: string; size?: number; msg?: string; news?: boolean; wall?: string; color?: string }; boot?: { kind?: string; text?: string; color?: string; tone?: string } }
/** Strich auf dem Hintergrund, Punkte von 0 bis 1 */
export interface Ink { c: string; w: number; p: number[] }
export interface OperatingSystem { id: string; name: string; platform: string; design: OsDesign; versions: OsVersion[]; live: string | null; crashes: number; security: number; privacy: number; /** Vorstellung der Software */ film?: Film }
/** Angetippte Aktion einer App. if: Wert, Vergleich, Gegenwert */
export interface AppStep { do: string; a?: string; b?: string; if?: [string, string, string] }
export interface AppPage { id: string; n: string; g: number }
export interface AppLook { r?: number; gap?: number; font?: string; nav?: 'none' }
/** w: 2 = halbe, 3 = drittel Breite, z: Größe, al: Ausrichtung, act: was beim Antippen passiert, show: nur dann sichtbar */
export interface AppBlock { id: string; type: string; label: string; value: string; page?: string; w?: number; z?: number; al?: string; c?: string; bg?: string; act?: AppStep[]; show?: [string, string, string]; min?: number; max?: number; step?: number }
export interface AppDef { id: string; name: string; icon: string; color: string; ver: number; blocks: AppBlock[]; script: string; status: 'draft' | 'dev' | 'live'; work: number; done: number; users: number; rating: number; price: number; dirty: boolean; bg?: string; pages?: AppPage[]; look?: AppLook; start?: AppStep[]; /** jede Sekunde */ tick?: AppStep[]; /** Eingaben auf dem Gerät behalten */ keep?: boolean }
export interface CustomResearch { id: string; name: string; branch: string; ambition: number; budget: number; work: number; done: number; day: number }
export interface Patent { id: string; name: string; branch: string; dim: Dim | 'cost' | 'defect'; value: number; day: number }
export interface Person {
  id: number; name: string; seg: string; market: string; income: number; w: Partial<Scores>; price: number; brand: number; fav: string | null;
  owned: { p: string; day: number; sat: number }[]; visits: number; look: number; age: number; mood: number;
}
export interface Visit { id: number; hour: number; person: number; name: string; look: number; look2: number; path: string[]; decision: 'kauf' | 'beratung' | 'nein' | 'warteliste'; productId: string | null; reason: string; pending: boolean; budget: number; wants: Dim }
export interface FurnOwn { shape?: string; w?: number; d?: number; h?: number; n?: number; mat?: string; color?: string; glow?: boolean }
export interface Furniture { /** eigene Form, Maße und Material */ own?: FurnOwn; id: string; type: string; x: number; z: number; rot: number; floor: number; products: (string | null)[] }
export interface StoreState {
  name: string; floors: number; size: number; furniture: Furniture[]; mats: { floor: string; wall: string; accent: string }; light: string; /** Tageszeit draußen, Dekoration und Text am Schaufenster */ time?: string; deco?: string; slogan?: string;
  open: [number, number]; staff: number; visitsToday: number; buysToday: number; visits: Visit[]; hist: { v: number; b: number; r: number }[]; seq: number; revToday: number;
}
export interface GameEvent { id: string; key: string; title: string; text: string; from: number; to: number; demand?: number; cat?: Cat; kind?: Kind; kindPrice?: number; market?: string; ship?: number; dim?: Dim }
export interface Note { id: number; day: number; level: 'info' | 'good' | 'warn' | 'bad'; area: string; text: string; read: boolean }
export interface Bundle { id: string; name: string; items: string[]; pct: number; on: boolean; sold: number }
export interface ShopOrder { id: string; day: number; productId: string; color: string; stor: number; price: number; status: 'bezahlt' | 'versandt' | 'geliefert' | 'retour' | 'vorbestellt' }
export type AutoMode = 'off' | 'suggest' | 'auto';

export interface GameState {
  v: number; id: string; company: string; founder: string; logo: string; color: string; seed: number; rng: number;
  /** Geld: 0 aus, 1 nur einnehmen, 2 einnehmen und ausgeben. Fehlt der Wert, gilt 2. */ money?: 0 | 1 | 2; /** Größen ohne realistische Grenzen */ wild?: boolean; /** Selbst gezeichnetes Firmenlogo */ mark?: Ink[]; earned?: number;
  hour: number; speed: number; paused: boolean; difficulty: string; nextId: number;
  cash: number; assets: number; invValue: number; ledger: Record<string, number>; months: MonthRow[]; cashDays: number[]; revDays: number[];
  loans: Loan[]; equity: number; taxLoss: number; quarterProfit: number; overdraftDays: number; bankrupt: boolean;
  tech: string[]; research: { active: string | null; done: number; queue: string[] }; custom: CustomResearch[]; patents: Patent[]; branch: Record<string, number>;
  components: ComponentDesign[]; products: Product[]; stock: Record<string, number>; unitCost: Record<string, number>;
  staff: Employee[]; applicants: Applicant[]; depts: Record<Dept, DeptState>;
  factories: Factory[]; cm: CmOrder[]; supply: Record<Kind, { price: number; avail: number; buffer: number }>; bufferDays: number;
  shipments: Shipment[]; warehouses: string[]; shipLevel: string;
  markets: Record<string, { open: boolean; aware: number; local: boolean; fx: number; rep: number; units: number; revenue: number }>;
  shops: Shop[]; comps: Competitor[]; econ: { idx: number; phase: string; until: number; growth: number }; trends: Partial<Scores>;
  events: GameEvent[]; campaigns: Campaign[]; rep: number; shares: Partial<Record<Cat, { me: number; by: Record<string, number>; units: number }>>; shareHist: number[];
  /** Selbst gespeicherte Stile für Betriebssysteme */ styles?: { id: string; name: string; d: Partial<OsDesign> }[]; os: OperatingSystem[]; services: Record<string, number>; serviceDev: { id: string; work: number; done: number } | null; apps: AppDef[]; thirdApps: number;
  tickets: Ticket[]; backlog: number; ticketStats: { solved: number; wait: number; sat: number }; policy: { warranty: number; goodwill: number }; spares: number;
  people: Person[]; store: StoreState; bundles: Bundle[]; myOrders: ShopOrder[]; wish: string[];
  auto: Record<string, AutoMode>; notes: Note[]; keynotes: { day: number; productId: string; score: number }[]; feedback: Record<string, Partial<Scores>>;
  stats: { units: number; revenue: number; customers: number; day0: number };
}
