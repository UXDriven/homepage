import * as THREE from 'three';
import { rng } from '../util';

/**
 * Cena 01. Partículas soltas (o ruído) são puxadas pelo "U" do símbolo — que tem forma de ímã —
 * até formarem a marca. Equivalente à letra-objeto da VIGA (a viga erguida pelo guindaste).
 */

const LOGO_U = 'M17 19V53C17 73 30 85 50 85C70 85 83 73 83 53V19';
const LOGO_T = 'M50 17V32';

interface Sample { pts: Float32Array; cols: Float32Array; ratio: number }

/** Desenha num canvas e devolve pixels preenchidos, normalizados pela altura (y para cima). */
function sample(draw: (ctx: CanvasRenderingContext2D, W: number, H: number) => void, W: number, H: number, step: number): Sample {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d', { willReadFrequently: true })!;
  draw(ctx, W, H);
  const data = ctx.getImageData(0, 0, W, H).data;
  const p: number[] = []; const c: number[] = [];
  let minX = W, maxX = 0, minY = H, maxY = 0;
  for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) {
    const i = (y * W + x) * 4;
    if (data[i + 3] > 140) {
      p.push(x, y); c.push(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255);
      if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
  }
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, bh = maxY - minY || 1;
  const pts = new Float32Array(p.length);
  for (let i = 0; i < p.length; i += 2) { pts[i] = (p[i] - cx) / bh; pts[i + 1] = -(p[i + 1] - cy) / bh; }
  return { pts, cols: new Float32Array(c), ratio: (maxX - minX) / bh };
}

