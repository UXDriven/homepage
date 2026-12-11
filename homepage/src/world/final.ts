import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { easeOut, seg } from '../util';
import { appTexture, siteTexture } from './textures';

/**
 * 09 · Deploy: depois do recuo aéreo, o produto final sobe na frente da câmera —
 * o mockup desktop e o mobile lado a lado, com um anel de luz atrás.
 */
export class Final {
  group = new THREE.Group();
  private rig = new THREE.Group();   // posição/orientação de frente para a câmera final
  private desk = new THREE.Group();
  private phone = new THREE.Group();
  private ring: THREE.Mesh;
  private base = new THREE.Vector3();
  private up = new THREE.Vector3();
  private size = 1;

  constructor() {
    // desktop: monitor com a landing page
    const frameMat = new THREE.MeshStandardMaterial({ color: '#1d2327', metalness: .5, roughness: .35 });
    this.desk.add(new THREE.Mesh(new RoundedBoxGeometry(4.2, 2.7, 0.14, 4, 0.12), frameMat));
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.5), new THREE.MeshBasicMaterial({ map: siteTexture(), toneMapped: false }));
    scr.position.z = 0.075; this.desk.add(scr);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.8, 0.12), frameMat); neck.position.set(0, -1.7, -0.05);
    const foot = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.08, 0.6, 2, 0.04), frameMat); foot.position.set(0, -2.1, 0.1);
    this.desk.add(neck, foot);
    // mobile: o app
    this.phone.add(new THREE.Mesh(new RoundedBoxGeometry(1.25, 2.6, 0.14, 4, 0.18), new THREE.MeshStandardMaterial({ color: '#15191b', metalness: .6, roughness: .3 })));
    const ps = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 2.46), new THREE.MeshBasicMaterial({ map: appTexture(480).tex, transparent: true, toneMapped: false }));
    ps.position.z = 0.075; this.phone.add(ps);
    this.desk.position.set(-0.7, 0.25, 0);
    this.phone.position.set(2.05, -0.35, 0.6);
    // anel de luz atrás
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.025, 8, 160), new THREE.MeshBasicMaterial({ color: '#d7ff5f', transparent: true }));
    this.ring.position.set(0.3, 0, -1.2);
    const light = new THREE.PointLight('#ffffff', 30, 20); light.position.set(0, 1, 6);
    this.rig.add(this.desk, this.phone, this.ring, light);
    this.group.add(this.rig);
    this.group.visible = false;
  }

  /** Coloca o conjunto na frente da pose final da câmera, ocupando ~45% da altura da tela. */
  place(camPos: THREE.Vector3, look: THREE.Vector3, fov: number, aspect: number) {
    const dir = look.clone().sub(camPos).normalize();
    const dist = 26;
    const visH = 2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)) * dist;
    const visW = visH * aspect;
    // o conjunto tem ~6 × 5 unidades: cabe na altura (desktop) ou na largura (retrato)
    this.size = Math.min((visH * 0.5) / 5, (visW * 0.86) / 6.4);
    this.rig.scale.setScalar(this.size);
    const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
    this.up.crossVectors(right, dir).normalize();
    this.base.copy(camPos).addScaledVector(dir, dist).addScaledVector(this.up, visH * (aspect < 0.9 ? 0.12 : 0.19));
    this.rig.position.copy(this.base);
    this.rig.lookAt(camPos.clone().addScaledVector(this.up, visH * 0.14));
  }

  update(t: number, p: number) {
    const k = easeOut(seg(p, 0.4, 0.75));
    this.group.visible = k > 0.001;
    if (!this.group.visible) return;
    // sobe de baixo para o centro
    this.rig.position.copy(this.base).addScaledVector(this.up, -(1 - k) * 8 * this.size);
    this.desk.rotation.y = 0.18 + Math.sin(t * 0.4) * 0.04 + (1 - k) * 0.6;
    this.phone.rotation.y = -0.28 + Math.sin(t * 0.5 + 1) * 0.05 - (1 - k) * 0.8;
    this.phone.position.y = -0.35 + Math.sin(t * 0.9) * 0.06;
    this.ring.scale.setScalar(0.6 + k * 0.4);
    (this.ring.material as THREE.MeshBasicMaterial).opacity = k * (0.65 + Math.sin(t * 2) * 0.2);
  }
}
