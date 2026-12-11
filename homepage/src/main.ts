import './style.css';
import Lenis from 'lenis';
import { clamp, easeOut, lerp, reducedMotion, seg } from './util';
import type { Engine } from './gl/engine';

/* ------------------------------------------------------------------
   Motor de scroll: cada .stage tem uma área "presa" (sticky).
   p = progresso dentro da cena (0→1); w = presença na tela (0→1).
------------------------------------------------------------------- */
export type StageId = 'noise' | 'discover' | 'design' | 'build' | 'lapse' | 'evolve' | 'deploy';
export interface Stage { id: StageId; el: HTMLElement; name: string; p: number; w: number }

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll(s)] as T[];

const stages: Stage[] = $$('.stage').map((el) => ({ id: el.dataset.stage as StageId, el, name: el.dataset.name || '', p: 0, w: 0 }));
const S = Object.fromEntries(stages.map((s) => [s.id, s])) as Record<StageId, Stage>;
const RM = reducedMotion();

function measureStages() {
  const vh = innerHeight;
  for (const s of stages) {
    const r = s.el.getBoundingClientRect();
    s.p = clamp(-r.top / Math.max(1, r.height - vh));
    s.w = Math.min(clamp((vh - r.top) / vh), clamp(r.bottom / vh));
    s.el.style.setProperty('--p', s.p.toFixed(4));
  }
}

/* ------------------------------------------------------------------
   Scroll suave (desligado com prefers-reduced-motion)
------------------------------------------------------------------- */
const lenis = RM ? null : new Lenis({ lerp: 0.09, wheelMultiplier: 0.9 });
$$<HTMLAnchorElement>('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const id = a.getAttribute('href')!; const target = id === '#topo' ? 0 : $(id);
  if (target === null) return;
  e.preventDefault();
  if (lenis) lenis.scrollTo(target as HTMLElement | number, { offset: 0, duration: 1.6 });
  else if (target === 0) scrollTo(0, 0); else (target as HTMLElement).scrollIntoView();
}));

/* ------------------------------------------------------------------
   Camadas HTML que reagem ao scroll
------------------------------------------------------------------- */
const hero = $('.hero'), manifesto = $('.manifesto');
const beltTrack = $('.belt-track');
const flash = $('.flash');
const buildCopy = $('.s-build .copy');
const termCode = $('.term-code');
const layers = $$('.layer');
const lapseN = $('.lapse-n'), lapseName = $('.lapse-name'), lapseDesc = $('.lapse-desc');
const lapseTicks = $$('.lapse-ticks li');
const kpis = $$('.kpi');
const spark = $<SVGElement>('.spark');
const deployLog = $$('.deploy-log span');
const releaseShowcase = $('.release-showcase');
const hud = $('.hud'), hudStage = $('.hud-stage'), hudVer = $('.hud-ver'), hudCommit = $('.hud-commit'), hudBar = $('.hud-bar i');

const LAPSE = [
  ['Rabisco', 'A ideia no papel: o que a pessoa precisa fazer, em três traços.'],
  ['Wireframe', 'Estrutura e hierarquia, sem cor para distrair. Testável no mesmo dia.'],
  ['Interface', 'Marca, tipografia e componentes do sistema aplicados à tela.'],
  ['Produto com dados', 'Conteúdo real, estados e números: a tela decide junto com a pessoa.'],
  ['Evoluído com IA', 'Um assistente resolve a tarefa em uma frase. Menos telas, mais resultado.'],
];

// código do terminal com marcação de sintaxe: [classe, texto]
const CODE: [string, string][] = [
  ['c', '// agenda.ts — do protótipo ao produto\n'],
  ['k', 'export async function '], ['', 'reservar'], ['', '(slot: '], ['k', 'Slot'], ['', ') {\n'],
  ['', '  '], ['k', 'const '], ['', 'ok = '], ['k', 'await '], ['', 'api.post('], ['s', "'/reservas'"], ['', ', slot);\n'],
  ['', '  track('], ['s', "'reserva_confirmada'"], ['', ', { ms: '], ['n', 'performance.now()'], ['', ' });\n'],
  ['', '  '], ['k', 'return '], ['', 'ok ? ui.toast('], ['s', "'Reservado ✓'"], ['', ') : ui.retry();\n'],
  ['', '}\n\n'],
  ['c', '// agente conectado via MCP\n'],
  ['', 'agent.tool('], ['s', "'buscar_horarios'"], ['', ', agenda.livres);\n'],
  ['', 'deploy({ preview: '], ['n', 'true'], ['', ' });'],
];
const CODE_LEN = CODE.reduce((n, [, t]) => n + t.length, 0);
let lastChars = -1;
function renderCode(chars: number) {
  if (chars === lastChars) return;
  lastChars = chars;
  let left = chars; let html = '';
  for (const [cls, txt] of CODE) {
    if (left <= 0) break;
    const part = txt.slice(0, left); left -= part.length;
    const safe = part.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    html += cls ? `<span class="${cls}">${safe}</span>` : safe;
  }
  termCode.innerHTML = html;
}

