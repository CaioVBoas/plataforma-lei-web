# Fluxos do PLEI: portal do docente e portal da organização

Este documento é a especificação do produto. Se uma tela contradiz o que está aqui, a tela está errada.

## 1. O que a plataforma faz

Organizações de fora da UFPE (órgãos públicos, organizações sociais, coletivos) publicam **demandas**: problemas reais que precisam de solução. O pedido passa por uma análise automática e as demandas aprovadas entram no **cardápio**. Um docente do CIn escolhe uma demanda e a propõe para uma **turma** que está lecionando; a organização aceita ou recusa. A turma resolve o problema com a organização **dentro do semestre da turma**.

Não é um projeto de extensão comum, com edital, bolsista e prazo próprio. O projeto vive no calendário da turma: começa quando a turma começa e termina quando a turma termina.

Referências de mercado que usam o mesmo modelo: [Riipen](https://help.riipen.com/en/articles/7339520-matching-your-experience-with-projects), em que o parceiro publica o projeto e o docente o encaixa no curso, e [EPICS](https://engineering.purdue.edu/EPICS), em que o escopo é definido com o parceiro nas primeiras semanas e aceito por ele antes da execução.

## 2. Três objetos, uma linha do tempo

A versão anterior tinha cinco objetos com ciclos próprios: demanda, reserva, proposta, projeto e prática. O docente precisava entender como um virava o outro. Agora são três. A proposta e o projeto são o **mesmo registro**, em momentos diferentes: o docente propõe uma turma, a organização aceita ou recusa, e o registro no SIGAA transforma a proposta em projeto. Antes do registro a tela diz "proposta"; depois, "projeto".

| Objeto | O que é | Estados |
| --- | --- | --- |
| **Demanda** | Problema publicado por uma organização, que pode ter vários projetos ao longo do tempo | No cardápio, ou fora dele porque a organização está no limite de turmas |
| **Turma** | Cadeira que o docente leciona no semestre | Semestre atual ou anterior |
| **Projeto** | Uma turma pedindo ou trabalhando numa demanda | Enviada, Em negociação, Registrado, Pausado, Recusada, Desistência |

```
  docente propõe          organização aceita           docente registra no SIGAA
 ───────────────▶ Enviada ───────────────────▶ Em negociação ──────────────────▶ Registrado
                    │  │                              │
                    │  └── organização recusa ──▶ Recusada
                    └──── docente desiste ──┐         │ docente ou organização desiste
                                            ▼         ▼
                                             Desistência
```

As transições permitidas ficam numa função só, `transition` (`src/domain/projectLifecycle.ts`). Registrado, Recusada e Desistência não voltam. Recusa e desistência ficam guardadas com quem encerrou, a data e o motivo (opcional, até 500 caracteres), não ocupam lugar e não entram no histórico público.

O **plano** do projeto já nasce escrito, no aceite, e é revisado dentro do próprio projeto. Etapas, prazos e carga horária também são criados no aceite, contados a partir dele.

## 3. As seis etapas do projeto

Toda turma aceita passa pelas mesmas seis etapas, na mesma ordem. A proposta sem resposta não tem etapas.

| # | Etapa | O que o docente faz | Prazo padrão |
| --- | --- | --- | --- |
| 1 | Revisar o plano | Lê o plano gerado a partir da demanda, ajusta e confirma | 7 dias depois do aceite |
| 2 | Reunião de abertura | Encontra a organização, combina escopo, calendário e sigilo | 14 dias depois do aceite |
| 3 | Registro no SIGAA | Copia o plano para o SIGAA e informa a data do registro | Prazo do SIGAA da turma |
| 4 | Entrega parcial | Registra a entrega parcial e como a organização recebeu | Entrega parcial da turma |
| 5 | Entrega final | Registra a entrega final | Entrega final da turma |
| 6 | Encerramento | Escreve em duas linhas o resultado e se a organização usa o que foi entregue | Fim do semestre da turma |

- Aceita, registro no SIGAA ainda não feito: **Em negociação**.
- Registro no SIGAA feito e encerramento pendente: **Em andamento**.
- Registro no SIGAA feito, turma sem nenhum docente (o docente excluiu a conta): **Pausado**. Não ocupa lugar, não tem prazo e a demanda volta ao cardápio para outra turma. No beta não há ação para retomar.
- Encerramento feito: **Concluído**.

Só a próxima etapa pendente tem ação. As outras mostram a data prevista ou a data em que foram feitas. Uma etapa com prazo vencido aparece como **atrasada**, sem bloquear nada.

## 4. Regras de negócio

1. **A organização escolhe.** O docente propõe uma turma, com o número de equipes e uma mensagem opcional de até 600 caracteres. Várias propostas convivem na mesma demanda, e um docente não vê as dos outros. A organização aceita ou recusa uma por uma. A mesma turma não tem duas propostas em aberto na mesma demanda, e a turma recusada não propõe de novo naquela demanda; outra turma pode.
2. **Demanda fora do cardápio pode voltar.** Quem abre uma demanda de organização no limite pode pedir aviso para quando ela voltar.
3. **Limite de turmas da organização.** Ocupa um lugar a turma aceita cujo projeto ainda não encerrou nem foi pausado, somando todas as demandas da organização. No limite, todas as demandas dela saem do cardápio e voltam quando um lugar abre. Organização que não definiu o limite comporta uma turma por demanda. Aceitar sem lugar é recusado, e a proposta continua esperando. A regra está em `hasSlot` (`src/domain/classLimit.ts`). A organização só vê os lugares quando pesam na escolha: nenhum, o último, ou mais propostas do que lugares.
4. **Só turmas do semestre atual** recebem demandas. Uma turma pode ter vários projetos; não há limite por turma.
5. **Cada turma tem o seu prazo.** Depois do prazo do SIGAA da turma, ela não envia proposta nova nem tem proposta aceita. Os avisos gerais (cardápio, Início, Match Maker, demanda) só dizem que o prazo terminou quando o de todas as turmas do semestre já passou.
6. **Os contatos só aparecem depois do aceite.** Antes disso, o docente vê quem é a organização e como ela trabalha, e a organização vê o nome do docente, a turma, o semestre, as equipes e a mensagem, sem e-mail nem telefone de nenhum lado.
7. **Desistir só antes do registro.** O docente desiste da proposta enviada ou aceita; a organização, depois de aceitar. Depois do registro no SIGAA, o compromisso é institucional. A demanda de organização que excluiu a conta não volta ao cardápio.
8. **O plano fica travado depois do registro no SIGAA**, porque passa a ser o texto oficial.
9. **A compatibilidade é contada, não estimada.** Uma demanda combina com uma turma quando a turma trabalha pelo menos metade das competências que a demanda pede **e** a demanda não pede mais do que a altura do curso em que a turma está (início, meio ou fim do curso). A tela mostra quais competências combinam, quais faltam e se a demanda está acima do nível, sem percentual inventado. Turma abaixo do nível pedido não pode propor. Demanda ou turma sem competências marcadas não tem veredito: não é "combina" nem "não combina" e não pede confirmação. Turma que cobre menos da metade das competências pode receber, mas a janela de proposta avisa que a demanda não serve para ela e pede que o docente confirme: a decisão, e a responsabilidade, são dele. Quando a API manda a **sugestão automática** da turma que mais combina (forte, boa ou fraca, com uma frase de motivo), a tela diz que é sugestão automática. A demanda combina quando a contagem combina **ou** a sugestão é forte ou boa. A fraca muda a etiqueta e a ordem, nunca tira a demanda da lista, e não passa à frente de outra turma que combina pela contagem. Sem sugestão (cálculo pendente ou IA fora do ar), vale a contagem, sem mensagem de erro. O cardápio segue a ordem que a API manda.
10. **O resultado volta para a organização.** O texto do encerramento aparece no histórico da organização, para o próximo docente saber o que já foi feito.
11. **A plataforma não acessa o SIGAA.** Ela entrega o texto pronto e guarda a data que o docente informou. O certificado de horas dos estudantes sai da aprovação do relatório final pela PROExC; o encerramento lembra disso e entrega o resultado pronto para copiar.
12. **Dúvida vai pela demanda.** Antes de decidir, o docente pergunta à organização na própria demanda. A organização responde no portal dela; pergunta e resposta ficam registradas para os próximos docentes.
13. **Turma pode ter mais de um docente.** O colega entra pelo e-mail institucional e vê e edita os mesmos projetos. Só a turma do semestre atual aceita convite.
14. **A expectativa é dita no começo.** A demanda mostra o que um semestre entrega (pesquisa com usuários, protótipo ou prova de conceito) e o que pesa na rotina da turma (presencial, dados sensíveis, sigilo). A reunião de abertura lembra de combinar isso com a organização.

### Cadastro da turma

A turma sai de uma cadeira **aprovada** para o docente. Ele busca a cadeira, informa quantos estudantes e quatro datas: prazo do SIGAA, entrega parcial, entrega final e fim do semestre. Nome e código vêm do catálogo; a equipe começa com até 5 pessoas, a altura do curso vem do período da cadeira (1º ao 3º, início; 4º ao 6º, meio; 7º em diante, fim; sem período, meio) e as competências começam vazias. Sem cadeira aprovada, a tela leva ao perfil, onde ela é pedida. A mesma cadeira não se repete no semestre.

- **Datas.** Em ordem, a partir do início do semestre, com o fim em até um ano depois dele. O prazo do SIGAA não pode ser antes de hoje ao ser informado. Onde a turma não tem data própria vale a do calendário; faltando alguma, ela não recebe proposta. Mudar as datas não altera as etapas de projetos já aceitos.
- **Calendário.** Quando as datas são definidas em cada turma, o calendário do semestre traz só o início, e o Início mostra a semana sem o total.
- **Edição.** Estudantes, pessoas por equipe, altura do curso, competências (opcionais) e datas. Nome e código só mudam em turma cadastrada antes do catálogo.

## 5. Navegação

| Item | Para quê | Pergunta que responde |
| --- | --- | --- |
| **Início** | O que fazer agora: o convite do mascote para o Match Maker, indicações e etapas dos projetos | "O que eu preciso fazer hoje?" |
| **Cardápio** | Escolher uma demanda e propor para a turma | "Que problema a minha turma pode resolver?" |
| **Match Maker** | Partir da turma e ver as demandas que combinam com ela | "Que demanda serve para esta turma?" |
| **Projetos** | Acompanhar as etapas | "Em que pé estão os meus projetos?" |
| **Turmas** | Dizer o que cada turma sabe fazer | "Quais turmas podem receber projeto?" |
| **Organizações** | Conhecer os parceiros | "Com quem eu vou trabalhar?" |
| **Como funciona** | Tutorial | "Como isso funciona?" |
| **Minha conta** | Dados do docente | "Meus dados estão certos?" |

Avisos não fica na barra lateral: o sino da barra superior abre os mais recentes e leva à página Avisos. A barra lateral recolhe para só ícones (a escolha fica no navegador). A barra superior tem o sino de avisos e a conta, com Minha conta e Sair. O único contador do portal fica no sino e soma o que pede decisão: indicações, demandas que liberaram para quem pediu aviso e etapas com prazo nos próximos 14 dias. Respostas das organizações aparecem como novidade, sem contar.

**Portal da organização.** Segue o desenho do portal do docente, tela a tela, pensado para quem tem pouca prática com computador: nada fica escondido em lista suspensa ou bloco que abre e fecha. Demandas abre na aba **Sua vez**, só com o que espera algo da organização (proposta de turma, rascunho, pergunta da análise, demanda não publicada, pergunta de docente); as outras abas ficam à vista, com contagem, e uma frase embaixo explica o que aparece em cada uma. A busca procura em todas as demandas. Cada demanda é um cartão com o estado, um quadro "Agora:" em palavras simples e um botão grande com a ação (Continuar escrevendo, Ver o que mudar, Responder a pergunta, Ver a turma e responder, Ver a demanda, Acompanhar a turma); em vermelho cheio quando a vez é da organização. No detalhe, o caminho da demanda vira cinco passos numerados com "Agora" no atual, e a coluna lateral "O que acontece agora" diz o momento, se é a vez de vocês, o que vem depois e o botão. Projetos também são cartões, com as seis etapas em traços e o próximo passo escrito; o detalhe diz se a etapa conta com a organização e traz o botão Escrever ao docente. Início (convite para o Como funciona até abrir ou dispensar, Próximos passos, a faixa de Submeter demanda e as demandas mais recentes), Demandas (abas Em preparo, No cardápio, Com turma e Concluídas; projeto antigo cuja demanda saiu da plataforma aparece em Concluídas e abre o projeto) com busca, e Projetos (números de resumo, abas por estado e a mesma tabela do docente, com o docente no lugar da organização), com Como funciona e Perfil da organização no pé da barra. O detalhe da demanda abre como o do docente: organização em cima, capa, o caminho em cinco passos, mini cards acima das abas e a situação com o estado em tag na coluna ao lado. O detalhe do projeto também: estado e turma no subtítulo, capa, as seis etapas em segmentos, a faixa do próximo passo (ou do que ficou com vocês) e, ao lado, a turma e o docente. O Como funciona usa os mesmos blocos do docente, com o texto do lado da organização: o caminho da demanda em cinco passos (marcados pelo que as demandas dela já alcançaram), as seis etapas clicáveis, as regras em três colunas e as perguntas frequentes. Detalhe da demanda e do projeto abrem com a foto de capa, como no portal do docente. A ação principal é **Submeter demanda**. O sino soma o que pede decisão da organização: propostas de turma, demandas devolvidas pela análise e perguntas de docentes sem resposta; etapa com a organização chegando é novidade.

**Portal público.** Antes da plataforma, a página inicial (`/`) tem a abertura com fotos de Pernambuco passando (com o nome do lugar), uma faixa com a porta de cada perfil, boas-vindas com o logo sobre fundo neutro, o carrossel do que há na plataforma, o caminho em quatro passos (que acendem um de cada vez) e o rodapé. Entrada e cadastro têm só a foto da Rua da Aurora, o logo e uma frase no painel, com o crédito CC BY-SA no pé. As fotos e seus créditos ficam em `src/assets/portal` (ver o README de lá). Entrada e cadastro perguntam primeiro como a pessoa participa. Docente e organização têm portal; o estudante vê "em breve". O cadastro do docente pede nome, e-mail institucional, departamento, as cadeiras que ensina, senha e a repetição da senha. O da organização pede nome, tipo e local da organização, com quantas turmas ela quer trabalhar ao mesmo tempo (F12), nome, cargo e e-mail de quem cuida das demandas (que vira o ponto focal), senha e a repetição. O cadastro vem em fases curtas, com a barra de etapas no topo, uma frase do que se pede e Voltar e Continuar no pé: o docente tem Seus dados, Suas cadeiras, Sua senha e Confirmar o e-mail; a organização tem A organização, Quem cuida das demandas, Sua senha e Confirmar o e-mail. Nos dois, a última fase tem a caixa **Li e aceito os termos de uso e a política de privacidade**, desmarcada, com links para `/termos` e `/privacidade` que abrem em outra aba; sem marcar não sai o código. Cada **Continuar** confere só os campos da fase; o da última confere as regras (e-mail da UFPE no docente, e-mail sem conta, organização sem cadastro, senha com 8 caracteres ou mais, com letras e números, e as duas senhas iguais) e manda um código de 6 números para o e-mail (se o servidor recusar o e-mail ou o nome, a pessoa volta para a fase dele, com o erro no campo); na etapa final a pessoa digita o código (vale 10 minutos, 5 tentativas, reenvio depois de 30 segundos, e "Corrigir o e-mail" volta sem perder o que foi preenchido) e a conta é criada com o aviso de boas-vindas. Na demonstração nenhum e-mail sai: o código aparece numa nota na tela. Na fase **Suas cadeiras**, o docente busca por nome ou código (sem diferenciar acento) e filtra por curso; as escolhidas ficam sempre à vista, com Tirar. Cada cadeira mostra o código (ou "Sem código") e os cursos, porque há nomes repetidos entre cursos. São de 1 a 40 cadeiras; a API recusa chave que não existe no catálogo e a pessoa volta para essa fase com a mensagem. Depois do código, a conta vai para a tela **Cadastro em análise**, com o nome, o e-mail, o departamento e as cadeiras enviadas. Cada cadeira mostra a sua situação: **Em análise**, **Aprovada** ou **Não aprovada**. Quem cuida do curso de cada cadeira confere a escolha; com a primeira cadeira aprovada, o portal abre para o docente, e as outras entram conforme forem aprovadas. A tela tem também **Corrigir cadastro**, que abre nome, departamento e cadeiras, com **Enviar de novo** (salva e volta para a análise), além de Atualizar, Sair e Excluir a conta. Ela não promete prazo nem e-mail. Se todas as cadeiras foram recusadas, a tela diz "Seu cadastro não foi aprovado", que o docente pode corrigir e enviar de novo, com o contato do L.E.I. Se salvar os dados der certo e as cadeiras falharem, a tela diz isso e guarda a escolha para tentar de novo. Enquanto o cadastro não for aprovado, qualquer rota do portal do docente leva a essa tela; quem já foi aprovado e a abre vai ao Início. Se a situação não puder ser lida, a tela mostra o erro com Tentar de novo, sem liberar o portal nem desfazer a sessão. Na demonstração, a conta nova entra aprovada, com as cadeiras já aprovadas, porque não há quem valide; cadeira acrescentada depois também entra aprovada. Como cadeira aprovada não sai, na demonstração as cadeiras só se acrescentam. O catálogo de exemplo é pequeno. **Esqueci minha senha**, na entrada, segue o mesmo caminho: e-mail, código, senha nova duas vezes, e volta para a entrada com o e-mail preenchido. Senha errada mostra o botão "Recuperar a senha". Sair mostra "Você saiu da conta". Cada sessão guarda o perfil: rota de um portal com sessão do outro volta ao Início do próprio perfil.

## 6. Fluxos

### F1. Do cardápio à turma

1. **Cardápio.** O filtro começa em "Para minhas turmas", e há também "Todas". Cada cartão mostra a organização, o problema, a turma que mais combina com um medidor de quantas competências ela cobre, uma linha com semestre e condições (presencial, dados sensíveis, sigilo) e, no topo, indicação ou novidade em vermelho. As competências uma a uma ficam no detalhe.
2. **Detalhe da demanda.** No topo, mini cards com quem sente, reuniões, semestre e altura do curso. Abaixo, abas (Problema, Competências, Perguntas, Para se inspirar, Organização) com o problema, o que a organização oferece, as competências com a cobertura de cada turma, se cabe na turma (semestre e altura do curso) e o que um semestre entrega, as condições que pesam na rotina, **Para se inspirar**, com soluções parecidas que já existem, e as **perguntas à organização**, com as respostas já dadas. A coluna da decisão tem uma única ação primária, que muda com o estado:
   - No cardápio: **Propor para uma turma**, com "Desligar aviso de liberação" como secundária se o docente tinha pedido aviso.
   - Fora do cardápio: **Avise-me se liberar**.
   - Já tem proposta sua em aberto ou aceita: **Abrir a proposta** ou **Abrir projeto**, com o estado escrito.
3. **Janela de proposta.** O docente escolhe a turma (a que mais combina já vem marcada), o número de equipes e, se quiser, escreve uma mensagem. A janela diz o que acontece depois. Turma com o prazo vencido aparece, sem poder ser escolhida. Se não houver turma cadastrada, o cadastro acontece ali mesmo.
4. **Proposta enviada.** O docente cai na proposta, que diz o estado e o que acontece agora, com a opção de desistir.
5. **Resposta da organização.** A proposta aparece no Início dela, nos avisos, na demanda e em Projetos. **Aceitar turma** pede confirmação e avisa que a turma passa a ocupar um lugar; **Recusar** pede confirmação e aceita um motivo. Aceita, o docente encontra o plano pronto, a etapa 1 e o contato.

**Versão técnica das respostas.** Quando muda algo de fato, a resposta da organização ganha, depois de um tempo, uma versão em linguagem técnica feita por IA, abaixo do original e identificada como tal. Só o docente a vê; sem ela, a conversa é a de sempre.

### F1b. Match Maker: da turma à demanda

O caminho inverso do F1. Em vez de abrir uma demanda e ver qual turma serve, o docente parte da turma. Usa a mesma compatibilidade da regra 9 e as mesmas ações do cardápio; não existe regra nova.

**O mascote e o palco.** O caranguejo da marca (sempre o arquivo oficial de `assets/brand/simbolo`, só movido e trocado de versão de cor) fica num palco no alto das três etapas, com um balão branco que diz o que está acontecendo. O palco é um só, então a cor muda em transição de 500ms em vez de piscar. Cada cor mantém o papel que já tem no portal (regra 13):

| Momento | Palco | Mascote |
| --- | --- | --- |
| Escolher turma, sem sugestões | cinza claro (`brand-50`) | vermelho, respira |
| Busca (poucos segundos) | grafite cheio, com ondas | vermelho, anda de lado |
| Sugestão escolhida | vermelho suave (`accent-soft`) | vermelho, inclina |
| Cortina ao enviar a proposta | vermelho cheio, tela inteira | branco, anda de lado |

**Variações do mascote.** O caranguejo é sempre o arquivo oficial; cada momento muda a pose e põe um acessório simples por cima (`components/ui/mascot.tsx`):

| Variação | Onde aparece | O que muda |
| --- | --- | --- |
| `calling` | Convite no Início | anéis saindo do botão de play |
| `searching` | Busca do Match Maker | anda de lado, com uma lupa |
| `found` | Fim da busca | selo de confirmação |
| `empty` | Estados vazios de toda a plataforma | inclinado, com reticências |
| `error` | Quando algo não carrega | inclinado, com selo de atenção |
| `celebrating` | Cortina ao enviar a proposta | pula, com confete |

Na busca o caranguejo sai do canto e anda pela água, um terço mais longe a cada passo, e na volta atravessa de novo até o canto. Enquanto o cardápio abre, ele patrulha a água de um lado ao outro. O mascote pula uma vez ao escolher uma turma. Com `prefers-reduced-motion`, a busca é pulada, o mascote fica parado e a cortina aparece direto, por menos tempo. Os tokens de movimento (`animate-mascot-*`, `animate-curtain-in`) estão no `index.css`.

1. **Escolher a turma** (`/match-maker`). Só turmas do semestre atual, cada uma com quantas demandas combinam e quantos projetos tem em curso. Já vem marcada a turma com mais demandas que combinam, e o balão mostra a turma marcada. Sem turma cadastrada, a tela leva ao cadastro. Também abre direto pela turma, em "Abrir no Match Maker" na página da turma (`?turma=`).
2. **Busca.** Três passos reais, na ordem em que a regra roda: competências da turma, demandas do cardápio, quantas combinam. Cada passo mostra o número que a regra de fato contou, nunca uma estimativa. Dura 2,6 segundos e **Ver agora** pula. Não repete para a mesma turma na mesma visita.
3. **Ver as sugestões.** No alto, projetos da turma e altura do curso. Depois a linha de busca e filtros do portal: busca pelo nome da demanda ou da organização, **Mostrar** (Combinam e Combinam em parte, cada um com a contagem; combinam em parte são as que a turma cobre em menos da metade das competências) e **Competência** (as que a turma trabalha e alguma sugestão pede). Demanda acima da altura do curso e demanda sem nenhuma competência em comum não aparecem; demanda sem competências definidas aparece em Combinam, sem medidor. Trocar o Mostrar zera a competência. Os cartões entram em sequência.
4. **Escolher uma sugestão.** O cartão é uma escolha (rádio, setas do teclado): o vermelho da ação marca a selecionada, o palco acompanha e o painel ao lado mostra por que combina, competência por competência, o que falta e o que pesa na rotina. Em tela estreita o painel vem abaixo e a tela rola até ele. Cobertura abaixo da metade mostra o aviso da regra 9 no `WarningNote`, como na janela de proposta.
5. **Decidir.** A ação primária é **Propor para** a turma do Match Maker, que abre a janela de proposta com ela marcada. Acima do nível ou depois do prazo do SIGAA da turma, o botão desliga e a frase embaixo diz o que fazer. **Ver a demanda completa** leva ao detalhe do cardápio.
6. Ao enviar, a cortina de cor cobre a tela por 1,5 segundo e o docente cai na proposta, como no F1.

Não existe "pular" ou "não tenho interesse": a decisão da equipe é que a demanda simplesmente não recebe proposta.

### F2. Planejar

Depois do aceite: plano confirmado, reunião de abertura registrada e registro no SIGAA com a data. O registro transforma a proposta em projeto, e a tela avisa antes que dali em diante ninguém desiste pela plataforma. Cada etapa é um botão no card "Próximo passo" do projeto e também aparece no Início.

### F2b. O combinado

Existe a partir do aceite e é o mesmo para os dois lados: o docente o vê na aba **Combinado** do projeto; a organização, na própria página da turma. Traz **o que entra neste semestre** (nasce do recorte da demanda), **o que a turma vai entregar** (até 2000 caracteres cada) e as datas da reunião de abertura, da entrega parcial e da entrega final, que são os prazos das etapas.

- **Quem muda e quando.** Os dois lados mudam enquanto a turma está em negociação. O registro no SIGAA trava o combinado, que vira leitura com o histórico. O texto do SIGAA (aba Plano) é só do docente.
- **Datas.** Dentro do semestre da turma e em ordem. O portal do docente confere o limite pelas datas da turma; no portal da organização, e em turma de outro semestre, quem confere é a API. Etapa já feita não muda de data, e o prazo do SIGAA não se edita.
- **Mudança dos dois lados ao mesmo tempo.** Quem salva sobre uma versão antiga não grava nada: a tela mostra o que o outro lado mudou e mantém o que a pessoa digitou, para salvar de novo ou ficar com o texto novo.
- **Histórico.** Uma linha por campo alterado, com o antes, o depois, o dia e o lado (nunca o nome da pessoa).
- **Pedido de ajuste.** A organização escreve o que precisa mudar (até 1000 caracteres), quantas vezes for preciso; o docente marca como resolvido. Pedido em aberto aparece no projeto do docente e não impede o registro, mas a janela de registro avisa antes. Depois do registro, ou se a organização sair da plataforma, o que ficou em aberto aparece como "Ficou sem resolver".

As regras ficam em `src/domain/projectPanel.ts`.

### F3. Executar e encerrar

Entrega parcial, entrega final e encerramento. O encerramento pede o resultado e se a organização usa a entrega. O projeto vai para Concluídos e o resultado entra no histórico da organização.

Depois do encerramento, a organização pode **confirmar a entrega**, uma vez só, com um recado opcional de até 1000 caracteres. O pedido aparece no Início dela (só de projetos do semestre atual ou do anterior), no cartão e na página da turma. Se o docente saiu da plataforma, não há campo de recado. Confirmar não trava nada: o lugar da turma já volta no encerramento. Quem dá aula na turma vê a confirmação e o recado no projeto; o histórico em Organizações mostra o que foi entregue, se a organização usa e se confirmou, sem o recado e sem dizer quem confirmou. A regra é `canConfirmDelivery` (`src/domain/projectLifecycle.ts`).

### F4. Primeiro acesso

O docente entra com o e-mail institucional. O Início abre com o convite do mascote (o caranguejo chamando, com anéis saindo do botão de play) para abrir o Match Maker, e depois o convite para o tutorial, e, se não houver turma cadastrada, pede isso antes de qualquer outra coisa.

### F5. Demanda que liberou

Quando o docente pediu aviso e abre um lugar na organização (um projeto encerra, é pausado ou uma turma desiste antes do SIGAA), a demanda volta ao cardápio e aparece nos Avisos.

### F6. Chegar por indicação do L.E.I.

O L.E.I. escreve para o docente que tem perfil para uma demanda, com um link direto para ela. Sem sessão, o docente entra e volta para a demanda. O topo da demanda diz quem indicou, a mensagem e, em três linhas, o que é extensão na turma. A indicação também aparece no Início como "Avaliar a indicação do L.E.I." e no cartão do cardápio, enquanto a demanda estiver no cardápio.

A **indicação automática** nasce de uma sugestão forte (F1), ou também boa quando a API está configurada assim, uma vez por docente e demanda, só com a demanda no cardápio e sem proposta dele. Só aparece enquanto a sugestão daquela turma for forte ou boa (quem decide é a API) e a turma existir, no nível pedido. Aparece nos mesmos lugares, como "Indicação automática", com a frase do motivo e sem nome de pessoa. A indicação do L.E.I. continua como é.

### F7. Dividir a turma

Na página da turma, a seção Docentes mostra quem divide a turma. O docente convida o colega pelo e-mail institucional; os dois veem e editam os mesmos projetos, e o projeto mostra "Coordenação compartilhada com".

### F8. A organização submete uma demanda

1. **Quatro perguntas numa página**, cada uma com um exemplo: *O que acontece hoje?*, *Quem sofre com isso?*, *O que ajudaria?* e *O que vocês podem oferecer à turma?* (lista, pelo menos um item). Título, problema em uma frase, competências e restrições vêm da análise; o ritmo das reuniões vem do perfil.
2. **Rascunho** pode ser salvo com a primeira pergunta respondida. Sem título, é chamado pelas primeiras palavras dela (`submissionTitle`). Só a organização vê. Rascunho pode ser excluído; o que já foi enviado, não.
3. **Enviar para análise** exige as quatro respostas (`missingForReview` em `src/domain/submission.ts`). Em análise o texto não se edita, e a tela se atualiza sozinha.
4. **Pergunta da análise.** Se faltar uma informação, a pergunta aparece no topo do detalhe, com o campo de resposta. Responder já manda a demanda de volta para a análise.
5. **Não pôde ser publicada.** O motivo aparece no topo do detalhe e do formulário; a organização pode reescrever e enviar de novo.
6. **Aprovada**, a demanda entra no cardápio. Título, frase do problema, competências e restrições são escritos de novo a cada envio; o que sobrou de uma versão antiga não é republicado.

Junto do botão de enviar e do campo de resposta, um aviso diz, sem precisar abrir nada, que o texto vai para o Gemini, do Google, que nesta fase de testes pode usá-lo para melhorar os serviços dele; o resto está em "Saber mais". Usar só demandas fictícias com a chave gratuita é regra do time, não da tela. Antes de enviar, a organização lê o pedido para não escrever nome, telefone, CPF, endereço nem informação de saúde de ninguém e marca, a cada envio e a cada resposta à pergunta da análise, a caixa de consentimento de que o texto fica visível para os docentes; sem ela o servidor recusa. São textos provisórios até os termos de uso (PLEI-93). A responsabilidade pelo que está escrito é da organização.

A pergunta e a resposta da análise (até 1000 caracteres) ficam fora do texto da demanda e aparecem para a organização e para o docente. O que foi digitado e não foi guardado fica na aba do navegador, por demanda, até guardar, enviar ou sair da conta.

Demandas antigas, escritas no formulário longo, continuam legíveis e podem ser editadas: os campos que o formulário não mostra são preservados até o próximo envio, e as referências aparecem com a opção de remover.

Os estados que a organização vê, do envio ao fim: Rascunho, Em análise, Falta uma resposta, Não pôde ser publicada, No cardápio, Fora do cardápio (no limite de turmas), Com turma e Concluída (o projeto antigo cuja demanda saiu da plataforma). O detalhe mostra esse caminho numa linha de cinco passos. Na demonstração, a análise publica a demanda alguns segundos depois do envio.

### F9. A organização responde os docentes

As perguntas que os docentes fazem na demanda (regra 12) chegam no portal da organização como aviso que pede decisão e como próximo passo no Início. A organização responde logo abaixo da pergunta, no mesmo desenho de conversa do portal do docente, e a resposta aparece na hora para todos os docentes que abrirem a demanda. Demanda fora do cardápio não recebe resposta; com a turma aceita, a conversa é direto com o docente.

### F10. A organização acompanha o projeto

Uma demanda pode acumular projetos. Com um só, o cartão e o detalhe da demanda levam direto a ele; com mais de um, o detalhe compara as turmas em cartões lado a lado (estado, etapa atual, próximo prazo, equipes, entrega combinada e resultado), um embaixo do outro no celular. Quando a organização aceita uma proposta, a turma aparece em Projetos: turma, docente, semestre, equipes, o próximo passo contado do lado da organização e as seis etapas com a data feita ou prevista. O contato do docente (e-mail, telefone se ele informou, colegas que dividem a turma) fica na coluna lateral. As anotações das etapas e o plano do SIGAA são do docente e não aparecem. No encerramento, o resultado e se a organização usa a entrega aparecem em "O que ficou com vocês".

### F11. O perfil da organização

O perfil que a organização edita é o mesmo que os docentes veem na página da organização: tipo, local, sobre, público, site, reuniões, visita da turma e o ponto focal. O contato do ponto focal continua visível só para quem tem projeto com ela (regra 6). O nome passa pelo L.E.I. Logo e capa mudam na hora, sem o Salvar do formulário: a logo toma o lugar da inicial no perfil, na lista de organizações e nos cartões do cardápio; a capa vai para o topo do perfil e para as demandas sem foto própria. A capa enviada pela organização não pede crédito.

### F12. Com quantas turmas a organização trabalha

O limite de turmas é da organização inteira, não de cada demanda. A pergunta é sempre a mesma, "Com quantas turmas vocês querem trabalhar ao mesmo tempo?", com a ajuda de que cada turma aceita ocupa um lugar e o lugar volta quando o projeto termina. Vale um número inteiro de 1 a 50 (`classLimitProblem`, em `src/domain/classLimit.ts`), e ele é definido uma vez só.

- **Cadastro novo:** campo obrigatório na primeira fase, A organização.
- **Conta antiga, sem limite:** no próximo acesso ao portal, a pergunta ocupa a tela inteira antes de qualquer outra, em qualquer endereço do portal. Ela pede confirmação, porque não dá para mudar depois. Sem responder não se entra, mas Sair e Acessibilidade continuam à mão. Se o limite já tiver sido definido em outro lugar, o portal só segue em frente.
- **Depois de definido,** o número não aparece em tela nenhuma, nem no perfil.

A regra 3 diz como o número é aplicado.

## 7. Regras de design

1. **Uma pergunta por tela, uma ação primária por tela.**
2. **O próximo passo está sempre visível**, no Início e no topo do projeto.
3. **Nada que não funcione.** Se a ação não existe, o controle não aparece.
4. **Estado calculado, não guardado.** O estado do projeto, a disponibilidade da demanda e a compatibilidade saem das regras em `src/domain`.
5. **Linguagem da sala de aula**, não do sistema: "propor para a turma", e não "vincular demanda".
6. **Cada elemento tem uma aparência só.** Rótulo estático (tipo, competência) é texto sobre fundo cinza claro, sem borda. Contagem é texto puro, apagada quando é zero. Link é texto vermelho, sublinhado só no hover. Só botão tem borda (secundário) ou preenchimento (primário), e um menu de ações é sempre o kebab de 32px. Nenhuma ação aparece só no hover.
7. **Card para escolher, lista para percorrer.** O que o docente escolhe ou decide (próximos passos, demandas, organizações, colegas) é card em grade de duas colunas. Lista fica para índices que se percorrem em coluna (turmas, projetos de uma turma, histórico): âncora de 40px à esquerda, no máximo três linhas e a linha inteira clicável.
**Perfil de acessibilidade** (os dois portais e o portal público): o botão **Acessibilidade** da barra de cima (só ele) abre o painel com quatro ajustes, que valem na hora e ficam guardados no navegador: **Tamanho do texto** (cinco "A", de 0,9× a 1,5×; o build converte todo tamanho de texto em px para rem, então tudo acompanha), **Zoom da tela** (90% a 150%, só em telas a partir de 1200px; nas menores o painel ensina o gesto de pinça ou Ctrl e +, que reorganizam a tela em vez de espremê-la) **Botões e campos** (Normais ou Maiores: alvo de 48px, ícones 20% maiores e foco bem visível) e **Aparência** (Claro, Escuro ou Automático). Com a tela muito ampliada, a barra de cima mostra só os ícones. As grades de cartões contam o espaço de verdade (colunas de pelo menos 26rem), então continuam certas com qualquer ajuste. No portal público, Acessibilidade é o último item da barra de cima, depois de Criar conta. Nos portais, o Como funciona fica só na barra lateral (no celular, no menu), e termina com **Fale com a gente** (e-mail do L.E.I. em `src/lib/leiContact.ts`, ainda de demonstração).

**Prevenção de erros** (toda a plataforma):
- **Confirmação antes do que não volta atrás**, sempre com o mesmo `ConfirmDialog`: o ícone num anel da cor do tom (sem fundo colorido), o título, o que acontece depois em uma frase e dois botões grandes do mesmo tamanho, lado a lado (`DialogActions`; no celular, um embaixo do outro com o "sim" em cima). O "não" diz o que fica ("Não, manter", "Revisar mais", "Não, continuar") e o "sim" diz a ação ("Sim, excluir", em vermelho cheio quando apaga). Todo pop-up tem uma coluna só, com ícone, título, texto, conteúdo e botões começando na mesma linha e 28px de respiro em volta. Vale para enviar a demanda ao L.E.I., excluir rascunho, remover logo, capa ou foto, remover turma, tirar colega da turma, enviar a resposta a uma proposta (aceitar ou recusar), desistir da proposta ou da turma, excluir a conta, concluir etapa do projeto e definir o limite de turmas na conta antiga (F12). Enquanto a ação está em andamento, a janela não fecha. Responder pergunta não pede confirmação: é uma conversa, e a resposta pode ser completada com outra mensagem.
- **Validação enquanto a pessoa digita**: erro de formato ou de tamanho aparece na hora, com borda vermelha, ícone e o jeito de corrigir com exemplo ("Confira o e-mail: ele precisa ter @ e um ponto. Ex.: ..."). O "falta preencher" de um campo vazio espera a pessoa tentar avançar ou salvar, para não acusar um campo que ela nem começou. As regras da senha aparecem com o sinal de pronto mudando a cada letra.
- **Aviso "Falta preencher"** (`MissingFieldsDialog`): desligado por enquanto (`DIALOG_ENABLED` no componente). Ao tentar avançar, enviar ou salvar com algo faltando, nada abre: cada campo com problema fica com a borda vermelha e a mensagem embaixo, o botão não avança e o cursor vai para o primeiro campo a corrigir (trocando de etapa, se precisar). Ligado de novo, volta a janela com a lista do que falta e "Ir para o campo". Vale para o formulário de demanda, o cadastro (docente e organização), a edição de perfil e a troca de senha.
- **Campos obrigatórios marcados** com "Obrigatório" ao lado do rótulo, e **"?" de ajuda** (`HelpTip`, abre ao passar o mouse, focar ou tocar) nos campos que costumam gerar dúvida, com uma explicação curta e um exemplo.

**Avisos sem fundo amarelo** (`WarningNote`): fundo neutro, faixa amarela à esquerda, ícone e título em amarelo escuro. Vale para a pergunta e o motivo da análise, o "Falta preencher antes de enviar", os itens do aviso de campos, a turma que não combina com a demanda, o prazo do cardápio encerrado e a faixa de informação no tom de aviso. Etiquetas de situação ("Falta uma resposta") seguem como pílulas.

**Textos curtos**: as frases de ajuda das listas, os estados vazios e as etapas do projeto contadas do lado da organização cabem em uma linha; o que é explicação longa fica no "?" ou no Como funciona.

**Perfil e Conta** (os dois portais): o perfil abre para ler, com tudo o que já foi preenchido em rótulo e valor (campo vazio aparece como "Não informado"). No docente, o perfil também lista as cadeiras escolhidas, cada uma com a sua situação, e **Editar cadeiras** abre a escolha: as aprovadas ficam fixas, as recusadas não vêm marcadas, e cadeira nova passa por análise. Os campos só abrem depois de **Editar perfil**; Salvar alterações ou Cancelar volta para a leitura. Na organização, editar abre também a logo e a capa, e junta o perfil público e os dados de quem usa a conta (nome, cargo, telefone); no docente, foto, nome, departamento e telefone. Abaixo, a seção **Conta**, separada do perfil e fora do Editar perfil: o e-mail de acesso (não muda ali), Trocar senha (senha atual, nova com 8 caracteres ou mais, letras e números, e a repetição; depois disso só a nova entra), Sair e Excluir a conta, que pede o e-mail digitado, encerra a sessão, volta ao portal público e impede a entrada com aquele e-mail até um cadastro novo. Na demonstração qualquer senha entra nas contas de exemplo até alguém trocar a senha; contas criadas no cadastro entram só com a senha escolhida.

**O que a exclusão apaga.** Do docente: nome, foto, telefone, e-mail, senha, as cadeiras escolhidas, e os projetos das turmas só dele ainda sem registro no SIGAA. Projeto registrado e ainda em andamento numa turma só dele é pausado, e a demanda volta ao cardápio para outra turma. Projetos encerrados, turmas com co-docente e perguntas respondidas ficam, assinados como "Docente que saiu da plataforma". Da organização: o acesso, os dados do representante, a logo e a capa. As demandas sem projeto voltam a rascunho e saem do cardápio; as que viraram projeto seguem com a turma e, se o docente desistir, não voltam. As propostas ainda sem resposta se encerram, e o docente lê "A organização saiu da plataforma", sem link para a demanda. Recusa ou desistência de organização que saiu também não leva à demanda nem sugere propor de novo. O perfil institucional e as respostas ficam, assinados como "Representante que saiu da plataforma". Textos já escritos não mudam. Onde havia o e-mail de quem saiu, não há link: a tela diz que a pessoa saiu da plataforma. Conta de organização excluída não é reassumida por um cadastro novo com o mesmo nome.

**Acessibilidade** (botão na barra de cima, e só ali; o menu da conta tem a página da conta e Sair): tamanho do texto, zoom da tela, botões e campos maiores e **Aparência**: Claro, Escuro ou Automático, que segue o aparelho e muda junto com ele. O modo escuro troca só os tokens de cor; os grafites fundos e as fotos ficam, e o logotipo passa para a versão branca. Voltar tudo ao normal também volta para o Claro.

**Tipografia** (toda a plataforma): Onest, do Google Fonts (OFL), em 400, 500, 600 e, só nos títulos grandes, 700. A raiz vale 16px. A escala vem em classes que trazem tamanho, altura de linha, peso e espaçamento juntos: `text-display` (48px, 700), `text-h1` (36px, 700; título da página), `text-h2` (28px, 600; seções), `text-h3` (22px, 600), `text-h4` (18px, 600; título de cartão), `text-body` (16px), `text-small` (14px), `text-label` (14px, 500; botões e filtros), `text-caption` (12px) e `text-overline` (12px, 600, caixa alta; nomes de grupo). No celular, display cai para 36px e h1 para 28px. Os botões grandes (`xl`) ficam em 16px semibold, pensando em quem tem pouca prática com computador.

**Ícones** (toda a plataforma): Solar, de 480 Design (CC BY 4.0, crédito no rodapé do portal público), gerados por `scripts/generateIcons.mjs` a partir de `@iconify-json/solar`, sem depender de internet. Três estilos: Linear em toda a interface, Bold no ativo ou escolhido (a página atual na barra lateral, a opção marcada) e Bold Duotone nos destaques (cartões de ação do Início, recursos do portal público) e nos estados vazios. A cor é sempre a do texto ao lado. Tamanhos: 16px dentro de texto e campos, 20px em botões e itens de lista, 24px na navegação (o padrão), 32px nos destaques e 48px nos estados vazios.

**Zona de respiro** (as duas áreas logadas): a mesma moldura em toda tela, com 16px de margem lateral no celular, 32px no tablet e 40px no desktop, 32 a 40px no topo e 96px no pé. Entre o cabeçalho e o conteúdo, 48px; entre seções, 64px (48px nas telas de consulta). Cards com 24px de padding e 20 a 24px entre eles (os cartões de demanda e de projeto da organização, 28px, com mais ar entre título, texto, o quadro "Agora:" e o botão); linha de filtros com 12px entre os campos e 32px até a lista; coluna lateral a 40 a 48px do conteúdo. Em Perguntas, lista e conversa ficam lado a lado só quando o espaço de verdade cabe as duas (com texto grande e zoom, uma por vez, como no celular).

**Barra lateral** (os dois portais): 288px, com os itens em grupos nomeados em caixa alta e separados por uma linha (organização: Demandas e Conta; docente: Projetos de extensão, Turmas e parceiros e Conta), e Como funciona e Portal do L.E.I. no pé.

**Navegação da organização:** Início, Demandas, **Perguntas**, Projetos, e na Conta **Avisos** (com o número, e não só no sino) e Perfil da organização.

**Perguntas, no desenho do WhatsApp:** à esquerda a lista de conversas (uma por demanda), separada entre "Esperando resposta" e "Já respondidas", com a última mensagem, a data e o número sem resposta; à direita a conversa aberta, com separador por dia, o docente em balão branco à esquerda (nome em grafite), vocês em balão cinza claro à direita citando a pergunta e com os dois tiques, e o campo de resposta no pé ("Respondendo a…", Enter envia). Com mais de uma pergunta esperando, "Responder esta pergunta" no balão escolhe qual. A aba Perguntas do detalhe da demanda usa a mesma conversa. No celular a lista vem primeiro e a conversa abre com "Voltar às conversas".

**Conversa de verdade, sem limite de mensagens:** cada pergunta do docente guarda uma lista de respostas da organização (`replies`), e toda mensagem tem data e hora (`askedTime`, `time`). A organização pode responder quantas vezes quiser, inclusive uma pergunta já respondida ("Responder de novo"), para completar ou corrigir. O campo de escrever fica sempre no pé da conversa, começa na pergunta mais antiga sem resposta (ou na mais recente, se todas tiverem resposta) e continua na mesma pergunta depois de enviar. Ele limpa na hora do envio, para quem já escreve a próxima mensagem não perder o texto, e o texto volta se o envio falhar. Enter envia; Shift e Enter pula linha.
- **Ordem:** as mensagens seguem a data e a hora (`conversationOf`, em `src/domain/questions.ts`), com um separador por dia e a hora em cada balão. Uma mensagem nova leva a hora do relógio, mas nunca fica antes da última do mesmo dia (`nextTime`). A lista põe em cima as conversas que esperam resposta e, em cada grupo, a do movimento mais recente; a hora aparece como no WhatsApp: a hora se for hoje, "Ontem", ou a data.
- **Do lado do docente,** a aba Perguntas da demanda mostra todas as respostas de cada pergunta, na ordem em que chegaram, com data e hora; o aviso "respondeu sua pergunta" usa a resposta mais recente.
- **Dados de demonstração:** o Hospital das Clínicas tem duas demandas no cardápio com conversa. Em "Fila de consultas do interior", Luiz Morais pergunta, recebe duas respostas seguidas e volta com outra pergunta; Fernanda Lins e Paola Accioly esperam resposta. Em "Fila da farmácia de alto custo", Ricardo Teixeira teve duas respostas e Ana Cláudia Ribeiro espera. Para simular a troca completa: responda no portal da organização, saia, entre como docente (Paola) e pergunte de novo na demanda; a pergunta chega na caixa da organização na mesma aba (recarregar volta ao cenário inicial).

**Linha de busca e filtros** (toda lista do portal: Cardápio, Turmas, Organizações, Projetos, Match Maker e, na organização, Demandas, Perguntas e Projetos), sempre pelo componente `FilterBar`: o campo de busca branco com a lupa à esquerda e, ao lado, menus no formato "Rótulo: escolha ⌄", sem ícone. O menu abre logo abaixo com o check na opção atual e, quando ajuda, a contagem de cada uma. Com um filtro ligado, o botão ganha o fundo suave do vermelho da ação e o valor em negrito; a primeira opção ("Todas", "Todos") é a que não filtra. Em Demandas, o filtro Mês é um seletor em grade de três colunas com o ano e as setas, meses sem nada apagados e o mês atual marcado. "Limpar filtros" aparece quando há algum filtro. Os menus abrem para o lado que cabe na tela, e os filtros ficam na URL.

**Componentes para quem tem pouca prática com computador** (usados no portal da organização): todo botão tem ícone ao lado do texto, e as ações principais usam o tamanho grande (`size="xl"`, 48px de altura, ícone de 20px). `ActionTile` é o cartão grande do Início, com ícone em círculo colorido, o nome da ação e uma frase. Nas listas com linha de filtros (Demandas, Perguntas e Projetos) a escolha do que mostrar fica no menu Mostrar da própria linha (`FilterBar` e `FilterDropdown`). `OptionList` troca o menu suspenso por opções sempre abertas, com ícone, exemplo e o check na escolhida. `Hint` é a dica com lâmpada ao lado de onde a pessoa vai agir. Cada tela tem um propósito: o Início pergunta "O que vocês querem fazer?" e mostra só o que está esperando por vocês.

8. **Botão é botão.** Ação solta numa linha de texto vermelho só vale dentro de uma frase ou para copiar um campo. Ação própria (desistir do projeto, ver a organização, cadastrar outra turma) é botão secundário.
9. **Conversa não é card.** Pergunta do docente em balão branco com borda, resposta da organização em balão vermelho claro, alinhado à direita. Fundo cinza claro é só para fatos (mini cards).
10. **Resumo em mini cards, abas só quando precisa.** Telas de detalhe abrem com os fatos principais em mini cards brancos com rótulo grafite. Demanda e projeto organizam o resto em abas sublinhadas, guardadas na URL (`?aba=`). A organização é um perfil em uma página (sobre, demandas abertas, parceria e contato ao lado), com só duas abas no fim: Projetos e Interface com o CIn. A turma é uma página só, sem abas, com seções âncora (`#projetos`, `#demandas`, `#docentes`, `#turma`).
11. **Tag só para estado.** No cartão, tag é reservada ao estado da demanda. Cobertura vira medidor e o resto vira texto.
12. **Uma data só: "21 ago 2026".** Tempo relativo ("em 7 dias", "há 9 dias") entra só como complemento, nunca no lugar da data.
13. **Visual sóbrio com identidade própria.** Cantos de 6 a 10px e neutros sem tom. A identidade segue a paleta do CIn (arquivos e `LEIA-ME.txt` em `src/assets/brand`), com papéis que não se misturam, e nada de gradiente, emoji ou roxo:
    - **Vermelho CIn (`#DB1E2F`)** é a marca e a ação: o caranguejo do logo, botão primário, links, foco, seleção, balão de resposta e aviso de indicação (`accent-soft`). O rótulo dos fatos leva o vermelho escuro.
    - **Grafite (`#1F1F1F`)** é "onde estou" e o fundo escuro: item ativo da barra lateral preenchido em `brand`, aba ativa sublinhada em `brand`, véu das boas-vindas e capa dos perfis. Fora da navegação, nada clicável é grafite cheio; a exceção é o palco do mascote no Match Maker, que só fica em grafite cheio nos poucos segundos da busca (e em vermelho cheio na cortina de chegada ao projeto). No modo escuro, o grafite vira a base da tela.
    - **Cinza claro (`#F2F2F2`)** e branco são os fundos: o portal é branco, com o cinza claro em listas, conversas e monogramas.
14. **Fato, tag e card não se confundem.** Mini card de fato usa `fact`, borda `fact-line` de 1px, rótulo `fact-label` e valor `ink`. Tag de estado não tem borda e ocupa uma linha só. Card clicável continua branco com borda `line`. Monograma usa `monogram` com a inicial em `monogram-ink`.
15. **Fundo escuro de marca (`panel-deep`) só na tela de entrada.** Medidor de cobertura e linha das etapas continuam em `positive` sobre `fill-strong`.
16. **Sem subseções por padrão.** A página é o título, o conteúdo e, no máximo, um bloco com nome. Título de seção (`Section` com `title`) fica só onde o conteúdo não se explica sozinho: o guia (Como funciona) e os avisos por data, e "Demandas que combinam" na turma, que leva o atalho para o Match Maker. Perfil e Conta, Início e as demais páginas usam blocos sem título, e o botão Editar perfil fica nas ações da página, abaixo da capa.
17. **Contraste AA sempre.** Nenhum texto abaixo de 4,5:1 sobre o fundo; `ink-3` é o cinza mais claro permitido.

## 8. O que nos faz únicos

Plataformas parecidas conectam empresa e curso. O PLEI tem quatro coisas que elas não têm, e que a interface precisa deixar à vista:

1. **O cardápio.** Demandas reais de organizações sociais e órgãos públicos de Pernambuco, já conferidas pela análise, e não vagas genéricas de empresa.
2. **A escolha direta.** O docente lê, pergunta à organização e propõe a turma, sem reservar antes; a organização aceita ou recusa no portal dela.
3. **O plano pronto para o SIGAA.** A plataforma escreve o texto institucional; o docente revisa.
4. **A memória da parceria.** O resultado de cada projeto fica no histórico da organização, e as referências "Para se inspirar" evitam que a turma comece do zero.

## 9. O que saiu e por quê

| Saiu | Motivo |
| --- | --- |
| Reserva de demanda por 7 dias | O fluxo do L.E.I. não tem reserva: o docente propõe a turma direto, e a organização responde |
| Propostas como seção própria | Separava o texto do projeto do próprio projeto. O plano agora é uma aba do projeto |
| Perfil de prática, leitura automática e onboarding de prática | Três lugares para calibrar uma sugestão que era percentual inventado. A compatibilidade agora vem das competências da turma, que o docente edita em um só lugar |
| Registro semanal de andamento e horas | Controle que a turma já faz. O projeto acompanha só os marcos que importam para a organização |
| Central de notificações | O Início já responde "o que mudou e o que fazer" |
| Escolha de área na entrada | A entrada pergunta só o perfil (docente, organização ou estudante) |
| Participantes e horas por estudante no projeto | A primeira versão vai até a proposta do projeto (orientação do Prof. Cristiano). Horas por pessoa dependem de os estudantes escolherem o projeto, que é o fluxo do estudante |
| Recusar demanda ("Não tenho interesse") | Decisão da equipe: a demanda simplesmente não recebe proposta |
