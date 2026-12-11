import * as THREE from 'three';
import { easeInOut, lerp, rng, seg } from '../util';
import { canvasTex } from './textures';
import { WORLD } from './timeline';
import type { Env, Frame } from './types';

/** 02 · Sala de pesquisa: post-its espalhados pela parede se agrupam num mapa de afinidade. */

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

function note(text: string, tag: string) {
  const S = 256; const cv = document.createElement('canvas'); cv.width = cv.height = S;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#fff'; c.fillRect(0, 0, S, S);
  c.fillStyle = 'rgba(0,0,0,.06)'; c.fillRect(0, 0, S, 26);
  c.fillStyle = '#121414'; c.font = '600 25px Manrope, Arial, sans-serif'; c.textBaseline = 'top';
  wrap(c, text, S - 40).slice(0, 5).forEach((l, i) => c.fillText(l, 20, 46 + i * 32));
  c.fillStyle = 'rgba(0,0,0,.45)'; c.font = '500 15px "DM Mono", monospace'; c.fillText(tag, 20, S - 32);
  return canvasTex(cv);
}

function title(text: string, color: string) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
  const c = cv.getContext('2d')!;
  c.fillStyle = color; c.font = '500 72px "Space Grotesk", Arial'; c.textBaseline = 'middle'; c.fillText(text, 8, 64);
  return canvasTex(cv);
}

export class Research implements Env {
  group = new THREE.Group();
  center = new THREE.Vector3(...WORLD.research);
  radius = 30;
  private notes: { m: THREE.Mesh; mat: THREE.MeshStandardMaterial; from: THREE.Vector3; fromR: THREE.Euler; to: THREE.Vector3; toR: number; tint: THREE.Color; d: number }[] = [];
  private labels: THREE.MeshBasicMaterial[] = [];
  private paper = new THREE.Color('#eef0e9');

  constructor() {
    const cx = this.center.x;
    const r = rng(3);
    // parede, moldura e luzes do teto
    const wall = new THREE.Mesh(new THREE.BoxGeometry(30, 9, 0.4), new THREE.MeshStandardMaterial({ color: '#12161b', roughness: .9 }));
    wall.position.set(cx, 2.4, -0.6);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(30.4, 0.06, 0.1), new THREE.MeshBasicMaterial({ color: '#d7ff5f' }));
    frame.position.set(cx, 6.9, -0.35);
    const frame2 = frame.clone(); frame2.position.y = -2.05;
    this.group.add(wall, frame, frame2);
    const lampMat = new THREE.MeshBasicMaterial({ color: '#f0f3ea' });
    for (let i = 0; i < 4; i++) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(5, 0.08, 0.5), lampMat);
      lamp.position.set(cx - 10.5 + i * 7, 7.6, 3.5); this.group.add(lamp);
    }
    const light = new THREE.PointLight('#fff4e0', 40, 26); light.position.set(cx, 5, 6); this.group.add(light);
    // mesa de trabalho com papéis
    const table = new THREE.Mesh(new THREE.BoxGeometry(7, 0.16, 2.4), new THREE.MeshStandardMaterial({ color: '#1d2226' }));
    table.position.set(cx + 6, -1.1, 4.5); this.group.add(table);
    for (let i = 0; i < 6; i++) {
      const paper = new THREE.Mesh(new THREE.PlaneGeometry(.8, 1.05), new THREE.MeshStandardMaterial({ color: '#e8eae4' }));
      paper.rotation.set(-Math.PI / 2, 0, (r() - .5) * .8);
      paper.position.set(cx + 3.6 + i * .95, -1.01, 4.3 + (r() - .5) * .9); this.group.add(paper);
    }

    const geo = new THREE.PlaneGeometry(0.95, 0.95);
    CLUSTERS.forEach((c, ci) => {
      c.notes.forEach((text, ni) => {
        const mat = new THREE.MeshStandardMaterial({ map: note(text, `entrevista #${ci * 6 + ni + 1}`), roughness: .8, side: THREE.DoubleSide });
        const m = new THREE.Mesh(geo, mat);
        const col = ni % 2, row = Math.floor(ni / 2);
        this.notes.push({
          m, mat,
          from: new THREE.Vector3(cx + (r() - .5) * 26, -1 + r() * 6.8, 0.1 + r() * 2.5),
          fromR: new THREE.Euler((r() - .5) * .8, (r() - .5) * 1.2, (r() - .5) * 1.4),
          to: new THREE.Vector3(cx - 8 + ci * 8 + (col - .5) * 1.08, 3.4 - row * 1.08, -0.3),
          toR: (r() - .5) * .1, tint: new THREE.Color(c.color), d: r(),
        });
        this.group.add(m);
      });
      const lm = new THREE.MeshBasicMaterial({ map: title(c.name, c.color), transparent: true, depthWrite: false });
      const label = new THREE.Mesh(new THREE.PlaneGeometry(2.4, .6), lm);
      label.position.set(cx - 8 + ci * 8 + .2, 4.75, -0.3);
      this.labels.push(lm); this.group.add(label);
    });
  }

  update(f: Frame) {
    const p = f.ch.research;
    for (const n of this.notes) {
      const k = easeInOut(seg(p, 0.12 + n.d * 0.3, 0.45 + n.d * 0.3));
      const dx = Math.sin(f.t * .4 + n.d * 20) * .06 * (1 - k), dy = Math.cos(f.t * .35 + n.d * 15) * .06 * (1 - k);
      n.m.position.set(lerp(n.from.x, n.to.x, k) + dx, lerp(n.from.y, n.to.y, k) + dy, lerp(n.from.z, n.to.z, k));
      n.m.rotation.set(lerp(n.fromR.x, 0, k), lerp(n.fromR.y, 0, k), lerp(n.fromR.z, n.toR, k));
      n.mat.color.copy(this.paper).lerp(n.tint, k);
    }
    this.labels.forEach((m, i) => { m.opacity = seg(p, 0.6 + i * 0.05, 0.72 + i * 0.05); });
  }
}
