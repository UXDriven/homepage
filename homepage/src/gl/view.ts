import * as THREE from 'three';

/** Medidas do mundo visível no plano z = 0 e as "zonas" onde cada cena 3D se encaixa. */
export interface View {
  w: number; h: number; aspect: number; mobile: boolean;
  /** zona livre ao lado do texto (desktop: coluna direita; mobile: metade de baixo) */
  zone: { x: number; y: number; w: number; h: number };
}

export function measure(camera: THREE.PerspectiveCamera): View {
  const h = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
  const aspect = camera.aspect;
  const w = h * aspect;
  const mobile = aspect < 0.9;
  const zone = mobile
    ? { x: 0, y: -h * 0.2, w: w * 0.92, h: h * 0.42 }
    : { x: w * 0.2, y: 0, w: w * 0.5, h: h * 0.72 };
  return { w, h, aspect, mobile, zone };
}
