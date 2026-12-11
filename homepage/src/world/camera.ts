import * as THREE from 'three';
import { KEYS, CUT_AT, type Key } from './timeline';

const ease = (u: number) => 0.5 - Math.cos(Math.PI * u) / 2;
const v = (a: [number, number, number]) => new THREE.Vector3(...a);

/** Fator de recuo para telas estreitas: no retrato a câmera se afasta para caber o mesmo assunto. */
export const distFactor = (aspect: number) => Math.min(2.1, Math.max(1, 1.35 / aspect));

export interface Pose { pos: THREE.Vector3; look: THREE.Vector3; fov: number }

function resolve(key: Key, mobile: boolean, f: number): Pose {
  const look = v(mobile && key.subj ? key.subj : key.look);
  const pos = v(key.pos);
  if (key.exact) return { pos, look: v(key.look), fov: key.fov };
  if (mobile && key.subj) pos.add(look.clone().sub(v(key.look))); // desloca junto com o alvo
  pos.sub(look).multiplyScalar(f).add(look);
  return { pos, look, fov: key.fov };
}

/** Pose da câmera no progresso global g. */
export function poseAt(g: number, aspect: number): Pose {
  const mobile = aspect < 0.9;
  const f = distFactor(aspect);
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].t <= g) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const u = b.t > a.t ? ease(Math.min(1, Math.max(0, (g - a.t) / (b.t - a.t)))) : 1;
  const A = resolve(a, mobile, f), B = resolve(b, mobile, f);
  return { pos: A.pos.lerp(B.pos, u), look: A.look.lerp(B.look, u), fov: a.fov + (b.fov - a.fov) * u };
}

/** Segue a pose com amortecimento; em cortes e saltos grandes, pula direto. */
export class Rig {
  pos = new THREE.Vector3(); look = new THREE.Vector3(); fov = 40;
  private ready = false; private lastG = 0;
  update(cam: THREE.PerspectiveCamera, g: number, damping: number, mouse: { x: number; y: number }) {
    const target = poseAt(g, cam.aspect);
    const crossedCut = (this.lastG < CUT_AT) !== (g < CUT_AT);
    this.lastG = g;
    if (!this.ready || crossedCut || this.pos.distanceTo(target.pos) > 25) {
      this.pos.copy(target.pos); this.look.copy(target.look); this.fov = target.fov; this.ready = true;
    } else {
      this.pos.lerp(target.pos, damping); this.look.lerp(target.look, damping); this.fov += (target.fov - this.fov) * damping;
    }
    cam.position.copy(this.pos);
    cam.position.x += mouse.x * 0.25; cam.position.y += mouse.y * 0.15; // paralaxe leve
    cam.lookAt(this.look);
    if (Math.abs(cam.fov - this.fov) > 0.01) { cam.fov = this.fov; cam.updateProjectionMatrix(); }
  }
}
