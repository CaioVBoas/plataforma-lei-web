import { CLASS_LABELS } from '@/content/glossary';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { buttonClassName } from '@/components/ui/buttonStyles';
import { ArrowRightIcon, CheckIcon, FolderIcon, TrayIcon } from '@/components/ui/icons';
import { Page, Section } from '@/components/ui/page';
import { formatShortDate } from '@/domain/calendar';
import { projectStage } from '@/domain/projectLifecycle';
import { useAccount, useUpdateAccount } from '@/features/account/useAccount';
import { useCalendar } from '@/features/calendar/useCalendar';
import { useCurrentDisciplines } from '@/features/disciplines/useDisciplines';
import { useProjects } from '@/features/projects/shared/hooks/useProjects';
import { MILESTONE_COPY } from '@/features/projects/shared/utils/projectPresentation';
import { paths } from '@/routes/paths';
import { Faq, Rules, Stages, StepTabs, type FaqItem, type GuideStep, type RuleGroup } from './components/guideBlocks';
import { LeiContact } from './components/leiContact';

const goTo = (to: string, label: string) => (
  <Link to={to} className={buttonClassName({ variant: 'plain', size: 'sm' })}>
    {label}
    <ArrowRightIcon size={16} />
  </Link>
);

/** O caminho do docente, marcando o que ele já fez a partir dos dados dele. */
const useJourney = (): GuideStep[] => {
  const { data: disciplines = [] } = useCurrentDisciplines();
  const { data: projects = [] } = useProjects();
  const hasProposal = projects.length > 0;
  return [
    {
      title: 'Cadastre as turmas',
      text: 'Escolha uma das suas cadeiras aprovadas, diga quantos estudantes a turma tem e as datas dela. Marque também o que ela trabalha: é o que ajuda a dizer quais demandas combinam.',
      aside: goTo(paths.disciplines, CLASS_LABELS.classes),
      done: disciplines.length > 0,
    },
    {
      title: 'Proponha uma demanda para a turma',
      text: 'Achou no cardápio um problema que serve? Pergunte à organização o que precisar, escolha a turma e quantas equipes e envie a proposta. Se ela aceitar, o plano vem escrito e o contato é liberado.',
      aside: goTo(paths.menu, 'Cardápio'),
      done: hasProposal,
    },
    {
      title: 'Planeje e registre',
      text: 'Revise o plano, faça a reunião de abertura e registre no SIGAA. Até o registro, dá para desistir sem custo.',
      done: projects.some((project) => project.stage === 'registered'),
    },
    {
      title: 'Entregue e encerre',
      text: 'A turma faz uma entrega parcial e uma final. No fim, você conta em duas linhas o que ficou com a organização.',
      aside: goTo(paths.projects, 'Projetos'),
      done: projects.some((project) => projectStage(project) === 'done'),
    },
  ];
};

const RULE_GROUPS: RuleGroup[] = [
  {
    icon: <TrayIcon size={20} />,
    title: 'Propor para a turma',
    rules: [
      'Propor não reserva: outra turma também pode propor, e a organização aceita ou recusa cada uma.',
      'Cada organização diz com quantas turmas trabalha. No limite, as demandas dela saem do cardápio, e você pode pedir aviso para quando voltarem.',
      'Se a organização recusar, essa turma não propõe a mesma demanda de novo. Outra turma sua pode.',
      'Você e a organização podem desistir antes do registro no SIGAA.',
    ],
  },
  {
    icon: <CheckIcon size={20} />,
    title: 'Quando combina',
    rules: [
      'Só turmas do semestre atual recebem demandas, até o prazo do SIGAA de cada turma.',
      'A turma precisa cobrir metade das competências e estar na altura do curso que a demanda pede.',
      'Dúvidas vão pela própria demanda, e a resposta fica para todos.',
    ],
  },
  {
    icon: <FolderIcon size={20} />,
    title: 'Durante o projeto',
    rules: [
      'O contato da organização aparece quando ela aceita sua proposta.',
      'Depois do registro no SIGAA, o plano fica travado e não dá mais para desistir.',
      'Se você excluir a conta e a turma ficar sem outro docente, o projeto registrado fica pausado e a demanda volta ao cardápio.',
      'O resultado do encerramento vai para o histórico da organização e para o relatório que libera as horas.',
    ],
  },
];