const fmt = (n: number, dec: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
let lastLapse = -1;

function updateHTML() {
  // 00 · ruído → manifesto
  const n = S.noise.p;
  const h = seg(n, 0.04, 0.26);
  hero.style.opacity = String(1 - h);
  hero.style.transform = `translateY(${-h * 40}px)`;
  hero.style.visibility = h >= 1 ? 'hidden' : 'visible';
  hero.inert = h >= 1;
  const m = seg(n, 0.62, 0.8);
  manifesto.style.opacity = String(m);
  manifesto.style.visibility = m <= 0 ? 'hidden' : 'visible';
  manifesto.style.transform = `translateY(${(1 - m) * 30}px)`;

  // 02 · esteira de artefatos (tela dividida)
  const d = S.design.p;
  const start = innerWidth * 0.3, end = -(beltTrack.scrollWidth - innerWidth * 0.75);
  beltTrack.style.transform = `translate3d(${lerp(start, end, d)}px,0,0)`;

  // 03 · mergulho + terminal
  const b = S.build.p;
  const fl = clamp(1 - Math.abs(b - 0.27) / 0.06);
  flash.style.opacity = String(fl * (RM ? 0.25 : 0.85));
  const cv = seg(b, 0.27, 0.36);
  buildCopy.style.opacity = String(cv);
  buildCopy.style.transform = `translateY(${(1 - cv) * 30}px)`;
  renderCode(Math.round(seg(b, 0.34, 0.95) * CODE_LEN));

  // 04 · time-lapse (5 estados da mesma tela)
  const f = clamp(S.lapse.p * 5 - 0.5, 0, 4);
  layers.forEach((el, i) => {
    // o estado de baixo fica sempre opaco; os de cima entram por crossfade
    const o = i === 0 ? 1 : seg(f, i - 0.65, i - 0.35);
    el.style.opacity = String(o);
  });
  const cur = Math.round(f);
  if (cur !== lastLapse) {
    lastLapse = cur;
    lapseN.textContent = `${cur + 1}/5`;
    lapseName.textContent = LAPSE[cur][0];
    lapseDesc.textContent = LAPSE[cur][1];
  }
  lapseTicks.forEach((li, i) => li.style.setProperty('--f', String(clamp(f - i + 1))));

  // 05 · KPIs e gráfico
  const e = S.evolve.p;
  const k = easeOut(seg(e, 0.15, 0.6));
  kpis.forEach((el) => {
    const to = +el.dataset.to!; const dec = +el.dataset.dec!;
    el.textContent = (to > 0 && k > 0 ? '+' : '') + fmt(to * k, dec) + (el.dataset.suf || '');
  });
  spark.style.setProperty('--draw', seg(e, 0.1, 0.7).toFixed(3));

  // 06 · deploy
  const release = RM ? 1 : easeOut(seg(S.deploy.p, 0.30, 0.70));
  releaseShowcase.style.setProperty('--release', release.toFixed(4));
  releaseShowcase.classList.toggle('is-live', release > 0.98 && S.deploy.w > 0.5);
  deployLog.forEach((s, i) => s.classList.toggle('on', S.deploy.p > 0.15 + i * 0.12));

  // HUD: o contador de dias da VIGA vira o build do produto
  const total = S.deploy.el.offsetTop + S.deploy.el.offsetHeight - innerHeight;
  const g = clamp(scrollY / Math.max(1, total));
  hudVer.textContent = g >= 0.999 ? 'online' : `v0.${Math.max(1, Math.floor(g * 10))}`;
  hudCommit.textContent = '#' + String(Math.round(1 + g * 247)).padStart(3, '0');
  hudBar.style.transform = `scaleX(${g})`;
  let best = stages[0];
  for (const s of stages) if (s.w > best.w) best = s;
  hudStage.textContent = best.name;
  hud.style.opacity = best.w > 0.3 ? '1' : '0';
}

/* ------------------------------------------------------------------
   WebGL: carregado sob demanda (import dinâmico) para não atrasar o
   primeiro texto na tela. Sem WebGL, a página continua completa.
------------------------------------------------------------------- */
let gl: Engine | null = null;
const mouseN = { x: 0, y: 0 };
addEventListener('pointermove', (e) => {
  mouseN.x = (e.clientX / innerWidth) * 2 - 1;
  mouseN.y = -(e.clientY / innerHeight) * 2 + 1;
}, { passive: true });

/* ------------------------------------------------------------------
   Loop
------------------------------------------------------------------- */
let needsResize = false;
addEventListener('resize', () => { needsResize = true; });

const t0 = performance.now();
function frame(now: number) {
  lenis?.raf(now);
  measureStages();
  updateHTML();
  if (gl) {
    if (needsResize) { gl.resize(); needsResize = false; }
    gl.frame(RM ? 0 : (now - t0) / 1000, mouseN);
  }
  requestAnimationFrame(frame);
}

/* ------------------------------------------------------------------
   Formulário (no site final, ligar a um endpoint: Formspree, Resend, CRM…)
------------------------------------------------------------------- */
const form = $<HTMLFormElement>('.brief');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const status = $('.form-status', form);
  const data = new FormData(form);
  if (!String(data.get('nome')).trim() || !/^\S+@\S+\.\S+$/.test(String(data.get('email')))) {
    status.textContent = 'Preencha nome e um e-mail válido.';
    return;
  }
  status.textContent = 'Briefing pronto. Neste preview nada é enviado; no site final ele vai direto para o seu e-mail.';
});

/* ------------------------------------------------------------------
   Início: o HTML já está na tela; o WebGL entra quando as fontes carregam
   (as texturas e as partículas usam as fontes da marca).
------------------------------------------------------------------- */
requestAnimationFrame(frame);
const fontsReady = Promise.race([
  Promise.all([
    document.fonts.load('700 100px "Space Grotesk"'),
    document.fonts.load('500 40px "Space Grotesk"'),
    document.fonts.load('600 25px Manrope'),
    document.fonts.load('500 15px "DM Mono"'),
  ]),
  new Promise((r) => setTimeout(r, 2500)),
]);
fontsReady
  .then(() => import('./gl/engine'))
  .then(({ createEngine }) => { gl = createEngine(S, RM); if (!gl) document.documentElement.classList.add('no-gl'); })
  .catch(() => document.documentElement.classList.add('no-gl'));
