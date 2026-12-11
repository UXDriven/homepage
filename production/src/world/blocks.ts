import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { easeInOut, lerp, rng, seg } from '../util';

/** Cena 03. Os blocos de uma página chegam de todos os lados e se encaixam no layout, como numa obra. */

// [x, y, largura, altura, cor] — uma página de 4 × 5 unidades
const LAYOUT: [number, number, number, number, string][] = [
  [0, 2.25, 4, .36, '#8c81fb'],
  [-.55, 1.2, 2.9, 1.35, '#20262a'],
  [1.5, 1.2, 1, 1.35, '#fa997d'],
  [-1.25, .25, 1.5, .32, '#d7ff5f'],
  [-1.37, -.75, 1.26, 1.3, '#f0f3ea'],
  [0, -.75, 1.26, 1.3, '#f0f3ea'],
  [1.37, -.75, 1.26, 1.3, '#f0f3ea'],
  [0, -1.75, 4, .44, '#20262a'],
  [0, -2.35, 4, .3, '#15191b'],
];

interface Block { m: THREE.Mesh; from: THREE.Vector3; fromR: THREE.Euler; to: THREE.Vector3; delay: number }

export class Blocks {
  group = new THREE.Group();
  private inner = new THREE.Group();
  private blocks: Block[] = [];
  private edges: THREE.LineSegments;

  constructor() {
    const r = rng(5);
    this.group.add(this.inner);
    LAYOUT.forEach(([x, y, w, h, c], i) => {
      const m = new THREE.Mesh(
        new RoundedBoxGeometry(w - .08, h - .08, .28, 4, Math.min(.12, h / 3)),
        new THREE.MeshStandardMaterial({ color: c, roughness: .55, metalness: .1 }),
      );
      const a = r() * Math.PI * 2, d = 7 + r() * 5;
      this.blocks.push({
        m, to: new THREE.Vector3(x, y, 0),
        from: new THREE.Vector3(Math.cos(a) * d, Math.sin(a) * d, -4 + r() * 6),
        fromR: new THREE.Euler((r() - .5) * 3, (r() - .5) * 3, (r() - .5) * 2),
        delay: i / LAYOUT.length,
      });
      this.inner.add(m);
    });
    // contorno do layout (a "planta"), visível antes dos blocos chegarem
    const g = new THREE.BufferGeometry();
    const pts: number[] = [];
    for (const [x, y, w, h] of LAYOUT) {
      const x0 = x - w / 2 + .04, x1 = x + w / 2 - .04, y0 = y - h / 2 + .04, y1 = y + h / 2 - .04;
      pts.push(x0, y0, -.15, x1, y0, -.15, x1, y0, -.15, x1, y1, -.15, x1, y1, -.15, x0, y1, -.15, x0, y1, -.15, x0, y0, -.15);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.edges = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#d7ff5f', transparent: true, opacity: .5 }));
    this.inner.add(this.edges);
  }

  /** p: progresso do capítulo "Construir" (os blocos chegam entre 0.1 e 0.85) */
  update(t: number, p: number, mouse: { x: number; y: number }) {
    const k = seg(p, 0.1, 0.85);
    this.inner.rotation.y = lerp(-.5, -.2, k) + Math.sin(t * .3) * .04 + mouse.x * .03;
    this.inner.rotation.x = .1 - mouse.y * .02;
    (this.edges.material as THREE.LineBasicMaterial).opacity = .55 * (1 - seg(k, .75, 1));
    for (const b of this.blocks) {
      const e = easeInOut(seg(k, b.delay * .55, b.delay * .55 + .45));
      b.m.position.set(lerp(b.from.x, b.to.x, e), lerp(b.from.y, b.to.y, e), lerp(b.from.z, b.to.z, e));
      b.m.rotation.set(lerp(b.fromR.x, 0, e), lerp(b.fromR.y, 0, e), lerp(b.fromR.z, 0, e));
      b.m.visible = e > 0.001;
    }
  }
}
