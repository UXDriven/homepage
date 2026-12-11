/**
 * Roteiro: capítulos (duração em alturas de tela) e o trilho da câmera.
 * Para ajustar um enquadramento, mude a parada aqui e confira com ?debug na URL.
 */

export type ChapterId = 'noise' | 'research' | 'factory' | 'showcase' | 'monolith' | 'build' | 'lapse' | 'control' | 'deploy';

export const CHAPTERS: { id: ChapterId; name: string; len: number }[] = [
  { id: 'noise', name: '01 / Ruído', len: 2.6 },
  { id: 'research', name: '02 / Descobrir', len: 3 },
  { id: 'factory', name: '03 / Desenhar', len: 3.4 },
  { id: 'showcase', name: '04 / O que fazemos', len: 4.6 },
  { id: 'monolith', name: '05 / O produto', len: 3.2 },
  { id: 'build', name: '06 / Construir', len: 3 },
  { id: 'lapse', name: '07 / Time-lapse', len: 4 },
  { id: 'control', name: '08 / Evoluir', len: 3 },
  { id: 'deploy', name: '09 / Deploy', len: 3.2 },
];

export const TOTAL = CHAPTERS.reduce((n, c) => n + c.len, 0);

/** início e fim de cada capítulo no progresso global (0→1) */
export const RANGES = (() => {
  const r = {} as Record<ChapterId, [number, number]>;
  let acc = 0;
  for (const c of CHAPTERS) { r[c.id] = [acc / TOTAL, (acc + c.len) / TOTAL]; acc += c.len; }
  return r;
})();

export const toGlobal = (id: ChapterId, p: number) => RANGES[id][0] + (RANGES[id][1] - RANGES[id][0]) * p;

type V3 = [number, number, number];
/** pos: onde a câmera está · look: para onde olha · subj: o que centralizar no mobile (opcional) */
export interface Key { t: number; pos: V3; look: V3; fov: number; subj?: V3; exact?: boolean }

const k = (id: ChapterId, p: number, pos: V3, look: V3, fov = 40, subj?: V3): Key => ({ t: toGlobal(id, p), pos, look, fov, subj });

// Coordenadas dos ambientes no mundo
export const WORLD = {
  noise: [0, 0, 0] as V3,
  research: [42, 0, 0] as V3,      // parede de post-its de x 28 a 56
  factory: [84, 0, 0] as V3,       // esteira de x 62 a 106, portal em x 84
  pedestals: [126, 136, 146, 156], // vitrine
  monolith: [200, 7, -20] as V3,   // o "prédio": um celular de 18 unidades de altura
  inside: [262, 0.6, 0] as V3,     // dentro do produto
  control: [267.5, 30, 0] as V3,   // sala de controle, acima de "dentro"
};

const showcaseKeys: Key[] = [k('showcase', 0, [117, 2.6, 11], [126, 0.6, 0], 42, [126, 0.6, 0])];
WORLD.pedestals.forEach((x, i) => {
  const side = i % 2 === 0 ? 1 : -1; // alterna o lado: a câmera "orbita" de um pedestal ao outro
  const pose: [V3, V3] = [[x + side * 3.6, 1.4, 6.6], [x - side * 0.4, 0.7, 0]];
  showcaseKeys.push(k('showcase', 0.07 + i * 0.235, ...pose, 38, [x, 0.7, 0]));
  showcaseKeys.push(k('showcase', 0.17 + i * 0.235, pose[0], pose[1], 38, [x, 0.7, 0]));
});
showcaseKeys.push(k('showcase', 1, [168, 4, 18], [190, 7, -12], 44));

export const KEYS: Key[] = [
  // 01 · ruído: parada, depois recua e vira para a direita
  k('noise', 0, [0, 0, 17], [0, 0.3, 0], 40),
  k('noise', 0.88, [0, 0.8, 15.5], [0, 1.1, 0], 40),
  k('noise', 1, [11, 1.6, 21], [22, 0.6, 0], 42),
  // 02 · sala de pesquisa: travelling ao longo da parede
  k('research', 0, [29, 1.6, 9.5], [32, 1.8, 0], 40, [33, 2, 0]),
  k('research', 0.38, [37, 1.8, 9.8], [39, 1.9, 0], 40, [40, 2.2, 0]),
  k('research', 0.78, [43, 1.4, 20], [43, 2.2, 0], 40, [42, 2.4, 0]),
  k('research', 1, [55, 1.6, 13], [62, 0, 0], 42),
  // 03 · fábrica: a câmera acompanha a esteira
  k('factory', 0, [64, 2.8, 8.5], [69, -0.6, 0], 42, [70, -0.4, 0]),
  k('factory', 0.5, [79.5, 1.5, 6.6], [84, -0.2, 0], 40, [84, 0, 0]),
  k('factory', 1, [100, 3, 9], [105, -0.6, 0], 42, [104, -0.4, 0]),
  // 04 · vitrine
  ...showcaseKeys,
  // 05 · monólito: aproximação e mergulho pela tela
  k('monolith', 0, [179, 3, 34], [200, 7, -20], 46),
  k('monolith', 0.45, [195, 4.5, 12], [200, 7.4, -20], 42),
  { ...k('monolith', 0.8, [200, 7, -11], [200, 7, -20], 40), exact: true },
  { ...k('monolith', 1, [200, 7, -19.25], [200, 7, -30], 40), exact: true },
  // 06 · dentro do produto (corte escondido pelo flash)
  k('build', 0, [257, 1.2, 13], [260, 0.6, 0], 40, [262, 0.6, 0]),
  k('build', 1, [261.5, 1.6, 10], [262, 0.6, 0], 40, [263, 0.6, 0]),
  // 07 · time-lapse: deriva lenta
  k('lapse', 0, [261.5, 1.6, 10], [262, 0.6, 0], 40, [263, 0.6, 0]),
  k('lapse', 1, [266, 3, 15], [263, 0.6, 0], 42, [263, 0.6, 0]),
  // 08 · sala de controle: subida vertical
  k('control', 0, [265, 6, 14], [265, 8, 0], 42),
  k('control', 0.4, [264, 29, 13], [265.5, 30, 0], 40, [267.5, 30, 0]),
  k('control', 1, [262.5, 30.5, 11], [265.5, 30, 0], 40, [267.5, 30, 0]),
  // 09 · deploy: recuo aéreo mostrando o mundo inteiro
  k('deploy', 0, [250, 48, 45], [222, 14, 0], 46),
  k('deploy', 0.55, [140, 125, 160], [130, 0, -5], 48),
  k('deploy', 1, [140, 125, 160], [130, 0, -5], 48),
].sort((a, b) => a.t - b.t);

/** Saltos instantâneos (cortes): a câmera não desliza entre estes dois pontos. */
export const CUT_AT = RANGES.build[0];