function drawLogo(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const s = H * 0.82 / 100;
  ctx.font = `700 ${Math.round(H * 0.62)}px "Space Grotesk", Arial, sans-serif`;
  const text = 'uxdriven.';
  const tw = ctx.measureText(text).width;
  const total = 100 * s + H * 0.12 + tw;
  const x0 = (W - total) / 2, y0 = (H - 100 * s) / 2;
  ctx.save(); ctx.translate(x0, y0); ctx.scale(s, s);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#d7ff5f'; ctx.lineWidth = 12; ctx.stroke(new Path2D(LOGO_U));
  ctx.lineWidth = 7; ctx.stroke(new Path2D(LOGO_T));
  ctx.fillStyle = '#f0f3ea'; ctx.beginPath(); ctx.arc(50, 50, 9, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#f0f3ea'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x0 + 100 * s + H * 0.12, H * 0.5 + H * 0.02);
}

const vert = /* glsl */ `
attribute vec3 aChaos; attribute vec3 aLogo; attribute vec3 aColor; attribute float aRand;
uniform float uM1, uTime, uSize, uPix, uMag, uScaleA;
uniform vec2 uMouse; uniform vec3 uOffA;
varying vec3 vColor; varying float vA;
float e(float t){ return t < .5 ? 4.*t*t*t : 1. - pow(-2.*t + 2., 3.) / 2.; }
void main(){
  float d1 = e(clamp(uM1 * 1.45 - aRand * .45, 0., 1.));
  vec3 chaos = aChaos;
  chaos.x += sin(uTime * .35 + aRand * 40.) * .35;
  chaos.y += cos(uTime * .28 + aRand * 31.) * .35;
  vec3 logo = aLogo * uScaleA + uOffA;
  vec3 p = mix(chaos, logo, d1);
  p.xy += vec2(sin(uTime * 1.3 + aRand * 20.), cos(uTime * 1.1 + aRand * 17.)) * .012;
  vec2 toM = uMouse - p.xy;
  p.xy += toM * smoothstep(2.6, 0., length(toM)) * .55 * uMag * (1. - d1);
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * uPix * (.55 + aRand * .9) * (1. + (1. - d1) * .4) * 10. / -mv.z;
  vColor = mix(aColor * .8 + vec3(.05), aColor, d1);
  vA = mix(.42, 1., d1);
}`;
const frag = /* glsl */ `
uniform float uAlpha; varying vec3 vColor; varying float vA;
void main(){
  float r = length(gl_PointCoord - .5);
  if (r > .5) discard;
  gl_FragColor = vec4(vColor, smoothstep(.5, .12, r) * vA * uAlpha);
}`;

export class Particles {
  obj: THREE.Points;
  mat: THREE.ShaderMaterial;
  logo: Sample;

  constructor(count: number, pixelRatio: number) {
    this.logo = sample(drawLogo, 1600, 360, 2);
    const r = rng(11);
    const chaos = new Float32Array(count * 3), logo = new Float32Array(count * 3);
    const col = new Float32Array(count * 3), rand = new Float32Array(count);
    const nl = this.logo.pts.length / 2;
    for (let i = 0; i < count; i++) {
      // ruído: espalhado por uma caixa maior que a tela (escala aplicada no update)
      chaos[i * 3] = (r() - .5) * 2; chaos[i * 3 + 1] = (r() - .5) * 2; chaos[i * 3 + 2] = (r() - .5) * 6 - 1;
      const li = Math.floor(r() * nl);
      logo[i * 3] = this.logo.pts[li * 2] + (r() - .5) * .006; logo[i * 3 + 1] = this.logo.pts[li * 2 + 1] + (r() - .5) * .006;
      col[i * 3] = this.logo.cols[li * 3]; col[i * 3 + 1] = this.logo.cols[li * 3 + 1]; col[i * 3 + 2] = this.logo.cols[li * 3 + 2];
      // um pouco de roxo e pêssego no ruído para lembrar a paleta
      const t = r(); if (t < .06) { col[i * 3] = .55; col[i * 3 + 1] = .5; col[i * 3 + 2] = .98; } else if (t < .09) { col[i * 3] = .98; col[i * 3 + 1] = .6; col[i * 3 + 2] = .49; }
      rand[i] = r();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(chaos.slice(), 3));
    g.setAttribute('aChaos', new THREE.BufferAttribute(chaos, 3));
    g.setAttribute('aLogo', new THREE.BufferAttribute(logo, 3));
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aRand', new THREE.BufferAttribute(rand, 1));
    this.mat = new THREE.ShaderMaterial({
      vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false,
      uniforms: {
        uM1: { value: 0 }, uTime: { value: 0 }, uSize: { value: 4.4 }, uPix: { value: pixelRatio },
        uMag: { value: 1 }, uScaleA: { value: 1 }, uAlpha: { value: 1 },
        uMouse: { value: new THREE.Vector2(99, 99) }, uOffA: { value: new THREE.Vector3() },
      },
    });
    this.obj = new THREE.Points(g, this.mat);
    this.obj.frustumCulled = false;
  }

  /** Ruído espalhado numa caixa em volta da origem; a marca fica no centro (mundo fixo). */
  layout(chaosW: number, chaosH: number, logoWidth: number) {
    const a = this.obj.geometry.getAttribute('aChaos') as THREE.BufferAttribute;
    const base = this.baseChaos ??= (a.array as Float32Array).slice();
    const arr = a.array as Float32Array;
    for (let i = 0; i < arr.length; i += 3) { arr[i] = base[i] * chaosW; arr[i + 1] = base[i + 1] * chaosH; arr[i + 2] = base[i + 2] * 1.6; }
    a.needsUpdate = true;
    this.mat.uniforms.uScaleA.value = logoWidth / this.logo.ratio;
    this.mat.uniforms.uOffA.value.set(0, 2.3, 0);
  }

  update(t: number, m1: number, alpha: number, mouse: THREE.Vector2) {
    const u = this.mat.uniforms;
    this.obj.visible = alpha > 0.005;
    u.uM1.value = m1; u.uTime.value = t; u.uAlpha.value = alpha;
    u.uMouse.value.copy(mouse);
  }
  private baseChaos?: Float32Array;
}
