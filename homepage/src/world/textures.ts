import * as THREE from 'three';

export function canvasTex(cv: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}

/** Tela do app conceito "Nova" (agendamento). k: 0 = wireframe, 1 = interface. */
export function drawApp(ctx: CanvasRenderingContext2D, W: number, H: number, k: number) {
  const s = W / 480; // tudo desenhado para 480 de largura
  ctx.save(); ctx.scale(s, s);
  const w = 480, h = H / s;
  ctx.clearRect(0, 0, w, h);
  ctx.save(); rr(ctx, 0, 0, w, h, 54); ctx.clip();
  ctx.fillStyle = '#e9ebe8'; ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = k; ctx.fillStyle = '#f6f7f2'; ctx.fillRect(0, 0, w, h);
  const x = 34, cw = w - 68;
  ctx.globalAlpha = 1 - k;
  ctx.fillStyle = '#c4c8c4';
  rr(ctx, x, 110, cw * .4, 18, 6); ctx.fill(); rr(ctx, x, 142, cw * .75, 36, 8); ctx.fill();
  ctx.setLineDash([10, 8]); ctx.strokeStyle = '#9da29d'; ctx.lineWidth = 3;
  ctx.fillStyle = '#d4d7d3'; rr(ctx, x, 210, cw, 300, 18); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c4c8c4';
  for (let i = 0; i < 3; i++) { rr(ctx, x + i * (cw / 3), 540, cw / 3 - 10, 44, 22); ctx.fill(); }
  ctx.fillStyle = '#d4d7d3'; rr(ctx, x, h - 130, cw, 72, 36); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
  ctx.globalAlpha = k;
  ctx.fillStyle = '#6a716d'; ctx.font = '500 22px Manrope, Arial'; ctx.fillText('Olá, Marina', x, 126);
  ctx.fillStyle = '#0b0d0c'; ctx.font = '500 44px "Space Grotesk", Arial'; ctx.fillText('Agende sua', x, 178); ctx.fillText('consulta', x, 224);
  ['12', '13', '14', '15', '16'].forEach((d, i) => {
    const bx = x + i * (cw / 5), bw = cw / 5 - 10;
    ctx.fillStyle = i === 2 ? '#0b0d0c' : '#e7e9e3'; rr(ctx, bx, 270, bw, 96, 18); ctx.fill();
    ctx.fillStyle = i === 2 ? '#d7ff5f' : '#0b0d0c'; ctx.font = '700 28px Manrope, Arial'; ctx.textAlign = 'center';
    ctx.fillText(d, bx + bw / 2, 330); ctx.textAlign = 'left';
  });
  ['09:00', '14:30', '16:00'].forEach((t, i) => {
    const bx = x + i * (cw / 3), bw = cw / 3 - 10;
    ctx.fillStyle = i === 1 ? '#0b0d0c' : '#ffffff'; rr(ctx, bx, 400, bw, 56, 28); ctx.fill();
    ctx.strokeStyle = '#d5d8d2'; ctx.lineWidth = 2; if (i !== 1) ctx.stroke();
    ctx.fillStyle = i === 1 ? '#d7ff5f' : '#0b0d0c'; ctx.font = '500 22px "DM Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillText(t, bx + bw / 2, 436); ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#6a716d'; ctx.font = '500 20px Manrope, Arial'; ctx.fillText('Dra. Helena Prado · Clínica geral', x, 500);
  ctx.fillStyle = '#e9ecdf'; rr(ctx, x, 530, cw, 220, 22); ctx.fill();
  [.4, .7, .55, .9, .35, .65].forEach((v, i) => {
    ctx.fillStyle = i === 3 ? '#8bb51a' : '#0b0d0c';
    const bw = (cw - 40) / 6; rr(ctx, x + 24 + i * bw, 730 - 180 * v, bw - 12, 180 * v, 6); ctx.fill();
  });
  ctx.fillStyle = '#0b0d0c'; rr(ctx, x, h - 130, cw, 72, 36); ctx.fill();
  ctx.fillStyle = '#d7ff5f'; ctx.font = '700 24px Manrope, Arial'; ctx.textAlign = 'center';
  ctx.fillText('Confirmar horário', w / 2, h - 86); ctx.textAlign = 'left';
  ctx.restore(); ctx.restore(); ctx.globalAlpha = 1;
}

export function appTexture(width = 480, k = 1) {
  const cv = document.createElement('canvas'); cv.width = width; cv.height = Math.round(width * 3.94 / 1.84);
  drawApp(cv.getContext('2d')!, cv.width, cv.height, k);
  return { cv, tex: canvasTex(cv) };
}

/** Landing page dentro do browser 3D da vitrine. */
export function siteTexture() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 640;
  const c = cv.getContext('2d')!;
  const g = c.createLinearGradient(0, 0, 1024, 640); g.addColorStop(0, '#3b33b8'); g.addColorStop(1, '#8c81fb');
  c.fillStyle = g; c.fillRect(0, 0, 1024, 640);
  c.fillStyle = 'rgba(255,255,255,.85)'; c.font = '500 18px "DM Mono", monospace'; c.fillText('NOVA · CLÍNICAS', 60, 70);
  c.fillText('Planos   Médicos   Entrar', 700, 70);
  c.fillStyle = '#fff'; c.font = '500 96px "Space Grotesk", Arial'; c.fillText('Consulta em', 60, 250); c.fillText('30 segundos.', 60, 350);
  c.fillStyle = '#d7ff5f'; c.beginPath(); c.roundRect(60, 410, 250, 64, 32); c.fill();
  c.fillStyle = '#0b0d06'; c.font = '700 24px Manrope, Arial'; c.fillText('Agendar agora ↗', 92, 450);
  c.fillStyle = '#fa997d'; c.beginPath(); c.arc(820, 380, 150, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#d7ff5f'; c.beginPath(); c.roundRect(700, 420, 230, 150, 24); c.fill();
  c.fillStyle = '#0b0d06'; c.font = '500 22px "DM Mono", monospace'; c.fillText('+38% reservas*', 720, 470);
  c.font = '14px "DM Mono", monospace'; c.fillText('*conceito ilustrativo', 720, 545);
  return canvasTex(cv);
}

/** Rótulo em pílula (sprite) */
export function pill(text: string, dot = '#d7ff5f') {
  const cv = document.createElement('canvas'); cv.width = 320; cv.height = 96;
  const c = cv.getContext('2d')!;
  c.fillStyle = 'rgba(21,25,27,.92)'; c.beginPath(); c.roundRect(4, 4, 312, 88, 44); c.fill();
  c.strokeStyle = 'rgba(240,243,234,.25)'; c.lineWidth = 2; c.stroke();
  c.fillStyle = dot; c.beginPath(); c.arc(46, 48, 9, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#f0f3ea'; c.font = '500 38px "Space Grotesk", Arial'; c.textBaseline = 'middle'; c.fillText(text, 72, 50);
  return canvasTex(cv);
}

/** Textura de faixas para a esteira */
export function beltTexture() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#16191b'; c.fillRect(0, 0, 256, 64);
  c.fillStyle = '#20252a'; for (let x = 0; x < 256; x += 32) c.fillRect(x, 0, 16, 64);
  c.fillStyle = 'rgba(215,255,95,.35)'; c.fillRect(0, 2, 256, 2); c.fillRect(0, 60, 256, 2);
  const t = canvasTex(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 1);
  return t;
}
