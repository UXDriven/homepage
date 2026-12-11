import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { rng } from '../util';
import { beltTexture } from './textures';
import { WORLD } from './timeline';
import type { Env, Frame } from './types';

/**
 * 03 · Fábrica de componentes: wireframes entram pela esquerda, passam pelo portal
 * e saem como componentes prontos. A esteira anda com o tempo e com o scroll
 * (o "caminhão andando" da referência).
 */

const X0 = 62, X1 = 106, LEN = X1 - X0;
const COLORS = ['#d7ff5f', '#8c81fb', '#fa997d', '#f0f3ea', '#2a3036'];

export class Factory implements Env {
  group = new THREE.Group();
  center = new THREE.Vector3(...WORLD.factory);
  radius = 32;
  private beltTex = beltTexture();
  private items: { wire: THREE.LineSegments; solid: THREE.Group; base: number }[] = [];
  private gate: THREE.Mesh;

  constructor() {
    const gx = this.center.x;
    const r = rng(9);
    // estrutura da esteira
    const frameMat = new THREE.MeshStandardMaterial({ color: '#1c2125', metalness: .5, roughness: .4 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(LEN, 0.5, 2.6), frameMat);
    body.position.set((X0 + X1) / 2, -1.55, 0);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(LEN, 2.3), new THREE.MeshStandardMaterial({ map: this.beltTex, roughness: .7 }));
    top.rotation.x = -Math.PI / 2; top.position.set((X0 + X1) / 2, -1.29, 0);
    this.group.add(body, top);
    const legGeo = new THREE.BoxGeometry(0.25, 1.2, 0.25);
    for (let x = X0 + 1; x < X1; x += 4) for (const z of [-1.1, 1.1]) {
      const leg = new THREE.Mesh(legGeo, frameMat); leg.position.set(x, -2.3, z); this.group.add(leg);
    }
    // portal (scanner) que transforma wireframe em componente
    const gateMat = new THREE.MeshStandardMaterial({ color: '#15191b', metalness: .6, roughness: .3 });
    for (const z of [-1.7, 1.7]) { const pil = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.4, 0.3), gateMat); pil.position.set(gx, 0.6, z); this.group.add(pil); }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 3.7), gateMat); beam.position.set(gx, 2.8, 0); this.group.add(beam);
    // contorno luminoso do portal
    const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.34, 4.1, 3.74)), new THREE.LineBasicMaterial({ color: '#d7ff5f' }));
    outline.position.set(gx, 0.75, 0); this.group.add(outline);
    this.gate = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 3.6), new THREE.MeshBasicMaterial({ color: '#d7ff5f', transparent: true, opacity: .9 }));
    this.gate.position.set(gx, 0.8, 1.42);
    this.group.add(this.gate);
    const glow = new THREE.PointLight('#d7ff5f', 25, 10); glow.position.set(gx, 1.6, 1.5); this.group.add(glow);
    // prateleiras de componentes prontos ao fundo
    const shelf = new THREE.InstancedMesh(new RoundedBoxGeometry(1, 0.7, 0.7, 2, 0.08), new THREE.MeshStandardMaterial({ roughness: .6 }), 90);
    const m = new THREE.Matrix4(), c = new THREE.Color();
    for (let i = 0; i < 90; i++) {
      const x = gx + 2 + (i % 18) * 1.15, y = -1.6 + Math.floor(i / 18) * 0.85;
      m.makeTranslation(x, y, -4.2 - (r() * .3)); shelf.setMatrixAt(i, m);
      shelf.setColorAt(i, c.set(r() < .7 ? '#22282c' : COLORS[Math.floor(r() * 4)]));
    }
    this.group.add(shelf);
    const rack = new THREE.Mesh(new THREE.BoxGeometry(22, 0.1, 1.2), frameMat);
    for (let j = 0; j < 5; j++) { const s = rack.clone(); s.position.set(gx + 11.8, -2 + j * 0.85, -4.3); this.group.add(s); }
    // itens: um wireframe (linhas) e um componente (sólido) para cada posição
    const card = new THREE.BoxGeometry(1.6, 1.05, 0.08);
    const edges = new THREE.EdgesGeometry(card);
    const wireMat = new THREE.LineBasicMaterial({ color: '#f0f3ea', transparent: true, opacity: .75 });
    for (let i = 0; i < 15; i++) {
      const wire = new THREE.LineSegments(edges, wireMat);
      const inner = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.1, 0.12, 0.02)), wireMat);
      inner.position.set(-0.1, 0.18, 0.05); wire.add(inner);
      const inner2 = inner.clone(); inner2.position.y = -0.12; inner2.scale.x = 0.6; wire.add(inner2);
      const solid = new THREE.Group();
      const col = COLORS[i % COLORS.length];
      const panel = new THREE.Mesh(new RoundedBoxGeometry(1.6, 1.05, 0.14, 3, 0.1), new THREE.MeshStandardMaterial({ color: col === '#f0f3ea' ? '#f0f3ea' : '#1d2327', roughness: .5 }));
      const accent = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.22, 0.06, 2, 0.1), new THREE.MeshStandardMaterial({ color: col === '#f0f3ea' ? '#0b0d0c' : col, emissive: col, emissiveIntensity: col === '#f0f3ea' ? 0 : .25 }));
      accent.position.set(-0.22, -0.22, 0.09);
      const line = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.02), new THREE.MeshBasicMaterial({ color: col === '#f0f3ea' ? '#9aa39e' : '#5b6460' }));
      line.position.set(-0.1, 0.22, 0.08);
      solid.add(panel, accent, line);
      this.group.add(wire, solid);
      this.items.push({ wire, solid, base: (i / 15) * LEN });
    }
  }

  update(f: Frame) {
    // a esteira anda com o tempo e o scroll empurra junto
    const off = f.t * 1.1 + f.ch.factory * 26;
    this.beltTex.offset.x = -off / (LEN / 12);
    const gx = this.center.x;
    for (const it of this.items) {
      const x = X0 + ((it.base + off) % LEN);
      const y = -0.68 + Math.sin(x * 1.3) * 0.02;
      const done = x > gx;
      it.wire.visible = !done; it.solid.visible = done;
      const o = done ? it.solid : it.wire;
      o.position.set(x, y, 0.2);
      // ao passar pelo portal, um pequeno "pulo"
      const near = Math.max(0, 1 - Math.abs(x - gx) / 0.8);
      o.position.y += near * 0.15;
      o.rotation.y = done ? -0.08 : 0.08;
    }
    (this.gate.material as THREE.MeshBasicMaterial).opacity = 0.6 + Math.sin(f.t * 6) * 0.3;
  }
}
