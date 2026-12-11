import './style.css';
import Lenis from 'lenis';
import { clamp, easeOut, reducedMotion, seg } from './util';
import { CHAPTERS, RANGES, TOTAL, type ChapterId } from './world/timeline';
import type { Engine } from './world/engine';

/* ------------------------------------------------------------------
   Scroll → progresso global (g) e progresso de cada capítulo (ch)
------------------------------------------------------------------- */
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll(s)] as T[];
const RM = reducedMotion();
const DEBUG = new URLSearchParams(location.search).has('debug');

const track = $('.track');
document.documentElement.style.setProperty('--total', String(TOTAL));
const ch = Object.fromEntries(CHAPTERS.map((c) => [c.id, 0])) as Record<ChapterId, number>;
let g = 0;

function trackLen() { return Math.max(1, track.offsetHeight - innerHeight); }
function measure() {
  g = clamp(scrollY / trackLen());
  for (const c of CHAPTERS) { const [a, b] = RANGES[c.id]; ch[c.id] = clamp((g - a) / (b - a)); }
}

const lenis = RM ? null : new Lenis({ lerp: 0.085, wheelMultiplier: 0.85 });

/** Navegação: leva ao início de um capítulo (um pouco adiante, já com o texto visível) */
function go(id: ChapterId) {
  const [a, b] = RANGES[id];
  const y = (a + (b - a) * 0.12) * trackLen();
  if (lenis) lenis.scrollTo(y, { duration: 2.2 }); else scrollTo(0, y);
}
$$<HTMLAnchorElement>('[data-go]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); go(a.dataset.go as ChapterId); }));
$$<HTMLAnchorElement>('a[href="#contato"]').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  if (lenis) lenis.scrollTo('#contato', { duration: 2.4 }); else $('#contato').scrollIntoView();
}));

/* ------------------------------------------------------------------
   Painéis de texto: cada um tem uma janela [in, out] dentro do seu capítulo
------------------------------------------------------------------- */
const panels = $$('.panel').map((el) => ({ el, id: el.dataset.ch as ChapterId, a: +el.dataset.in!, b: +el.dataset.out! }));
const flash = $('.flash');
const svcItems = $$('.svc li'), svcN = $('.svc-n');
const termCode = $('.term-code');
const layers = $$('.layer');
const lapseN = $('.lapse-n'), lapseName = $('.lapse-name'), lapseDesc = $('.lapse-desc');
const lapseTicks = $$('.lapse-ticks li');
const kpis = $$('.kpi');
const spark = $<SVGElement>('.spark');
const deployLog = $$('.deploy-log span');
const hud = $('.hud'), hudStage = $('.hud-stage'), hudVer = $('.hud-ver'), hudCommit = $('.hud-commit'), hudBar = $('.hud-bar i');
const debug = $('.debug');
if (DEBUG) debug.hidden = false;

const LAPSE = [
  ['Rabisco', 'A ideia no papel: o que a pessoa precisa fazer, em três traços.'],
  ['Wireframe', 'Estrutura e hierarquia, sem cor para distrair. Testável no mesmo dia.'],
  ['Interface', 'Marca, tipografia e componentes do sistema aplicados à tela.'],
  ['Produto com dados', 'Conteúdo real, estados e números: a tela decide junto com a pessoa.'],
  ['Evoluído com IA', 'Um assistente resolve a tarefa em uma frase. Menos telas, mais resultado.'],
];

const CODE: [string, string][] = [
  ['c', '// agenda.ts — do protótipo ao produto\n'],
  ['k', 'export async function '], ['', 'reservar'], ['', '(slot: '], ['k', 'Slot'], ['', ') {\n'],
  ['', '  '], ['k', 'const '], ['', 'ok = '], ['k', 'await '], ['', 'api.post('], ['s', "'/reservas'"], ['', ', slot);\n'],
  ['', '  track('], ['s', "'reserva_confirmada'"], ['', ');\n'],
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
  let left = chars, html = '';
  for (const [cls, txt] of CODE) {
    if (left <= 0) break;
    const part = txt.slice(0, left); left -= part.length;
    const safe = part.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    html += cls ? `<span class="${cls}">${safe}</span>` : safe;
  }
  termCode.innerHTML = html;
}

