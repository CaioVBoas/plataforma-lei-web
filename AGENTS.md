# AGENTS.md

Instruções para quem programa com IA neste repositório (Claude Code, Codex, Cursor e outros). O resto do contexto está no [README](README.md) e em `docs/`. Este arquivo não repete o que já está lá.

## O que é

Frontend da Plataforma LEI (L.E.I., CIn/UFPE). Tem o portal público, o portal do docente e o portal da organização. O backend é o [plataforma-lei-api](https://github.com/CaioVBoas/plataforma-lei-api), em NestJS e Prisma. Feito em React 19, TypeScript e Vite 8, com Tailwind 4, React Router, TanStack Query, React Hook Form, Zod e Axios.

**O fluxo do LEI em um parágrafo.** Uma organização (ONG, órgão público, coletivo ou unidade da UFPE) conta um problema real em linguagem leiga: é a **demanda**. A IA faz a **triagem** e compara a demanda com as ementas, para ordenar o **cardápio** de cada docente e indicar as que mais combinam. O docente envia uma **proposta** com uma **turma**. A organização aceita ou recusa, e cada aceite conta no limite de turmas dela. Depois do aceite, os dois combinam escopo, entregas e datas no **painel**. O registro no SIGAA transforma a proposta em **projeto** e trava o plano. Depois vêm a entrega parcial, a entrega final e a confirmação da organização.

Este é o fluxo decidido. Enquanto os PRs dele não entrarem, a `develop` ainda tem a reserva de 7 dias e publica a demanda sem triagem.

O glossário está no `AGENTS.md` da API. Aqui no código, a turma se chama `discipline`. Nos textos da interface, use "turma".

## Como trabalhar

- **Entenda antes de mudar.** Leia os arquivos que a tarefa toca e o card do Jira. Se faltar informação que muda o que vai ser feito, pergunte antes de escrever código.
- **Faça um plano antes de tarefas que não são triviais.** Para mudanças em mais de um arquivo, regra de negócio nova ou mudança de contrato com a outra ponta, escreva um plano curto e mostre antes de começar. O plano diz o objetivo, os passos em ordem, os arquivos de cada passo, como verificar cada um e o que fica de fora. Para mudanças grandes, use o OpenSpec (`/opsx:propose`).
- **Trabalhe em passos pequenos.** Um passo por vez, verificado antes do próximo. Se o plano mudar no meio, diga o que mudou e por quê.
- **Use o modelo mais barato que resolve.** Busca no código, leitura de arquivos, resumos e mudanças mecânicas vão para um subagente ou modelo menor (Haiku, Sonnet ou equivalente). Guarde o modelo maior para desenho, regra de negócio e revisão.
- **Não paralelize o que mexe nos mesmos arquivos.** Agentes em paralelo só para tarefas independentes.
- **Verifique antes de dizer que terminou.** Rode os comandos da seção abaixo e diga o resultado. O que não deu para verificar, diga também.
- **Não invente.** Nome de função, rota, campo ou comando só depois de achar no código ou na documentação.

## Comandos

Use Node 22, a mesma versão da CI.

```bash
npm install
cp .env.development.example .env.development
npm run dev      # Vite em http://localhost:5173
npm run lint     # oxlint
npm run build    # tsc -b + vite build
```

Antes de dizer que uma tarefa está pronta, `npm run lint` e `npm run build` têm que passar. A CI roda os dois e ainda monta a imagem Docker.

Ainda não há testes neste repositório, nem ferramenta de teste instalada. Não instale uma sem combinar com o time. Quando os testes vierem, começam por `src/domain`, que só tem funções puras.

## Onde fica cada coisa

- `src/domain`: regras de negócio puras, sem React. Telas e mocks usam as mesmas funções.
- `src/features/<feature>`: uma pasta por área do portal, com a página (`*Page.tsx`), o hook (`use*.ts`), o contrato com o backend (`*Api.ts`) e os tipos.
- `src/components/ui`: componentes visuais sem regra de negócio.
- `src/mocks`: backend simulado, com seed, banco em memória e handlers.
- `src/routes/paths.ts`: todas as URLs. `src/lib/queryKeys.ts`: todas as chaves de cache.
- `openspec/`: propostas de mudança no formato OpenSpec. Os comandos `/opsx:*` ficam em `.claude/`.

O mapa completo está na seção "Arquitetura" do README.

## API e mocks

- Por padrão o front chama a API real em `VITE_API_URL`. Com `VITE_USE_MOCKS=true`, tudo responde pelos mocks. A demonstração sem backend depende disso.
- Os `*Api.ts` são a única fronteira com o backend. Cada função tem o caminho da API e o do mock. Ao mudar uma chamada, mude os dois.
- O contrato de cada endpoint é o Swagger da API, em `http://localhost:3000/docs`. Os ids trafegam como string, exceto em `projects`: lá a API usa números, e a conversão fica em `src/features/projects/shared/api`.
- Páginas falam só com hooks. Nunca importe `mocks/` nem `lib/apiClient` numa página.

## Regras de código

As regras que valem para o projeto todo estão no README, em "Regras que valem para o projeto todo". As que mais escapam:

- Regra de negócio fica em `src/domain`, nunca na tela.
- Arquivos em camelCase (`projectPage.tsx`, `useProjects.ts`).
- Cor, fonte, raio e movimento vêm dos tokens de `src/index.css`. Nada de hex solto em componente.
- Datas só com `formatShortDate`.
- Texto de interface sem travessão e sem emoji, na linguagem da sala de aula ("propor para a turma", não "vincular demanda").
- Comentário explica o porquê, não o que o código já diz.

Antes de mudar uma tela, leia `docs/fluxos.md`. As regras de design estão na seção 7. O que está pronto e o que falta está em `docs/requisitos.md`. Se os docs divergirem do código ou do Swagger, valem o código e o Swagger. Avise sobre a divergência.

## Git e PRs

- Branch a partir da `develop`, com o código do Jira no nome (ex.: `PLEI-42`).
- Commits no padrão `tipo(escopo): descrição (PLEI-XX)`, em português. Exemplo: `feat(demands): filtrar por nível (PLEI-42)`.
- PR pequeno, para a `develop`, com uma tarefa por PR.
- Nunca faça commit de `.env.development`, `.env.production` ou qualquer segredo. Só os arquivos `*.example` vão para o repositório.
- A IA só faz commit ou push com autorização explícita de quem está conduzindo a tarefa.
