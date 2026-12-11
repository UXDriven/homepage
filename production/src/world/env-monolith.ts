import * as THREE from 'three';
import { rng } from '../util';
import { appTexture } from './textures';
import { WORLD } from './timeline';
import type { Env, Frame } from './types';

/**
 * 05 · O produto visto de fora: um monólito com a tela do app, cercado por uma "cidade"
 * de blocos. É o prédio da referência; a câmera aproxima e mergulha pela tela.
 */

const W = 8.4, H = 18;

// trajeto da câmera no plano do chão (ver timeline.ts): nenhum prédio pode ficar no caminho
const PATH: [number, number][] = [[168, 18], [179, 34], [195, 12], [200, -11]];
function nearPath(x: number, z: number) {
  let best = Infinity;
  for (let i = 0; i < PATH.length - 1; i++) {
    const [ax, az] = PATH[i], [bx, bz] = PATH[i + 1];
    const dx = bx - ax, dz = bz - az;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - (ax + dx * u), z - (az + dz * u)));
  }
  // também a linha de visão do começo até o monólito
  const [ax, az] = [179, 34], [bx, bz] = [200, -20];
  const dx = bx - ax, dz = bz - az;
  const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.min(best, Math.hypot(x - (ax + dx * u), z - (az + dz * u)));
}

export class Monolith implements Env {
  group = new THREE.Group();
  center = new THREE.Vector3(...WORLD.monolith);
  radius = 60;
  private halo: THREE.Mesh;

  constructor() {
    const [mx, my, mz] = WORLD.monolith;
    const r = rng(21);
    const body = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, H + 0.6, 1.2), new THREE.MeshStandardMaterial({ color: '#111518', metalness: .7, roughness: .25 }));
    body.position.set(mx, my, mz - 0.1);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: appTexture(960).tex, transparent: true, toneMapped: false }));
    screen.position.set(mx, my, mz + 0.52);
    // contorno luminoso
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(W + 0.62, H + 0.62, 1.22)), new THREE.LineBasicMaterial({ color: '#d7ff5f', transparent: true, opacity: .6 }));
    edge.position.copy(body.position);
    this.group.add(body, screen, edge);
    // halo de luz no chão
    this.halo = new THREE.Mesh(new THREE.RingGeometry(6, 6.25, 96), new THREE.MeshBasicMaterial({ color: '#d7ff5f', transparent: true, opacity: .5, side: THREE.DoubleSide }));
    this.halo.rotation.x = -Math.PI / 2; this.halo.position.set(mx, -1.98, mz);
    this.group.add(this.halo);
    const lamp = new THREE.PointLight('#d7ff5f', 60, 30); lamp.position.set(mx, 4, mz + 6); this.group.add(lamp);

    // cidade de blocos (InstancedMesh: um único draw call)
    const N = 160;
    const city = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: .7, metalness: .2 }), N);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
    let n = 0;
    while (n < N) {
      const a = r() * Math.PI * 2, d = 9 + r() * 42;
      const x = mx + Math.cos(a) * d, z = mz + Math.sin(a) * d;
      if (Math.abs(x - mx) < 7 && z > mz) continue; // deixa livre o corredor da câmera
      if (nearPath(x, z) < 7) continue;
      const h = 0.8 + r() * r() * 9;
      s.set(1 + r() * 2.2, h, 1 + r() * 2.2); p.set(x, -2 + h / 2, z);
      m.compose(p, q, s); city.setMatrixAt(n, m);
      const t = r();
      city.setColorAt(n, c.set(t < .08 ? '#d7ff5f' : t < .14 ? '#8c81fb' : t < .18 ? '#fa997d' : '#1b2024'));
      n++;
    }
    this.group.add(city);
  }

  update(f: Frame) {
    const k = (f.t * 0.25) % 1;
    this.halo.scale.setScalar(1 + k * 0.6);
    (this.halo.material as THREE.MeshBasicMaterial).opacity = 0.5 * (1 - k);
  }
}
