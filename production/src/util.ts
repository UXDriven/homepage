export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Progresso local 0→1 de `p` dentro do trecho [a, b]. */
export const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeIn = (t: number) => t * t * t;
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isMobile = () => innerWidth < 760;

/** Gerador pseudo-aleatório com semente: a cena fica igual a cada visita. */
export function rng(seed = 7) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export const C = {
  bg: '#080a0b', panel: '#15191b', text: '#f0f3ea', muted: '#9aa39e',
  lime: '#d7ff5f', purple: '#8c81fb', peach: '#fa997d',
};
