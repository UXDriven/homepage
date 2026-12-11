import * as THREE from 'three';
import { rng } from '../util';
import { Blocks } from './blocks';
import { Network } from './network';
import { appTexture } from './textures';
import { WORLD } from './timeline';
import type { Env, Frame } from './types';

/** 06/07 · Dentro do produto: piso em grade, telas flutuando e os blocos da página se montando. */
export class Inside implements Env {
  group = new THREE.Group();
  center = new THREE.Vector3(...WORLD.inside);
  radius = 30;
  private blocks = new Blocks();
  private panels: THREE.Mesh[] = [];

  constructor() {
    const [x, y, z] = WORLD.inside;
    const grid = new THREE.GridHelper(70, 70, '#d7ff5f', '#d7ff5f');
    const gm = grid.material as THREE.LineBasicMaterial; gm.transparent = true; gm.opacity = 0.22;
    grid.position.set(x, -1.99, z); this.group.add(grid);
    this.blocks.group.position.set(x + 1, y, z); this.group.add(this.blocks.group);
    // telas flutuando em volta, como camadas do produto
    const r = rng(33);
    const { tex } = appTexture(240, 0);
    const { tex: tex2 } = appTexture(240, 1);
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.36), new THREE.MeshBasicMaterial({ map: i % 2 ? tex : tex2, transparent: true, opacity: 0.3 + r() * 0.3, side: THREE.DoubleSide }));
      // só atrás e dos lados dos blocos, longe da câmera
      const a = Math.PI * (1.05 + r() * 0.9), d = 8 + r() * 9;
      m.position.set(x + Math.cos(a) * d, y + (r() - 0.3) * 6, z + Math.sin(a) * d - 2);
      m.rotation.y = -a + Math.PI / 2 + (r() - .5) * .6;
      m.userData.ph = r() * 10;
      this.panels.push(m); this.group.add(m);
    }
    const light = new THREE.PointLight('#d7ff5f', 40, 24); light.position.set(x - 3, 5, z + 6); this.group.add(light);
  }

  update(f: Frame) {
    this.blocks.update(f.t, f.ch.build, f.mouse);
    for (const m of this.panels) m.position.y += Math.sin(f.t * 0.6 + m.userData.ph) * 0.002;
  }
}

/** 08 · Sala de controle, acima de "dentro": o núcleo conectado às ferramentas. */
export class Control implements Env {
  group = new THREE.Group();
  center = new THREE.Vector3(...WORLD.control);
  radius = 34;
  private net = new Network();

  constructor() {
    const [x, y, z] = WORLD.control;
    this.net.group.position.set(x, y, z); this.group.add(this.net.group);
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 0.3, 64), new THREE.MeshStandardMaterial({ color: '#111418', metalness: .5, roughness: .4 }));
    floor.position.set(x, y - 3.2, z); this.group.add(floor);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(9, 0.05, 8, 128), new THREE.MeshBasicMaterial({ color: '#8c81fb' }));
    ring.rotation.x = Math.PI / 2; ring.position.set(x, y - 3.05, z); this.group.add(ring);
    const pillar = new THREE.BoxGeometry(0.12, 9, 0.12);
    const pm = new THREE.MeshBasicMaterial({ color: '#8c81fb', transparent: true, opacity: .55 });
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      if (Math.sin(a) > 0.55) continue; // abre a frente para a câmera
      const p = new THREE.Mesh(pillar, pm); p.position.set(x + Math.cos(a) * 9, y + 1.3, z + Math.sin(a) * 9); this.group.add(p);
    }
    const light = new THREE.PointLight('#8c81fb', 50, 25); light.position.set(x, y + 5, z + 4); this.group.add(light);
    // poço de elevador: linhas verticais que passam durante a subida
    const shaft = new THREE.BoxGeometry(0.04, 26, 0.04);
    const sm = new THREE.MeshBasicMaterial({ color: '#d7ff5f', transparent: true, opacity: .35 });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const l = new THREE.Mesh(shaft, sm); l.position.set(x - 2.5 + Math.cos(a) * 7, 13, z + 6 + Math.sin(a) * 7); this.group.add(l);
    }
  }

  update(f: Frame) { this.net.update(f.t, f.ch.control); }
}
