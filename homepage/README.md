# UXDriven® — Do ruído ao produto

Site roteirizado por scroll: sete cenas que mudam de ambiente conforme a pessoa rola a página.

| Cena | O que acontece | Arquivo |
|---|---|---|
| 01 Ruído | Partículas soltas são puxadas pelo "U" (ímã) e formam a marca. O mouse também atrai o ruído. | `src/gl/particles.ts` |
| 02 Descobrir | Post-its de pesquisa se agrupam num mapa de afinidade (Confiança, Tempo, Clareza). | `src/gl/postits.ts` |
| 03 Desenhar | Tela dividida: celular 3D em cima (wireframe → UI), esteira de artefatos embaixo. | `src/gl/phone.ts` + HTML |
| 04 Construir | A câmera mergulha pela tela do celular; o terminal digita e os blocos da página se encaixam. | `src/gl/phone.ts`, `src/gl/blocks.ts` |
| 05 Time-lapse | A mesma tela em 5 estados (rabisco → IA) com crossfade. | HTML/CSS em `index.html` |
| 06 Evoluir | Núcleo conectado a LLMs, APIs, MCP, dados, agentes e automações; KPIs ilustrativos. | `src/gl/network.ts` |
| 07 Deploy | A mesma nuvem de partículas vira "v1.0". | `src/gl/particles.ts` |

O HUD no rodapé é o "contador de dias" da referência: `commit = round(1 + p × 247)` e versão `v0.1 → v1.0`.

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

- **Um canvas WebGL fixo** (`#gl`) atrás de todo o conteúdo; o texto é HTML real por cima (SEO, leitores de tela, seleção de texto).
- **Cada `.stage`** tem altura de várias telas e uma área `position: sticky`. `src/main.ts` calcula, a cada frame:
  - `p` — progresso dentro da cena (0 → 1), também exposto como a variável CSS `--p`;
  - `w` — presença da cena na tela (0 → 1), usada para fazer as cenas 3D entrarem e saírem.
- **Duração de cada cena:** variável `--len` (em alturas de tela) em `src/style.css`, ex.: `.s-lapse { --len: 4.4; }`.
- **Three.js é carregado sob demanda** (`import('./gl/engine')`) depois das fontes: o primeiro texto aparece sem esperar o 3D. O bundle inicial tem ~21 KB.
- **Scroll suave** com Lenis.

## Acessibilidade e performance

- `prefers-reduced-motion`: sem scroll suave, sem paralaxe nem ímã do mouse; as cenas continuam ligadas ao scroll (controladas pela pessoa).
- Sem WebGL: a classe `.no-gl` esconde o canvas e a página continua completa.
- DPR limitado a 1,5; metade das partículas no mobile; o renderer para de desenhar quando nenhuma cena 3D está visível (time-lapse, contato).
- Links de âncora, "pular para o contato", foco visível e formulário com rótulos.

## Antes de ir para produção

- **Formulário:** hoje só valida e mostra uma mensagem. Ligar a um endpoint (Formspree, Resend via função da Vercel, ou o CRM) em `src/main.ts`.
- **Fontes:** vêm do Google Fonts. Para o melhor LCP, hospedar localmente (ex.: `@fontsource/space-grotesk`).
- **Conteúdo:** os textos, os post-its, o conceito "Nova" e os KPIs são demonstrativos e estão sinalizados como tal na página.
- **Open Graph:** adicionar `og:image` e `og:title` no `index.html`.
