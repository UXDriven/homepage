import * as THREE from 'three';
import { easeInOut, rng, seg, lerp } from '../util';
import type { View } from './view';

/** Cena 01. Post-its de pesquisa espalhados se agrupam num mapa de afinidade conforme o scroll. */

const CLUSTERS = [
  { name: 'Confiança', color: '#fa997d', notes: ['“Não sei se o pagamento passou”', 'Medo de errar o cadastro', 'Quer ver avaliações antes', '“Cadê o contato humano?”', 'Desconfia de taxa escondida', 'Precisa de prova social'] },
  { name: 'Tempo', color: '#d7ff5f', notes: ['“Demoro 10 min pra achar o botão”', 'Abandona no 3º passo', 'Usa no ônibus, com uma mão', 'Quer agendar em 30 segundos', 'Esquece a senha sempre', 'Notificação demais irrita'] },
  { name: 'Clareza', color: '#b7afff', notes: ['Termos técnicos confundem', '“Qual plano é o meu?”', 'Ícones sem rótulo', 'O preço não está claro', 'Não entende o status do pedido', 'Quer saber o próximo passo'] },
];

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  const words = text.split(' '); const lines: string[] = []; let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line); return lines;
}

function noteTexture(text: string, tag: string) {
  const S = 256; const cv = document.createElement('canvas'); cv.width = cv.height = S;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, S, S);
  ctx.fillStyle = 'rgba(0,0,0,.06)'; ctx.fillRect(0, 0, S, 26);
  ctx.fillStyle = '#121414'; ctx.font = '600 25px Manrope, Arial, sans-serif'; ctx.textBaseline = 'top';
  wrap(ctx, text, S - 40).slice(0, 5).forEach((l, i) => ctx.fillText(l, 20, 46 + i * 32));
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.font = '500 15px "DM Mono", monospace';
  ctx.fillText(tag, 20, S - 32);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

function labelTexture(text: string, color: string) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = color; ctx.font = '500 70px "Space Grotesk", Arial, sans-serif'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 10, 64);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface Note { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; from: THREE.Vector3; fromR: THREE.Euler; to: THREE.Vector3; toR: number; tint: THREE.Color; delay: number }

export class PostIts {
  group = new THREE.Group();
  private notes: Note[] = [];
  private labels: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];
  private paper = new THREE.Color('#eef0e9');

  constructor() {
    const r = rng(3);
    const geo = new THREE.PlaneGeometry(0.86, 0.86);
    const order: Note[] = [];
    CLUSTERS.forEach((c, ci) => {
      c.notes.forEach((text, ni) => {
        const mat = new THREE.MeshBasicMaterial({ map: noteTexture(text, `entrevista #${ci * 6 + ni + 1}`), transparent: true, side: THREE.DoubleSide });
        const mesh = new THREE.Mesh(geo, mat);
        const col = ni % 2, row = Math.floor(ni / 2);
        const n: Note = {
          mesh, mat,
          from: new THREE.Vector3((r() - .5) * 2, (r() - .5) * 2, (r() - .5) * 4),
          fromR: new THREE.Euler((r() - .5) * 1.2, (r() - .5) * 1.4, (r() - .5) * 1.6),
          to: new THREE.Vector3((ci - 1) * 2.25 + (col - .5) * .95, .55 - row * .95, 0),
          toR: (r() - .5) * .12,
          tint: new THREE.Color(c.color), delay: r() * .45,
        };
        order.push(n); this.group.add(mesh);
      });
      const lm = new THREE.MeshBasicMaterial({ map: labelTexture(c.name, c.color), transparent: true, depthWrite: false });
      const label = new THREE.Mesh(new THREE.PlaneGeometry(1.6, .4), lm);
      label.position.set((ci - 1) * 2.25 + .25, 1.45, 0);
      this.labels.push({ mesh: label, mat: lm }); this.group.add(label);
    });
    this.notes = order;
  }

  update(v: View, t: number, p: number, w: number) {
    this.group.visible = w > 0.005;
    if (!this.group.visible) return;
    // o mapa tem ~6.7 × 3.4 unidades: encaixa na zona livre
    const fit = Math.min(v.zone.w / 6.9, v.zone.h / 3.6);
    this.group.position.set(v.zone.x, v.zone.y, 0);
    this.group.scale.setScalar(fit);
    // espalhados ao redor da zona livre (desktop: só à direita, para não cobrir o texto)
    const spreadX = (v.mobile ? v.w * 0.5 : v.w * 0.28) / fit, spreadY = (v.h * (v.mobile ? 0.3 : 0.45)) / fit;
    for (const n of this.notes) {
      const k = easeInOut(seg(p, 0.08 + n.delay * 0.6, 0.55 + n.delay * 0.6));
      const fx = n.from.x * spreadX + Math.sin(t * .4 + n.delay * 20) * .12;
      const fy = n.from.y * spreadY + Math.cos(t * .35 + n.delay * 15) * .12;
      n.mesh.position.set(lerp(fx, n.to.x, k), lerp(fy, n.to.y, k), lerp(n.from.z - 1, 0, k));
      n.mesh.rotation.set(lerp(n.fromR.x, 0, k), lerp(n.fromR.y, 0, k), lerp(n.fromR.z, n.toR, k));
      n.mat.color.copy(this.paper).lerp(n.tint, k);
      n.mat.opacity = w;
    }
    this.labels.forEach((l, i) => { l.mat.opacity = seg(p, 0.6 + i * 0.06, 0.75 + i * 0.06) * w; });
  }
}
