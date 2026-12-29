import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { buttonClassName } from '@/components/ui/buttonStyles';
import { ArrowRightIcon, ChatIcon, CheckIcon, FolderIcon, PlusIcon } from '@/components/ui/icons';
import { Page, Section } from '@/components/ui/page';
import { projectStage } from '@/domain/projectLifecycle';
import type { OrgDemandStage } from '@/domain/submission';
import { Faq, Rules, Stages, StepTabs, type FaqItem, type GuideStep, type RuleGroup } from '@/features/guide/components/guideBlocks';
import { LeiContact } from '@/features/guide/components/leiContact';
import { paths } from '@/routes/paths';
import { useMarkOrgTutorialSeen, useOrgAccount, useOrgDemands } from './useOrgPortal';
import { ORG_MILESTONE_COPY } from './utils/orgPresentation';

const goTo = (to: string, label: string) => (
  <Link to={to} className={buttonClassName({ variant: 'plain', size: 'sm' })}>
    {label}
    <ArrowRightIcon size={16} />
  </Link>
);

/** O caminho de uma demanda, marcando até onde as da organização já chegaram. */
const useJourney = (): GuideStep[] => {
  const { data: demands = [] } = useOrgDemands();
  const reached = (...stages: OrgDemandStage[]) => demands.some((demand) => stages.includes(demand.stage));
  // Um projeto encerrado já percorreu o caminho até o fim, mesmo com outro em aberto na mesma demanda.
  const finished = reached('done') || demands.some((demand) => demand.projects.some((project) => projectStage(project) === 'done'));
  return [
    {
      title: 'Contem o problema',
      text: 'São quatro perguntas: o que acontece hoje, quem sofre com isso, o que ajudaria e o que vocês podem oferecer. Dá para salvar rascunho. Não precisa saber de tecnologia.',
      aside: goTo(paths.orgNewDemand, 'Submeter demanda'),
      done: reached('in-review', 'needs-changes', 'open', 'in-project', 'done'),
    },
    {
      title: 'O texto é analisado',
      text: 'A análise dá um nome à demanda, indica o que a turma precisa saber e, se faltar algo, faz uma pergunta. Aprovada, a demanda entra no cardápio.',
      done: reached('open', 'in-project', 'done'),
    },
    {
      title: 'Vocês aceitam a turma',
      text: 'Docentes do CIn veem a demanda, podem perguntar e pedir para trabalhar nela com uma turma. Vocês aceitam ou recusam cada pedido.',
      aside: goTo(paths.orgDemands('cardapio'), 'No cardápio'),
      done: finished || reached('in-project'),
    },
    {
      title: 'A turma trabalha com vocês',
      text: 'Vocês recebem o contato do docente e combinam tudo na reunião de abertura. Durante o semestre, há uma entrega parcial e uma final.',
      aside: goTo(paths.orgProjects, 'Projetos'),
      done: finished || reached('in-project'),
    },
    {
      title: 'O resultado fica com vocês',
      text: 'No fim, o docente conta o que ficou com vocês. O texto entra no perfil da organização, para a próxima turma não começar do zero.',
      done: finished,
    },
  ];
};

const RULE_GROUPS: RuleGroup[] = [
  {
    icon: <CheckIcon size={20} />,
    title: 'Análise',
    rules: [
      'Toda demanda é analisada antes de entrar no cardápio.',
      'Se faltar algo, a pergunta aparece no topo da demanda. É só responder.',
      'Rascunho só vocês veem e pode ser apagado. O que foi enviado fica registrado.',
    ],
  },
  {
    icon: <ChatIcon size={20} />,
    title: 'No cardápio',
    rules: [
      'Docentes perguntam pela própria demanda. A resposta de vocês fica visível para todos.',
      'Vários docentes podem pedir a mesma demanda. Vocês respondem um por um.',
      'Cada turma aceita ocupa um lugar. No limite de turmas, as demandas saem do cardápio até um lugar voltar.',
      'Recusando, aquela turma não pede a mesma demanda de novo. Outras podem.',
    ],
  },
  {
    icon: <FolderIcon size={20} />,
    title: 'Durante o projeto',
    rules: [
      'O contato de vocês só aparece para o docente cuja turma vocês aceitaram.',
      'Vocês participam da reunião de abertura, da entrega parcial e da entrega final.',
      'Vocês e o docente podem desistir até o registro do projeto na UFPE.',
      'Se o docente sair da plataforma e a turma ficar sem outro docente, o projeto fica pausado e a demanda volta ao cardápio para outra turma.',
      'O plano e as anotações da turma são do docente. Vocês acompanham as etapas.',
    ],
  },
];

