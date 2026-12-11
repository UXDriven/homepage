import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { easeIn, easeInOut, lerp } from '../util';
import type { View } from './view';

/**
 * Cenas 02 e 03. Um celular 3D cuja tela passa de wireframe a interface conforme o scroll (02).
 * Em 03 a câmera "mergulha" pela tela — o equivalente ao container da VIGA.
 */

const SW = 1.84, SH = 3.94;

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}

export class Phone {
  group = new THREE.Group();
  private cv = document.createElement('canvas');
  private ctx: CanvasRenderingContext2D;
  private tex: THREE.CanvasTexture;
  private lastK = -1;

  constructor() {
    this.cv.width = 480; this.cv.height = Math.round(480 * SH / SW);
    this.ctx = this.cv.getContext('2d')!;
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    const body = new THREE.Mesh(
      new RoundedBoxGeometry(2.04, 4.14, 0.24, 6, 0.3),
      new THREE.MeshStandardMaterial({ color: '#1a1f22', metalness: .6, roughness: .35 }),
    );
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true }));
    screen.position.z = 0.125;
    const notch = new THREE.Mesh(new THREE.PlaneGeometry(.5, .13), new THREE.MeshBasicMaterial({ color: '#000' }));
    notch.position.set(0, SH / 2 - .17, 0.127);
    this.group.add(body, screen, notch);
    this.draw(0);
  }

  /** k: 0 = wireframe, 1 = interface final (mesmo layout da cena de time-lapse) */
  private draw(k: number) {
    const q = Math.round(k * 24) / 24;
    if (q === this.lastK) return;
    this.lastK = q;
    const { ctx } = this; const W = this.cv.width, H = this.cv.height;
    ctx.clearRect(0, 0, W, H);
    ctx.save(); rr(ctx, 0, 0, W, H, 54); ctx.clip();
    // fundo
    ctx.fillStyle = '#e9ebe8'; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = q; ctx.fillStyle = '#f6f7f2'; ctx.fillRect(0, 0, W, H);
    const x = 34, cw = W - 68;
    // wireframe
    ctx.globalAlpha = 1 - q;
    ctx.fillStyle = '#c4c8c4';
    rr(ctx, x, 110, cw * .4, 18, 6); ctx.fill();
    rr(ctx, x, 142, cw * .75, 36, 8); ctx.fill();
    ctx.setLineDash([10, 8]); ctx.strokeStyle = '#9da29d'; ctx.lineWidth = 3;
    ctx.fillStyle = '#d4d7d3'; rr(ctx, x, 210, cw, 300, 18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#c4c8c4';
    for (let i = 0; i < 3; i++) { rr(ctx, x + i * (cw / 3), 540, cw / 3 - 10, 44, 22); ctx.fill(); }
    rr(ctx, x, 620, cw * .6, 16, 6); ctx.fill();
    ctx.fillStyle = '#d4d7d3'; rr(ctx, x, H - 130, cw, 72, 36); ctx.fill(); ctx.stroke();
    ctx.setLineDash([]);
    // interface
    ctx.globalAlpha = q;
    ctx.fillStyle = '#6a716d'; ctx.font = '500 22px Manrope, Arial'; ctx.fillText('Olá, Marina', x, 126);
    ctx.fillStyle = '#0b0d0c'; ctx.font = '500 44px "Space Grotesk", Arial'; ctx.fillText('Agende sua', x, 178); ctx.fillText('consulta', x, 224);
    const days = ['12', '13', '14', '15', '16'];
    days.forEach((d, i) => {
      const bx = x + i * (cw / 5), bw = cw / 5 - 10;
      ctx.fillStyle = i === 2 ? '#0b0d0c' : '#e7e9e3'; rr(ctx, bx, 270, bw, 96, 18); ctx.fill();
      ctx.fillStyle = i === 2 ? '#d7ff5f' : '#0b0d0c'; ctx.font = '700 28px Manrope, Arial'; ctx.textAlign = 'center';
      ctx.fillText(d, bx + bw / 2, 330); ctx.textAlign = 'left';
    });
    ['09:00', '14:30', '16:00'].forEach((s, i) => {
      const bx = x + i * (cw / 3), bw = cw / 3 - 10;
      ctx.fillStyle = i === 1 ? '#0b0d0c' : '#ffffff'; rr(ctx, bx, 400, bw, 56, 28); ctx.fill();
      ctx.strokeStyle = '#d5d8d2'; ctx.lineWidth = 2; if (i !== 1) ctx.stroke();
      ctx.fillStyle = i === 1 ? '#d7ff5f' : '#0b0d0c'; ctx.font = '500 22px "DM Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText(s, bx + bw / 2, 436); ctx.textAlign = 'left';
    });
    ctx.fillStyle = '#6a716d'; ctx.font = '500 20px Manrope, Arial'; ctx.fillText('Dra. Helena Prado · Clínica geral', x, 500);
    ctx.fillStyle = '#e9ecdf'; rr(ctx, x, 530, cw, 220, 22); ctx.fill();
    [.4, .7, .55, .9, .35, .65].forEach((h, i) => {
      ctx.fillStyle = i === 3 ? '#8bb51a' : '#0b0d0c';
      const bw = (cw - 40) / 6; rr(ctx, x + 20 + i * bw + 4, 730 - 180 * h, bw - 12, 180 * h, 6); ctx.fill();
    });
    ctx.fillStyle = '#0b0d0c'; rr(ctx, x, H - 130, cw, 72, 36); ctx.fill();
    ctx.fillStyle = '#d7ff5f'; ctx.font = '700 24px Manrope, Arial'; ctx.textAlign = 'center';
    ctx.fillText('Confirmar horário', W / 2, H - 86); ctx.textAlign = 'left';
    ctx.restore(); ctx.globalAlpha = 1;
    this.tex.needsUpdate = true;
  }

  /**
   * design: progresso da cena 02 (tela wire→UI). wIn: presença (0–1).
   * fly: 0→1 mergulho da cena 03. Fica invisível depois do mergulho.
   */
  update(v: View, t: number, design: number, wIn: number, fly: number) {
    const visible = wIn > 0.005 && fly < 1;
    this.group.visible = visible;
    if (!visible) return;
    this.draw(easeInOut(design));
    // pose da cena 02: canto superior direito (desktop) ou entre o texto e a esteira (mobile)
    const s0 = v.mobile ? (v.h * 0.19) / 4.14 : (v.h * 0.36) / 4.14;
    const px = v.mobile ? 0 : v.w * 0.22;
    const py = v.mobile ? v.h * 0.0 : v.h * 0.21;
    const ry = lerp(-0.55, 0.35, design) + Math.sin(t * .6) * .05;
    const rx = 0.12 + Math.cos(t * .5) * .03;
    const grow = easeInOut(wIn);
    // mergulho: o celular vem até a câmera e a tela preenche a vista
    const f = easeIn(fly);
    const zFill = 14 - 1.25;
    this.group.position.set(lerp(px, 0, f), lerp(py + Math.sin(t * .8) * .06, 0, f), lerp(0, zFill, f));
    this.group.rotation.set(lerp(rx, 0, f), lerp(ry, 0, f), 0);
    this.group.scale.setScalar(lerp(s0 * grow, 1, f));
  }
}
