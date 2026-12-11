import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { appTexture, canvasTex, siteTexture } from './textures';
import { WORLD } from './timeline';
import type { Env, Frame } from './types';

/** 04 · Vitrine: quatro pedestais, um para cada frente do estúdio. A câmera orbita de um ao outro. */

function chipTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#121618'; c.fillRect(0, 0, 512, 512);
  c.strokeStyle = 'rgba(215,255,95,.55)'; c.lineWidth = 4;
  for (let i = 0; i < 10; i++) {
    c.beginPath(); const y = 40 + i * 48; c.moveTo(0, y); c.lineTo(120 + (i % 3) * 20, y); c.lineTo(160 + (i % 3) * 20, y + 20); c.stroke();
    c.beginPath(); c.moveTo(512, y); c.lineTo(392 - (i % 3) * 20, y); c.lineTo(352 - (i % 3) * 20, y - 20); c.stroke();
  }
  c.fillStyle = '#1c2226'; c.beginPath(); c.roundRect(156, 156, 200, 200, 24); c.fill();
  c.strokeStyle = '#d7ff5f'; c.lineWidth = 6; c.stroke();
  c.fillStyle = '#d7ff5f'; c.font = '700 64px "Space Grotesk", Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('MCP', 256, 256);
  return canvasTex(cv);
}

export class Showcase implements Env {
  group = new THREE.Group();
  center = new THREE.Vector3((WORLD.pedestals[0] + WORLD.pedestals[3]) / 2, 0, 0);
  radius = 34;
  private items: THREE.Object3D[] = [];
  private rings: THREE.Mesh[] = [];
  private aiRings: THREE.Mesh[] = [];

  constructor() {
    const pedMat = new THREE.MeshStandardMaterial({ color: '#171b1e', metalness: .4, roughness: .35 });
    const ringMat = new THREE.MeshBasicMaterial({ color: '#d7ff5f' });
    const back = new THREE.Mesh(new THREE.CylinderGeometry(30, 30, 12, 64, 1, true, Math.PI * 0.75, Math.PI * 0.5), new THREE.MeshStandardMaterial({ color: '#0e1114', side: THREE.BackSide, roughness: 1 }));
    back.position.set(this.center.x, 3, 24); this.group.add(back);
    const barMat = new THREE.MeshBasicMaterial({ color: '#8c81fb' });

    WORLD.pedestals.forEach((x, i) => {
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.75, 1.6, 48), pedMat);
      ped.position.set(x, -1.2, 0);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.03, 8, 64), ringMat);
      ring.rotation.x = Math.PI / 2; ring.position.set(x, -0.38, 0);
      this.rings.push(ring);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 7, 0.06), barMat);
      bar.position.set(x, 1.5, -5.5);
      const light = new THREE.PointLight(i % 2 ? '#8c81fb' : '#d7ff5f', 14, 7); light.position.set(x, 2.8, 2.2);
      this.group.add(ped, ring, bar, light);
    });

    // 1 · Sites e landing pages: um browser
    const browser = new THREE.Group();
    browser.add(new THREE.Mesh(new RoundedBoxGeometry(3.4, 2.3, 0.12, 4, 0.1), new THREE.MeshStandardMaterial({ color: '#202629', metalness: .4, roughness: .4 })));
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.95), new THREE.MeshBasicMaterial({ map: siteTexture() }));
    scr.position.set(0, -0.08, 0.065); browser.add(scr);
    ['#fa997d', '#d7ff5f', '#8c81fb'].forEach((c, j) => {
      const dot = new THREE.Mesh(new THREE.CircleGeometry(0.045, 16), new THREE.MeshBasicMaterial({ color: c }));
      dot.position.set(-1.5 + j * 0.14, 1.02, 0.065); browser.add(dot);
    });
    // 2 · UX/UI: o app
    const phone = new THREE.Group();
    phone.add(new THREE.Mesh(new RoundedBoxGeometry(1.25, 2.55, 0.14, 4, 0.18), new THREE.MeshStandardMaterial({ color: '#1a1f22', metalness: .6, roughness: .3 })));
    const ps = new THREE.Mesh(new THREE.PlaneGeometry(1.13, 2.42), new THREE.MeshBasicMaterial({ map: appTexture(360).tex, transparent: true }));
    ps.position.z = 0.075; phone.add(ps);
    // 3 · Engenharia: um módulo/chip com pinos
    const chip = new THREE.Group();
    const chipBody = new THREE.Mesh(new RoundedBoxGeometry(2, 0.3, 2, 3, 0.08), [
      new THREE.MeshStandardMaterial({ color: '#1a1f22' }), new THREE.MeshStandardMaterial({ color: '#1a1f22' }),
      new THREE.MeshStandardMaterial({ map: chipTexture() }), new THREE.MeshStandardMaterial({ color: '#1a1f22' }),
      new THREE.MeshStandardMaterial({ color: '#1a1f22' }), new THREE.MeshStandardMaterial({ color: '#1a1f22' }),
    ]);
    chip.add(chipBody);
    const pinGeo = new THREE.BoxGeometry(0.08, 0.06, 0.3), pinMat = new THREE.MeshStandardMaterial({ color: '#c9cfd3', metalness: .9, roughness: .2 });
    for (let s = 0; s < 4; s++) for (let j = 0; j < 8; j++) {
      const pin = new THREE.Mesh(pinGeo, pinMat);
      const o = -0.84 + j * 0.24;
      const a = (s * Math.PI) / 2;
      pin.position.set(Math.cos(a) * 1.12 + Math.sin(a) * o, -0.08, Math.sin(a) * 1.12 - Math.cos(a) * o);
      pin.rotation.y = -a + Math.PI / 2; chip.add(pin);
    }
    chip.rotation.x = 0.55;
    // 4 · IA: núcleo com anéis
    const ai = new THREE.Group();
    ai.add(new THREE.Mesh(new THREE.SphereGeometry(0.55, 48, 32), new THREE.MeshStandardMaterial({ color: '#f0f3ea', emissive: '#f0f3ea', emissiveIntensity: .3 })));
    ['#d7ff5f', '#8c81fb', '#fa997d'].forEach((c, j) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95 + j * 0.28, 0.025, 8, 96), new THREE.MeshBasicMaterial({ color: c }));
      ring.rotation.set(j * 0.9, j * 0.5, 0); ai.add(ring); this.aiRings.push(ring);
    });

    [browser, phone, chip, ai].forEach((o, i) => {
      o.position.set(WORLD.pedestals[i], 0.9, 0);
      this.items.push(o); this.group.add(o);
    });
  }

  update(f: Frame) {
    const t = f.t;
    this.items.forEach((o, i) => {
      o.position.y = 0.9 + Math.sin(t * 0.9 + i) * 0.08;
      if (i === 0 || i === 1) o.rotation.y = Math.sin(t * 0.4 + i) * 0.25;
      if (i === 2) o.rotation.y = t * 0.3;
    });
    this.aiRings.forEach((r, j) => { r.rotation.x += 0.004 * (j + 1); r.rotation.y += 0.006 * (3 - j); });
    // o pedestal da vez acende mais
    const cur = Math.min(3, Math.floor(f.ch.showcase * 4.25));
    this.rings.forEach((r, i) => r.scale.setScalar(i === cur ? 1.04 + Math.sin(t * 3) * 0.02 : 1));
  }
}
