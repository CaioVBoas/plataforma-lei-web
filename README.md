# PLEI · Portal público, portal do docente e portal da organização

Organizações de fora da UFPE submetem problemas reais. O pedido passa por uma análise e as demandas aprovadas entram no cardápio. O docente do CIn propõe uma turma sua para uma delas; aceita a proposta, ela resolve o problema com a organização dentro do semestre.

**Antes de mudar qualquer tela, leia [`docs/fluxos.md`](docs/fluxos.md).** O inventário do que está pronto e do que falta está em [`docs/requisitos.md`](docs/requisitos.md). Ele é a especificação do produto: os três objetos, as seis etapas do projeto, as regras de negócio e as regras de design.

## Como rodar

```bash
npm install
cp .env.development.example .env.development
npm run dev
```

Para rodar em container Docker local (Nginx servindo o build estático na porta `8080`):

```bash
docker compose up --build -d
```

Em produção na VM do CIn (`/srv/plataforma-lei/web`), o container é orquestrado via `docker-compose.prod.yml` isolado do banco de dados (`/srv/plataforma-lei/db`) e da API (`/srv/plataforma-lei/api`), comunicando-se via rede Docker externa `plataforma_lei_net` e fazendo *reverse proxy* de `/api/*` para `http://plataforma_lei_api:3000/`.

| Script | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento do Vite |
| `npm run build` | Typecheck (`tsc -b`) + build de produção |
| `npm run lint` | Oxlint |

A página inicial (`/`) é o portal público do L.E.I. Para entrar como docente, use qualquer e-mail `@ufpe.br` ou `@cin.ufpe.br` com qualquer senha, ou crie uma conta em **Criar conta**. Para entrar como organização, escolha **Organização** na entrada e use qualquer e-mail e senha: a demonstração abre a conta do Hospital das Clínicas. Com `marcos.lima@exemplo.org.br` ela abre uma organização que ainda não informou o limite de turmas, para ver a pergunta do primeiro acesso (recarregar a página volta ao Hospital das Clínicas). Em **Criar conta** dá para cadastrar uma organização nova. O estudante aparece como "em breve".

## E-mails

O front não envia e-mail: o envio (nodemailer) fica na API, em `plataforma-lei-api`, e se configura lá (`MAIL_ENABLED`, `SMTP_*`, `MAIL_FROM`). Aqui não há variável de SMTP. O que o front faz:

- Nas telas de código (cadastro e recuperação de senha), se a API devolver `demoCode`, a tela mostra o código com o aviso de demonstração; sem `demoCode`, mostra o texto de e-mail enviado normal.
- Se o envio falhar, a API responde 503 e o `apiClient` mostra "Não foi possível enviar o e-mail agora".

## O produto em uma tela

| Item | Pergunta que responde |
| --- | --- |
| Portal público (`/`) | O que é o L.E.I. e como eu participo? |
| Início | O que eu preciso fazer hoje? |
| Avisos (sino da barra superior) | O que mudou e o que pede decisão minha? |
| Cardápio | Que problema a minha turma pode resolver? |
| Match Maker | Que demanda serve para esta turma? |
| Projetos | Em que pé estão os meus projetos? |
| Disciplinas | Quais turmas podem receber projeto? |
| Organizações | Com quem eu vou trabalhar? |
| Como funciona | Tutorial dentro do portal |
| Minha conta | Meus dados e minha foto |

**Portal da organização** (`/organizacao`):

| Item | Pergunta que responde |
| --- | --- |
| Início | O que pede minha atenção: ajuste do L.E.I., pergunta de docente, rascunho, etapa do projeto? |
| Avisos (sino) | O que mudou nas minhas demandas e projetos? |
| Demandas | Em que pé está cada pedido: em preparo, no cardápio, com turma ou concluído? |
| Submeter demanda | Como conto o problema para uma turma do CIn? |
| Projetos | Que turma está trabalhando no meu problema e em que etapa? |
| Perfil da organização | O que os docentes leem sobre nós e quem é o ponto focal? |

