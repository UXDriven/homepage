import * as THREE from 'three';
import { seg } from '../util';
import type { Stage, StageId } from '../main';
import { measure, type View } from './view';
import { Particles } from './particles';
import { PostIts } from './postits';
import { Phone } from './phone';
import { Blocks } from './blocks';
import { Network } from './network';

export interface Engine { resize(): void; frame(t: number, mouseN: { x: number; y: number }): void }

/** Um único renderer e uma única cena; cada módulo aparece conforme a presença (w) da sua etapa. */
export function createEngine(S: Record<StageId, Stage>, RM: boolean): Engine | null {
  const canvas = document.querySelector('#gl') as HTMLCanvasElement;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: devicePixelRatio < 2, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  const dpr = Math.min(devicePixelRatio, 1.5);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor('#080a0b');
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#080a0b', 16, 30);
  const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 60);
  camera.position.z = 14;
  scene.add(new THREE.AmbientLight('#ffffff', 0.9));
  const key = new THREE.DirectionalLight('#ffffff', 2.2); key.position.set(4, 6, 8); scene.add(key);
  const rim = new THREE.PointLight('#d7ff5f', 30, 20); rim.position.set(-5, 2, 4); scene.add(rim);
  const rim2 = new THREE.PointLight('#8c81fb', 25, 20); rim2.position.set(6, -3, 3); scene.add(rim2);

  const mobile = innerWidth < 760;
  const particles = new Particles(mobile ? 4200 : 9000, dpr);
  const postits = new PostIts(), phone = new Phone(), blocks = new Blocks(), network = new Network();
  scene.add(particles.obj, postits.group, phone.group, blocks.group, network.group);

  let view: View = measure(camera);
  const mouse = new THREE.Vector2(99, 99);
  const mouseV = new THREE.Vector2();

  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight, false);
    view = measure(camera);
  }
  resize();

  function frame(t: number, mouseN: { x: number; y: number }) {
    const v = view;
    mouseV.set(mouseN.x, mouseN.y);
    // mouse no plano z = 0: é o "ímã" que puxa o ruído
    if (!RM) mouse.set(mouseN.x * v.w / 2, mouseN.y * v.h / 2);

    // 00/06 · partículas: ruído → marca; no deploy a marca se dissolve e revela o produto.
    const deployLeads = S.deploy.w > S.noise.w;
    const m1 = deployLeads ? 1 - seg(S.deploy.p, 0.12, 0.48) : seg(S.noise.p, 0.12, 0.62);
    const dim = deployLeads ? (RM ? 0 : 1 - seg(S.deploy.p, 0.18, 0.52)) : 1 - seg(S.noise.p, 0.86, 1) * 0.6;
    particles.update(v, t, m1, 0, Math.max(S.noise.w, S.deploy.w) * dim, mouse);

    // 01 · mapa de afinidade
    postits.update(v, t, S.discover.p, S.discover.w);

    // 02/03 · celular e mergulho pela tela
    const fly = S.build.w > 0.01 ? seg(S.build.p, 0, 0.3) : 0;
    const phoneIn = Math.max(S.design.w, S.build.w > 0.01 && S.build.p < 0.3 ? 1 : 0);
    phone.update(v, t, seg(S.design.p, 0.12, 0.8), phoneIn, fly);

    // 03 · blocos da página se encaixando
    blocks.update(v, t, S.build.p, S.build.w, mouseV);

    // 05 · rede de inteligência
    network.update(v, t, S.evolve.p, S.evolve.w);

    if (!RM) {
      camera.position.x += (mouseN.x * 0.25 - camera.position.x) * 0.05;
      camera.position.y += (mouseN.y * 0.15 - camera.position.y) * 0.05;
      camera.lookAt(0, 0, 0);
    }
    // não renderiza quando nenhuma cena 3D está na tela (time-lapse, contato)
    const any = S.noise.w + S.discover.w + S.design.w + S.build.w + S.evolve.w + S.deploy.w > 0.005;
    if (any) renderer.render(scene, camera); else renderer.clear();
  }

  return { resize, frame };
}
