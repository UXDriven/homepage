import * as THREE from 'three';
import { easeOut, seg } from '../util';
import type { View } from './view';

/** Cena 05. O núcleo (o ponto do símbolo) conectado a LLMs, APIs, MCP, dados, agentes e automações. */

const NODES = ['LLMs', 'APIs', 'MCP', 'Dados', 'Agentes', 'Automação'];

function label(text: string) {
  const cv = document.createElement('canvas'); cv.width = 320; cv.height = 96;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = 'rgba(21,25,27,.92)'; ctx.beginPath(); ctx.roundRect(4, 4, 312, 88, 44); ctx.fill();
  ctx.strokeStyle = 'rgba(240,243,234,.25)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#d7ff5f'; ctx.beginPath(); ctx.arc(46, 48, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f0f3ea'; ctx.font = '500 38px "Space Grotesk", Arial'; ctx.textBaseline = 'middle'; ctx.fillText(text, 72, 50);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class Network {
  group = new THREE.Group();
  private ring = new THREE.Group();
  private nodes: { s: THREE.Sprite; pulse: THREE.Mesh }[] = [];
  private lines: THREE.LineSegments;
  private core: THREE.Mesh;
  private halo: THREE.Mesh;

  constructor() {
    this.core = new THREE.Mesh(new THREE.SphereGeometry(.42, 48, 32), new THREE.MeshStandardMaterial({ color: '#f0f3ea', emissive: '#f0f3ea', emissiveIntensity: .25 }));
    this.halo = new THREE.Mesh(new THREE.RingGeometry(.62, .7, 64), new THREE.MeshBasicMaterial({ color: '#d7ff5f', transparent: true, side: THREE.DoubleSide }));
    this.group.add(this.core, this.halo, this.ring);
    const pg = new THREE.SphereGeometry(.06, 12, 8);
    const pm = new THREE.MeshBasicMaterial({ color: '#d7ff5f' });
    NODES.forEach((n) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: label(n), transparent: true, depthWrite: false }));
      s.scale.set(1.5, .45, 1);
      const pulse = new THREE.Mesh(pg, pm);
      this.ring.add(s); this.group.add(pulse);
      this.nodes.push({ s, pulse });
    });
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NODES.length * 6), 3));
    this.lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#8c81fb', transparent: true, opacity: .6 }));
    this.group.add(this.lines);
  }

  update(v: View, t: number, p: number, w: number) {
    this.group.visible = w > 0.005;
    if (!this.group.visible) return;
    const fit = Math.min(v.zone.w / 6.4, v.zone.h / 4.6);
    this.group.position.set(v.zone.x, v.zone.y + (v.mobile ? -v.h * .02 : 0), 0);
    this.group.scale.setScalar(fit * easeOut(w));
    const pos = this.lines.geometry.getAttribute('position') as THREE.BufferAttribute;
    const tmp = new THREE.Vector3();
    const spin = t * .12 + p * 1.6;
    this.nodes.forEach((n, i) => {
      const a = spin + (i / NODES.length) * Math.PI * 2;
      const k = easeOut(seg(p, .05 + i * .07, .2 + i * .07));
      const R = 2.5 * k;
      n.s.position.set(Math.cos(a) * R, Math.sin(a) * R * .62, Math.sin(a) * 1.2);
      (n.s.material as THREE.SpriteMaterial).opacity = k;
      tmp.copy(n.s.position);
      pos.setXYZ(i * 2, 0, 0, 0); pos.setXYZ(i * 2 + 1, tmp.x, tmp.y, tmp.z);
      const f = (t * .5 + i / NODES.length) % 1;
      n.pulse.position.copy(tmp).multiplyScalar(f);
      n.pulse.visible = k > .9;
    });
    pos.needsUpdate = true;
    const pulse = 1 + Math.sin(t * 2) * .04;
    this.core.scale.setScalar(pulse);
    this.halo.scale.setScalar(1 + ((t * .6) % 1) * .8);
    (this.halo.material as THREE.MeshBasicMaterial).opacity = (1 - ((t * .6) % 1)) * .6;
    this.halo.lookAt(0, 0, 100);
  }
}