const FAQ: FaqItem[] = [
  {
    question: 'Tem algum custo?',
    answer: 'Não. É extensão universitária: a turma aprende resolvendo um problema real de vocês, e a UFPE registra as horas dos estudantes.',
  },
  {
    question: 'O que a organização recebe no fim?',
    answer:
      'O que cabe num semestre: pesquisa com usuários, protótipo ou prova de conceito. Um sistema pronto para uso costuma ficar fora. Isso é combinado na reunião de abertura.',
  },
  {
    question: 'Quanto tempo a equipe de vocês vai gastar?',
    answer: 'A reunião de abertura, as reuniões no ritmo que vocês indicaram e as duas entregas. O ritmo fica no perfil de vocês.',
  },
  {
    question: 'Precisamos saber de tecnologia?',
    answer: 'Não. Contem o problema como vocês vivem. A análise traduz isso no que a turma precisa saber.',
  },
  {
    question: 'Quem lê o que escrevemos?',
    answer:
      'O texto vai para o Gemini, do Google, uma inteligência artificial, antes de entrar no cardápio. Nesta fase de testes, o Google pode usá-lo para melhorar os serviços dele. Nenhuma pessoa revisa antes de publicar.',
  },
  {
    question: 'E se o problema envolver dados pessoais?',
    answer: 'Contem o problema sem falar de pessoas específicas. A turma trabalha com dados sem nomes e segue a LGPD. As regras de sigilo são combinadas na reunião de abertura.',
  },
  {
    question: 'E se nenhum docente escolher a demanda?',
    answer: 'Ela continua no cardápio, à vista dos docentes do semestre seguinte.',
  },
  {
    question: 'Podemos enviar mais de uma demanda?',
    answer: 'Pode. Cada problema vira uma demanda. Contem um de cada vez.',
  },
];

export const OrgGuidePage = () => {
  const journey = useJourney();
  const { data: account } = useOrgAccount();
  const { mutate: markSeen } = useMarkOrgTutorialSeen();

  // Abrir o Como funciona já conta como visto: o convite some do Início.
  useEffect(() => {
    if (account && !account.tutorialSeen) markSeen();
  }, [account, markSeen]);

  return (
    <Page title="Como funciona" subtitle="Vocês contam um problema real, o texto é analisado e uma turma do CIn trabalha nele durante o semestre.">
      <Section title="O caminho de uma demanda" description="Clique num número para ver o passo.">
        <StepTabs label="O caminho de uma demanda" steps={journey} />
      </Section>

      <Section title="As seis etapas do projeto" description="Clique numa etapa para ver o que acontece nela.">
        <Stages copy={ORG_MILESTONE_COPY} />
      </Section>

      <Section title="Regras">
        <Rules groups={RULE_GROUPS} />
      </Section>

      <Section title="Perguntas frequentes">
        <Faq items={FAQ} />
      </Section>

      <LeiContact />

      <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-8">
        <p className="text-body font-medium text-ink">Tem um problema que uma turma pode resolver?</p>
        <Link to={paths.orgNewDemand} className={buttonClassName({ variant: 'primary' })}>
          <PlusIcon size={16} />
          Submeter demanda
        </Link>
      </div>
    </Page>
  );
};