No cardápio, o docente escolhe uma demanda e propõe uma turma; a organização aceita ou recusa, até o limite de turmas que ela definiu. Toda turma aceita passa pelas mesmas seis etapas: revisar o plano, reunião de abertura, registro no SIGAA, entrega parcial, entrega final e encerramento. O registro no SIGAA transforma a proposta em projeto.

## Stack

React 19, TypeScript, Vite, Tailwind CSS v4, React Router, TanStack Query, React Hook Form e Zod.

## Arquitetura

```
src/
├── domain/          # Entidades e regras puras, sem React: calendário, compatibilidade, ciclo do projeto
├── assets/brand/    # Logotipo oficial em SVG (horizontal, empilhado, centralizado, caixa alta e símbolo). Ver o README da pasta
├── assets/portal/   # Fotos do portal público, do Início e da entrada, com origem e crédito no README
├── assets/covers/   # Capas de organizações e demandas, pelo id; crédito em lib/covers.ts
├── components/
│   ├── ui/          # Primitivos visuais sem regra de negócio (Page, ItemList, ActionMenu, UnderlineTabs, Modal…)
│   └── feedback/    # Aviso (toast) e estados de carregamento e erro
├── features/        # Uma pasta por área do portal
│   └── <feature>/
│       ├── *Page.tsx    # Telas ligadas às rotas, na raiz
│       ├── use*.ts      # Hook primário: queries e mutations do React Query
│       ├── *Api.ts      # Contrato com o backend (cada função tem o caminho da API e o do mock)
│       ├── types.ts
│       ├── components/  # Componentes da feature
│       └── utils/       # Apresentação: textos, rótulos e agrupamentos
├── layouts/         # Casca dos portais (portalLayout) e a configuração de cada perfil (teacherLayout, orgLayout)
├── mocks/           # Backend simulado: seed, banco em memória e handlers
├── routes/          # Rotas, caminhos (paths.ts) e guarda de autenticação
├── lib/             # Cliente HTTP, chaves do React Query e capas (covers.ts)
└── index.css        # Tokens visuais no @theme do Tailwind
```

| Feature | Telas |
| --- | --- |
| `home` | Início: próximos passos e demandas sugeridas |
| `demands` | Cardápio, detalhe da demanda e a janela "Propor para uma turma" |
| `projects` | `list/` (lista de projetos), `workspace/` (próximo passo, etapas, plano e organização) e `shared/` (o que outras telas usam) |
| `disciplines` | Disciplinas, cadastro e detalhe com as demandas que combinam |
| `matchMaker` | Match Maker: escolher a turma, ver as demandas que combinam e propor para a turma, com o mascote guiando |
| `organizations` | Organizações e detalhe com contato e histórico |
| `landing` | Portal público: abertura com fotos, perfis, boas-vindas, carrossel e como funciona |
| `notifications` | Sino e página de avisos, derivados do cardápio, dos projetos e do calendário |
| `orgPortal` | Portal da organização: Início, demandas (lista, detalhe com perguntas e formulário de envio em quatro etapas), projetos, perfil e avisos |
| `guide` | Como funciona |
| `account`, `auth`, `calendar` | Conta com foto, entrada e cadastro por perfil (docente e organização), calendário do semestre |

### Regras que valem para o projeto todo