const fmt = (n: number, dec: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
let lastLapse = -1, lastSvc = -1;

function updateHTML() {
  for (const p of panels) {
    const v = ch[p.id];
    const inn = p.a < 0 ? 1 : seg(v, p.a, p.a + 0.06);
    const out = p.b > 1 ? 1 : 1 - seg(v, p.b - 0.06, p.b);
    const o = inn * out;
    p.el.style.opacity = o.toFixed(3);
    p.el.style.visibility = o > 0.01 ? 'visible' : 'hidden';
    p.el.style.transform = `translateY(${(1 - inn) * 24 - (1 - out) * 24}px)`;
  }

  // vitrine: qual serviço está em foco
  const svc = Math.min(3, Math.floor(ch.showcase * 4.25));
  if (svc !== lastSvc) { lastSvc = svc; svcItems.forEach((li, i) => li.classList.toggle('on', i === svc)); svcN.textContent = `${svc + 1}/4`; }

  // flash no mergulho pela tela do monólito
  const fl = ch.build > 0 ? 1 - seg(ch.build, 0, 0.07) : seg(ch.monolith, 0.9, 1);
  flash.style.opacity = String(fl * (RM ? 0.3 : 0.9));

  renderCode(Math.round(seg(ch.build, 0.15, 0.9) * CODE_LEN));

  // time-lapse
  const f = clamp(ch.lapse * 5 - 0.5, 0, 4);
  layers.forEach((el, i) => { el.style.opacity = String(i === 0 ? 1 : seg(f, i - 0.65, i - 0.35)); });
  const cur = Math.round(f);
  if (cur !== lastLapse) {
    lastLapse = cur;
    lapseN.textContent = `${cur + 1}/5`; lapseName.textContent = LAPSE[cur][0]; lapseDesc.textContent = LAPSE[cur][1];
  }
  lapseTicks.forEach((li, i) => li.style.setProperty('--f', String(clamp(f - i + 1))));

  // sala de controle
  const k = easeOut(seg(ch.control, 0.45, 0.85));
  kpis.forEach((el) => {
    const to = +el.dataset.to!, dec = +el.dataset.dec!;
    el.textContent = (to > 0 && k > 0 ? '+' : '') + fmt(to * k, dec) + (el.dataset.suf || '');
  });
  spark.style.setProperty('--draw', seg(ch.control, 0.42, 0.9).toFixed(3));

  deployLog.forEach((s, i) => s.classList.toggle('on', ch.deploy > 0.6 + i * 0.08));

  // HUD
  hudVer.textContent = g >= 0.999 ? 'v1.0' : `v0.${Math.max(1, Math.floor(g * 10))}`;
  hudCommit.textContent = '#' + String(Math.round(1 + g * 247)).padStart(3, '0');
  hudBar.style.transform = `scaleX(${g})`;
  const c = CHAPTERS.find((c) => g < RANGES[c.id][1]) ?? CHAPTERS[CHAPTERS.length - 1];
  hudStage.textContent = c.name;
  const pastTrack = scrollY > trackLen() + innerHeight * 0.3;
  hud.style.opacity = pastTrack ? '0' : '1';
}

/* ------------------------------------------------------------------
   WebGL sob demanda (o texto aparece antes)
------------------------------------------------------------------- */
let gl: Engine | null = null;
let sceneReady = false;
function signalSceneReady() {
  if (sceneReady) return;
  sceneReady = true;
  window.dispatchEvent(new Event('uxdriven:scene-ready'));
}
const mouse = { x: 0, y: 0 };
addEventListener('pointermove', (e) => { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = -(e.clientY / innerHeight) * 2 + 1; }, { passive: true });
let needsResize = false;
addEventListener('resize', () => { needsResize = true; });

const t0 = performance.now();
function frame(now: number) {
  lenis?.raf(now);
  measure();
  updateHTML();
  // depois da trilha (contato), o canvas fica coberto: não desenha
  if (gl && scrollY < trackLen() + innerHeight) {
    if (needsResize) { gl.resize(); needsResize = false; }
    const r = gl.frame(RM ? 0 : (now - t0) / 1000, g, ch, mouse);
    signalSceneReady();
    if (DEBUG) debug.textContent = `g ${g.toFixed(4)}\n${CHAPTERS.map((c) => `${c.id.padEnd(9)} ${ch[c.id].toFixed(3)}`).join('\n')}\ncam ${r.pos.x.toFixed(1)}, ${r.pos.y.toFixed(1)}, ${r.pos.z.toFixed(1)}`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

const fontsReady = Promise.race([
  Promise.all([
    document.fonts.load('700 100px "Space Grotesk"'), document.fonts.load('500 40px "Space Grotesk"'),
    document.fonts.load('600 25px Manrope'), document.fonts.load('500 15px "DM Mono"'),
  ]),
  new Promise((r) => setTimeout(r, 2500)),
]);
fontsReady
  .then(() => import('./world/engine'))
  .then(({ createEngine }) => { gl = createEngine(RM); if (!gl) { document.documentElement.classList.add('no-gl'); signalSceneReady(); } })
  .catch((err) => { console.error(err); document.documentElement.classList.add('no-gl'); signalSceneReady(); });

/* ------------------------------------------------------------------
   Formulário (no site final: Formspree, Resend ou CRM)
------------------------------------------------------------------- */
const form = $<HTMLFormElement>('.brief');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const status = $('.form-status', form);
  const data = new FormData(form);
  if (!String(data.get('nome')).trim() || !/^\S+@\S+\.\S+$/.test(String(data.get('email')))) {
    status.textContent = 'Preencha nome e um e-mail válido.'; return;
  }
  const brief = ['NOVO BRIEFING — UXDRIVEN', '', 'Nome / empresa: ' + String(data.get('nome') || '').trim(), 'E-mail: ' + String(data.get('email') || '').trim(), 'Projeto: ' + String(data.get('tipo') || ''), '', 'Desafio:', String(data.get('msg') || '').trim()].join('\n');
  const send = $('.brief-send', form);
  const wa = $<HTMLAnchorElement>('[data-send-whatsapp]', form);
  const email = $<HTMLAnchorElement>('[data-send-email]', form);
  wa.href = 'https://wa.me/5581996505291?text=' + encodeURIComponent(brief);
  email.href = 'mailto:vitor.lucianetti@gmail.com?subject=' + encodeURIComponent('Solicitação de orçamento — UXDriven') + '&body=' + encodeURIComponent(brief);
  send.hidden = false;
  status.textContent = 'Briefing pronto. Escolha o canal e confirme o envio no aplicativo.';
  wa.focus();
});

form.addEventListener('input', () => {
  $('.brief-send', form).hidden = true;
  $('.form-status', form).textContent = '';
});
