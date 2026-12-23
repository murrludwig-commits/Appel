import '@fontsource-variable/schibsted-grotesk/index.css';
import './ui/style.css';
import { options, render, type VNode } from 'preact';
import { useErrorBoundary } from 'preact/hooks';
import { app, installErrorLog, useApp } from './app/store.ts';
import { Shell } from './ui/Shell.tsx';
import { Start } from './ui/Start.tsx';
import { login } from './ui/pages/system.tsx';

/* Preact 11 ergänzt bei Zahlen in style kein „px“ mehr. Das geschieht hier einmal für alle Elemente. */
const UNITLESS = /^(-|aspect|flex(Grow|Shrink|$)|fontWeight|grid(Row|Column|Area)|lineHeight|opacity|order|zIndex|zoom|tabSize)/, prev = options.vnode;
options.vnode = (v: VNode) => { const st = typeof v.type === 'string' ? (v.props as { style?: unknown }).style : null; if (st && typeof st === 'object') { const o: Record<string, unknown> = {}; for (const [k, x] of Object.entries(st)) o[k] = typeof x === 'number' && x !== 0 && !UNITLESS.test(k) ? `${x}px` : x; (v.props as { style?: unknown }).style = o; } prev?.(v); };

function Root() {
  const a = useApp(), [err, reset] = useErrorBoundary(e => { console.error(e); if (a.game) a.game.paused = true; });
  return <>{err ? <div class="over"><div class="modal"><h2>Diese Ansicht ist abgestürzt</h2><p>Dein Spielstand ist sicher, die Zeit wurde angehalten. {String((err as Error).message ?? err)}</p><button type="button" class="btn p" onClick={() => { a.page = 'dashboard'; a.arg = ''; reset(); }}>Zur Übersicht</button></div></div> : a.game ? <Shell /> : <Start />}<div class="toasts" role="status" aria-live="polite">{a.toasts.map(t => <div key={t.id} class={'toast ' + (t.ok ? '' : 'no')}>{t.text}</div>)}</div></>;
}
installErrorLog(); app.theme(); app.start(); const el = document.getElementById('app')!; el.textContent = ''; render(<Root />, el); void login();
/* Zugriff für automatische Browsertests, nur mit #test in der Adresse. */
if (location.hash === '#test') (window as unknown as { app: typeof app }).app = app;
