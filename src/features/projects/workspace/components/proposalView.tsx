import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { buttonClassName } from '@/components/ui/buttonStyles';
import { ArrowRightIcon, UndoIcon } from '@/components/ui/icons';
import { Page } from '@/components/ui/page';
import { SideCard, SideFact } from '@/components/ui/sideCard';
import { Tag } from '@/components/ui/tag';
import { formatShortDate } from '@/domain/calendar';
import { ORGANIZATION_LEFT } from '@/domain/deletedAccount';
import { canWithdraw, projectStage } from '@/domain/projectLifecycle';
import type { Project } from '@/domain/types';
import { paths } from '@/routes/paths';
import { pluralize } from '@/utils/format';
import { STAGE_COPY } from '../../shared/utils/projectPresentation';
import { WithdrawModal } from './withdrawModal';

/** O estado da proposta em uma frase e o que acontece agora. */
const situationOf = (project: Project) => {
  const { stage, endedBy, organization, organizationDeparted } = project;
  const { name } = organization;
  if (stage === 'sent') {
    return {
      title: `Esperando a resposta de ${name}`,
      steps: [
        'Ela vê seu nome, a turma, o semestre, o número de equipes e a sua mensagem.',
        'Se aceitar, o contato aparece para vocês dois, o plano vem escrito e começam as seis etapas.',
        'Se recusar, esta turma não propõe esta demanda de novo. Outra turma sua pode.',
      ],
    };
  }
  // De quem saiu não há o que propor de novo.
  if (stage === 'refused') {
    const next = organizationDeparted ? 'Nada mais fica pendente.' : 'Esta turma não propõe esta demanda de novo. Outra turma sua pode.';
    return { title: `${name} recusou esta proposta`, steps: [next] };
  }
  const byOrganization = organizationDeparted ? ORGANIZATION_LEFT : `${name} desistiu desta proposta`;
  return {
    title: endedBy === 'organization' ? byOrganization : 'Você desistiu desta proposta',
    steps: [organizationDeparted ? 'Nada mais fica pendente.' : 'Nada mais fica pendente. Enquanto a demanda estiver no cardápio, dá para propor de novo.'],
  };
};

/** A proposta que ainda não foi aceita, ou que terminou sem virar projeto. */
export const ProposalView = ({ project }: { project: Project }) => {
  const [withdrawing, setWithdrawing] = useState(false);
  const stage = STAGE_COPY[projectStage(project)];
  const situation = situationOf(project);

  return (
    <Page
      title={project.title}
      eyebrow={`Proposta · ${project.semester}`}
      back={{ to: paths.projects, label: 'Projetos' }}
      subtitle={
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Tag tone={stage.tone}>{stage.label}</Tag>
          <span>
            {project.organization.name} · {project.disciplineName}
          </span>
        </span>
      }
    >
      <div className="grid grid-cols-1 gap-10 lg:gap-12 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <section className="rounded-lg border border-line bg-canvas p-5 sm:p-6">
            <p className="text-h4">{situation.title}</p>
            {project.endReason && <p className="mt-2 text-body text-ink">Motivo: {project.endReason}</p>}
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-small text-ink-2">
              {situation.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ul>
            <div className="mt-5 flex flex-wrap gap-2">
              {/* De quem saiu, a demanda já não abre. */}
              {!project.organizationDeparted && (
                <Link to={paths.demand(project.demandId)} className={buttonClassName({ variant: 'secondary' })}>
                  Ver a demanda
                  <ArrowRightIcon size={16} />
                </Link>
              )}
              {canWithdraw(project, 'teacher') && (
                <Button variant="destructive" onClick={() => setWithdrawing(true)}>
                  <UndoIcon size={16} />
                  Desistir da proposta
                </Button>
              )}
            </div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-20 lg:self-start">
          <SideCard title="Sua proposta">
            <dl>
              <SideFact label="Turma">{project.disciplineName}</SideFact>
              <SideFact label="Equipes">{pluralize(project.teams, 'equipe', 'equipes')}</SideFact>
              <SideFact label="Enviada em">{formatShortDate(project.createdAt)}</SideFact>
              {project.message && <SideFact label="Sua mensagem">{project.message}</SideFact>}
            </dl>
          </SideCard>
        </aside>
      </div>

      {withdrawing && <WithdrawModal project={project} onClose={() => setWithdrawing(false)} />}
    </Page>
  );
};
