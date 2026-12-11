import * as THREE from 'three';
import { seg } from '../util';
import { Rig, poseAt, distFactor } from './camera';
import { Particles } from './particles';
import { Research } from './env-research';
import { Factory } from './env-factory';
import { Showcase } from './env-showcase';
import { Monolith } from './env-monolith';
import { Inside, Control } from './env-inside';
import { Final } from './final';
import { CHAPTERS, RANGES, type ChapterId } from './timeline';
import type { Env, Frame } from './types';

export interface Engine { resize(): void; frame(t: number, g: number, ch: Record<ChapterId, number>, mouse: { x: number; y: number }): { pos: THREE.Vector3 } }

/** Atmosfera de cada ambiente: cor do céu/névoa e alcance da névoa. */
const ATMOS: Record<ChapterId, [string, number, number]> = {
  noise: ['#080a0b', 20, 60],
  research: ['#0b0d12', 16, 48],
  factory: ['#0b0e0a', 14, 46],
  showcase: ['#0b0a12', 14, 50],
  monolith: ['#100c0c', 30, 110],
  build: ['#060906', 14, 44],
  lapse: ['#060906', 14, 44],
  control: ['#0b0a16', 14, 50],
  deploy: ['#080a0b', 160, 520],
};

export function createEngine(RM: boolean): Engine | null {
  const canvas = document.querySelector('#gl') as HTMLCanvasElement;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: devicePixelRatio < 2, powerPreference: 'high-performance' });
  } catch { return null; }
  const mobile = () => innerWidth / innerHeight < 0.9;
  const dpr = Math.min(devicePixelRatio, 1.5);
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const bg = new THREE.Color('#080a0b');
  scene.background = bg;
  scene.fog = new THREE.Fog(bg, 20, 60);
  const fog = scene.fog as THREE.Fog;
  const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 900);

  scene.add(new THREE.HemisphereLight('#f0f3ea', '#0b0d0c', 1.1));
  const key = new THREE.DirectionalLight('#ffffff', 1.8); key.position.set(30, 60, 40); scene.add(key);

  // piso contínuo: dá a noção de que tudo está no mesmo mundo
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ color: '#0c0f10', roughness: 1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(140, -2.02, 0);
  const grid = new THREE.GridHelper(900, 225, '#2b3236', '#1a1f22');
  grid.position.set(140, -2, 0);
  scene.add(floor, grid);

  const isMobile = innerWidth < 760;
  const particles = new Particles(isMobile ? 4500 : 9000, dpr);
  particles.layout(14, 8, isMobile ? 8.5 : 11);
  scene.add(particles.obj);

  const envs: Env[] = [new Research(), new Factory(), new Showcase(), new Monolith(), new Inside(), new Control()];
  envs.forEach((e) => scene.add(e.group));

  const rig = new Rig();
  const mouseW = new THREE.Vector2(99, 99);

  // 09 · mockups desktop + mobile na frente da câmera final
  const final = new Final();
  scene.add(final.group);
  function placeFinal() {
    const end = poseAt(1, camera.aspect);
    final.place(end.pos, end.look, end.fov, camera.aspect);
  }

  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight, false);
    placeFinal();
  }
  resize();

  const cA = new THREE.Color(), cB = new THREE.Color();
  const tmp = new THREE.Vector3();

  function frame(t: number, g: number, ch: Record<ChapterId, number>, mouse: { x: number; y: number }) {
    const m = RM ? { x: 0, y: 0 } : mouse;
    rig.update(camera, g, RM ? 1 : 0.085, m);

    // atmosfera: mistura a do capítulo atual com a do próximo na virada
    let i = CHAPTERS.findIndex((c) => g < RANGES[c.id][1]);
    if (i < 0) i = CHAPTERS.length - 1;
    const cur = CHAPTERS[i].id, next = CHAPTERS[Math.min(i + 1, CHAPTERS.length - 1)].id;
    const mix = seg(ch[cur], 0.8, 1);
    const [ca, na, fa] = ATMOS[cur], [cb, nb, fb] = ATMOS[next];
    bg.copy(cA.set(ca).lerp(cB.set(cb), mix));
    fog.color.copy(bg);
    // no retrato a câmera fica mais longe: a névoa acompanha o recuo
    const df = distFactor(camera.aspect);
    fog.near = (na + (nb - na) * mix) * df; fog.far = (fa + (fb - fa) * mix) * df;

    const f: Frame = { t, g, ch, mouse: m, camera, mobile: mobile() };

    // partículas: ruído → marca (só na abertura); no deploy, a marca continua no chão do mundo
    const deploying = ch.deploy > 0;
    const m1 = deploying ? 1 : seg(ch.noise, 0.12, 0.6);
    const alpha = deploying ? seg(ch.deploy, 0.05, 0.2) : g < RANGES.research[0] ? 1 - seg(ch.noise, 0.85, 1) * 0.4 : 0.6 * (1 - seg(ch.research, 0, 0.2));
    // ímã: mouse projetado no plano z = 0 do ambiente de abertura
    if (!RM && g < RANGES.research[0]) {
      tmp.set(mouse.x, mouse.y, 0.5).unproject(camera).sub(camera.position).normalize();
      const s = -camera.position.z / tmp.z;
      mouseW.set(camera.position.x + tmp.x * s, camera.position.y + tmp.y * s);
    }
    particles.update(t, m1, alpha, mouseW);
    final.update(t, ch.deploy);

    // só atualiza e desenha os ambientes perto da câmera (no deploy, todos)
    for (const e of envs) {
      const near = deploying || camera.position.distanceTo(e.center) < e.radius + 55;
      e.group.visible = near;
      if (near) e.update(f);
    }
    renderer.render(scene, camera);
    return { pos: camera.position };
  }

  return { resize, frame };
}