const FAQ: FaqItem[] = [
  {
    question: 'Posso pensar antes de propor?',
    answer:
      'Pode. Leia com calma e pergunte à organização pela própria demanda. Enquanto você pensa, outro docente pode propor e ser aceito.',
  },
  {
    question: 'Isso é um projeto de extensão?',
    answer:
      'É extensão dentro da sala de aula: durante o semestre, a turma resolve um problema real junto com uma organização de fora da universidade. O projeto começa e termina com a turma, sem edital nem bolsa. O registro no SIGAA continua necessário para a carga horária de extensão contar.',
  },
  {
    question: 'Como os estudantes recebem as horas?',
    answer:
      'Pelo SIGAA. Depois do encerramento, você envia o relatório final com o resultado que escreveu aqui. Quando a PROExC aprova, o certificado de horas sai para os estudantes.',
  },
  {
    question: 'O que a organização recebe no fim?',
    answer:
      'O que cabe num semestre: pesquisa com usuários, protótipo ou prova de conceito. Um sistema pronto para uso costuma ficar fora. Combine isso na reunião de abertura para ninguém se frustrar.',
  },
  {
    question: 'Divido a turma com outro docente. Como fica?',
    answer: 'Convide o colega pelo e-mail institucional na página da turma. Vocês dois veem e editam os mesmos projetos.',
  },
  {
    question: 'A plataforma registra no SIGAA por mim?',
    answer: 'Não. Ela entrega o texto de cada campo pronto para copiar, com os limites do SIGAA, e guarda a data e o código que você informar.',
  },
  {
    question: 'E se a demanda for grande demais para um semestre?',
    answer:
      'Demandas marcadas como "Precisa de recorte" já avisam isso. O recorte é combinado na reunião de abertura e registrado no plano antes de ir para o SIGAA.',
  },
  {
    question: 'Quem fala com a organização?',
    answer: 'Você e as equipes, pelo canal que a organização prefere. O ponto focal e o e-mail ficam no card Organização, ao lado das etapas do projeto.',
  },
  {
    question: 'Posso propor duas demandas para a mesma turma?',
    answer: 'Pode. Uma turma pode ter vários projetos; o número de equipes de cada um precisa caber na turma.',
  },
];

const Journey = () => <StepTabs label="Seu caminho" steps={useJourney()} />;

export const GuidePage = () => {
  const { data: account } = useAccount();
  const { data: calendar } = useCalendar();
  const { mutate: markSeen } = useUpdateAccount();

  // Abrir o tutorial já conta como visto: o convite some do Início.
  useEffect(() => {
    if (account && !account.tutorialSeen) markSeen({ tutorialSeen: true });
  }, [account, markSeen]);

  return (
    <Page title="Como funciona" subtitle="Uma organização traz um problema real, o pedido é analisado e a sua turma resolve durante o semestre.">
      <Section title="Seu caminho" description="Clique num número para ver o passo.">
        <Journey />
      </Section>

      <Section
        title="As seis etapas do projeto"
        description={`Clique numa etapa para ver o que acontece nela. ${
          calendar?.linkDeadline ? `Em ${calendar.id}, o prazo para propor e registrar é ${formatShortDate(calendar.linkDeadline)}.` : 'O prazo para propor e registrar é o do SIGAA, informado em cada turma.'
        }`}
      >
        <Stages copy={MILESTONE_COPY} />
      </Section>

      <Section title="Regras">
        <Rules groups={RULE_GROUPS} />
      </Section>

      <Section title="Perguntas frequentes">
        <Faq items={FAQ} />
      </Section>

      <LeiContact />

      <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-8">
        <p className="text-body font-medium text-ink">Pronto para escolher a primeira demanda?</p>
        <Link to={paths.menu} className={buttonClassName({ variant: 'primary' })}>
          <TrayIcon size={16} />
          Abrir o cardápio
        </Link>
      </div>
    </Page>
  );
};
