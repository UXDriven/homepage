import type * as THREE from 'three';
import type { ChapterId } from './timeline';

export interface Frame {
  t: number;                       // tempo em segundos (0 com movimento reduzido)
  g: number;                       // progresso global 0→1
  ch: Record<ChapterId, number>;   // progresso de cada capítulo 0→1
  mouse: { x: number; y: number }; // -1→1
  camera: THREE.PerspectiveCamera;
  mobile: boolean;
}

/** Um ambiente do mundo. Só é desenhado quando a câmera está a menos de `radius` + margem. */
export interface Env {
  group: THREE.Group;
  center: THREE.Vector3;
  radius: number;
  update(f: Frame): void;
}