- **Regra de negócio mora em `src/domain`.** O backend simulado e as telas usam as mesmas funções, então a regra não se repete nem diverge.
- **Páginas só falam com hooks.** Uma página nunca importa `mocks/` nem `lib/apiClient.ts` diretamente.
- **Features podem usar hooks e componentes de outra feature**, mas nunca os handlers do mock. Em `projects`, o que é usado de fora fica em `projects/shared/`.
- **Padrão de pastas:** página, hook primário, API e tipos na raiz da feature; subpasta só para `components/`, `utils/` e hooks auxiliares. Detalhes em [`docs/plano-reestruturacao-frontend.md`](docs/plano-reestruturacao-frontend.md).
- **Taxonomia de elementos:** rótulo estático e estado (no cardápio, com turma, combina, cabe no semestre) são `Tag`, com `tone` suave dos tokens, link de texto usa `textLinkClassName`, ação é `Button` (ou `buttonClassName` num `Link`) e menu de ações é `ActionMenu`. Contagem é texto puro, nunca pílula. Detalhes na seção 7 do [`docs/fluxos.md`](docs/fluxos.md).
- **Listas usam `ItemList` e `Item`:** âncora de 40px, até três linhas e linha inteira clicável. Link ou botão dentro do item leva `aboveRowLink`.
- **Datas só com `formatShortDate`** ("21 ago 2026").
- **Fotos com licença que exige crédito** levam o crédito junto da foto (`PhotoCreditLine`). Fotos esperando crédito ou autorização ficam em `image/pendentes`, fora do código.
- **Marca:** use só os SVGs de `src/assets/brand` pelo componente `BrandMark`; o favicon é o ícone da marca (`src/assets/brand/icone/plei-icone.svg`, copiado em `public/favicon.svg`).
- **Identidade visual:** paleta do CIn, nos arquivos de `src/assets/brand` (ver o `LEIA-ME.txt` de lá). Vermelho CIn (`accent`, `cin`) para ação e marca, Grafite (`brand`, `nav-active`) para identidade e "onde estou", Cinza claro (`canvas`, `brand-50`) nos fundos, branco como base. Regras 13 a 16 da seção 7 do `docs/fluxos.md`.
- **Cor, fonte, raio e movimento vêm dos tokens** do `index.css`. Não use hex solto nos componentes.
- **URLs só em `routes/paths.ts`, chaves de cache só em `lib/queryKeys.ts`.**
- **Arquivos em camelCase** (`projectPage.tsx`, `useProjects.ts`, `demandPresentation.ts`).
- **Comentários explicam o porquê**, não o que o código já diz.
- **Texto de interface sem travessão e sem emoji**, na linguagem da sala de aula ("propor para a turma", não "vincular demanda").

## Backend simulado e integração com a API

Por padrão o site chama a API real, em `VITE_API_URL` (no desenvolvimento, `http://localhost:3000`). Com `VITE_USE_MOCKS=true`, tudo responde pelos mocks, para demonstrar sem backend. Cada função dos `*Api.ts` tem os dois caminhos, então hooks, páginas e componentes não sabem de onde vem o dado.

No modo de demonstração, `src/mocks` faz o papel do backend. O `db.ts` guarda o estado em memória, semeado com as demandas reais do L.E.I. Os `handlers/` aplicam as regras de negócio e o `mockRequest` simula a latência de uma chamada HTTP. Recarregar a página volta ao cenário de demonstração, com a data fixa em 24 de agosto de 2026. O calendário de 2026.2 vem com todas as datas; entrando como docente com `sem.datas@cin.ufpe.br` ele fica só com o início, como quando as datas são definidas em cada turma. Entre as turmas de exemplo há uma com o prazo já vencido. Como os dois portais leem o mesmo banco em memória, dá para responder uma pergunta como organização, sair e entrar como docente (sem recarregar) para ver a resposta na demanda.

Trecho real de `src/features/demands/demandsApi.ts`:

```ts
export const getMenu = async (): Promise<Demand[]> => {
  if (mocksEnabled) return mockRequest(() => server.listMenu());
  const response = await apiClient.get<Demand[]>('/demands/menu');
  return response.data;
};
```

## O que ainda depende de decisão

- **Propor um projeto a uma organização**, sem partir de uma demanda do cardápio, ainda não tem fluxo. Por isso a página da organização não tem esse botão.
- **Ementa e carga horária** na tela da turma, e as ações de duplicar, pausar e arquivar disciplina, dependem do modelo `Course` da API (seção 5 do plano de reestruturação).
- A **análise da demanda** é simulada na demonstração: ela publica a demanda alguns segundos depois do envio. A análise por IA é da API. O match por IA também é da API e chega pronto em cada demanda. Sem ele, o Match Maker usa a compatibilidade contada de `src/domain/matching.ts`.
- O **portal dos estudantes** (participar da turma, contar horas) ainda não foi desenhado; entrada e cadastro mostram esse perfil como "em breve".
- O **plano gerado** vem do seed no modo de demonstração. Com a API, ele vem no próprio projeto, e as edições vão para `PATCH /projects/:id/plan`.
- O **calendário do semestre** vem da API, em `/calendar/current`. Quando ele traz só o início, como em 2027.1, o docente informa as outras datas em cada turma.
