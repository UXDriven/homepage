# UXDriven® — Do ruído ao produto (v2)

Site roteirizado por scroll: uma câmera atravessa um **mundo 3D contínuo** com nove ambientes.
Nada aparece e some na frente de uma câmera parada: os ambientes ficam em lugares diferentes do mundo e a câmera viaja entre eles.

| # | Ambiente | Movimento de câmera | Arquivo |
|---|---|---|---|
| 01 | Ruído → marca (partículas puxadas pelo "U") | parada, depois recua e vira | `src/world/particles.ts` |
| 02 | Sala de pesquisa (post-its viram mapa de afinidade) | travelling ao longo da parede | `src/world/env-research.ts` |
| 03 | Fábrica de componentes (wireframe entra, componente sai) | acompanha a esteira | `src/world/env-factory.ts` |
| 04 | Vitrine com os 4 serviços | órbita de pedestal em pedestal | `src/world/env-showcase.ts` |
| 05 | Monólito na cidade (o "prédio") | aproximação e mergulho pela tela | `src/world/env-monolith.ts` |
| 06 | Dentro do produto (blocos se montando + terminal) | corte escondido pelo flash | `src/world/env-inside.ts` |
| 07 | Time-lapse da mesma tela (HTML) | deriva lenta | `index.html` |
| 08 | Sala de controle (núcleo + LLMs, APIs, MCP…) | subida vertical pelo "poço" | `src/world/env-inside.ts` |
| 09 | Deploy: vista aérea do mundo inteiro e o produto final (mockups desktop + mobile) sobe na frente da câmera | recuo aéreo | `src/world/final.ts` |

O HUD no rodapé é o "contador de dias" da referência: `commit = round(1 + p × 247)` e versão `v0.1 → v1.0`.

## Ajustar o roteiro

Tudo fica em `src/world/timeline.ts`:

- `CHAPTERS`: ordem e duração de cada capítulo (em alturas de tela).
- `KEYS`: paradas da câmera — `pos` (onde está), `look` (para onde olha), `fov` (lente) e `subj` (o que centralizar no mobile).
- `WORLD`: onde cada ambiente está no mundo.

Abra o site com `?debug` (ex.: `localhost:5173/?debug`) para ver o progresso de cada capítulo e a posição da câmera, e copiar os números para uma parada nova.

## Rodar

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # gera dist/ (o que a Vercel publica)
npm run build:single  # um único index.html, só para preview/aprovação
```

## Publicar (GitHub + Vercel)

1. `git init && git add . && git commit -m "v1"` e suba para um repositório no GitHub.
2. Na Vercel: **Add New → Project → Import** o repositório. O `vercel.json` já define Vite, `npm run build` e `dist/`.
3. Cada push na `main` publica em produção; cada PR ganha uma URL de preview.

## Como funciona

- **Um canvas WebGL fixo** (`#gl`) e um mundo só; o texto é HTML real em painéis fixos por cima (SEO, leitores de tela, seleção de texto).
- **`.track`** só dá altura ao scroll. `src/main.ts` converte o scroll em progresso global `g` e no progresso de cada capítulo; cada painel tem uma janela `data-in`/`data-out`.
- **Câmera** (`src/world/camera.ts`): interpola entre as paradas com suavização; nos cortes e saltos grandes, pula direto. No retrato, recua e centraliza o `subj`.
- **Atmosfera por ambiente**: cor do céu e névoa mudam na virada de cada capítulo (`ATMOS` em `engine.ts`).
- **Só desenha o que está perto**: cada ambiente tem centro e raio; longe da câmera, fica invisível (no deploy, tudo aparece).
- **Three.js é carregado sob demanda** (`import('./world/engine')`) depois das fontes: o bundle inicial tem ~23 KB.
- **Scroll suave** com Lenis.

## Acessibilidade e performance

- `prefers-reduced-motion`: sem scroll suave, sem paralaxe nem ímã do mouse; as cenas continuam ligadas ao scroll (controladas pela pessoa).
- Sem WebGL: a classe `.no-gl` esconde o canvas e os painéis viram uma página comum, um abaixo do outro.
- DPR limitado a 1,5; metade das partículas no mobile; a cidade usa `InstancedMesh` (um draw call); o renderer para quando o contato cobre o canvas.
- Links de âncora, "pular para o contato", foco visível e formulário com rótulos.

## Antes de ir para produção

- **Formulário:** hoje só valida e mostra uma mensagem. Ligar a um endpoint (Formspree, Resend via função da Vercel, ou o CRM) em `src/main.ts`.
- **Fontes:** vêm do Google Fonts. Para o melhor LCP, hospedar localmente (ex.: `@fontsource/space-grotesk`).
- **Conteúdo:** os textos, os post-its, o conceito "Nova" e os KPIs são demonstrativos e estão sinalizados como tal na página.
- **Open Graph:** adicionar `og:image` e `og:title` no `index.html`.
