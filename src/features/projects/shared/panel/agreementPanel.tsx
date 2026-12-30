import { useState } from 'react';
import { QueryView } from '@/components/feedback/queryStates';
import { Button } from '@/components/ui/button';
import { PencilIcon } from '@/components/ui/icons';
import { PANEL_FIELD_LABELS, PANEL_FIELDS, panelAccess, panelValues } from '@/domain/projectPanel';
import type { Party, Project } from '@/domain/types';
import { useCalendar } from '@/features/calendar/useCalendar';
import { useProjectPanel } from '../hooks/useProjectPanel';
import { AdjustmentRequests } from './adjustmentRequests';
import { PanelForm } from './panelForm';
import { PanelHistory } from './panelHistory';
import { panelValueText } from './panelText';

const INTRO: Record<Party, { edit: string; read: string }> = {
  teacher: {
    edit: 'Você e a organização podem mudar o combinado até o registro no SIGAA. O texto do SIGAA fica na aba Plano e é só seu.',
    read: 'O projeto foi registrado no SIGAA. O combinado fica aqui para consulta e não muda mais.',
  },
  organization: {
    edit: 'Vocês e o docente podem mudar o combinado até ele registrar o projeto na UFPE.',
    read: 'O docente já registrou o projeto na UFPE. O combinado fica aqui para consulta e não muda mais.',
  },
};

interface AgreementPanelProps {
  side: Party;
  project: Pick<Project, 'id' | 'stage' | 'milestones' | 'semester' | 'organizationDeparted'>;
  /** O fim do semestre da turma, que só o portal do docente conhece. */
  endsAt?: string;
  className?: string;
}

/** De quem saiu não se espera mudança nem resposta. Só o docente chega a ler. */
const DEPARTED_INTRO = 'A organização saiu da plataforma. Até o registro no SIGAA, você ainda pode mudar o combinado.';

/** O combinado de uma turma aceita: ler, mudar, pedir ajuste e ver o que já mudou. */
export const AgreementPanel = ({ side, project, endsAt, className }: AgreementPanelProps) => {
  const query = useProjectPanel(side, project.id);
  const { data: calendar } = useCalendar();
  const [editing, setEditing] = useState(false);
  const done = new Set<string>(project.milestones.filter((milestone) => milestone.doneAt).map((milestone) => milestone.id));

  return (
    <section id="combinado" aria-labelledby="combinado-titulo" className={className}>
      <h2 id="combinado-titulo" className="mb-1 text-h3 text-ink">
        O combinado
      </h2>
      <QueryView query={query}>
        {(panel) => {
          // O registro pode ter acabado de acontecer, antes de o combinado ser relido.
          const editable = panel.editable && panelAccess(project) === 'edit';
          const values = panelValues(panel);
          return (
            <>
              <p className="mb-4 text-small text-ink-2">{editable && project.organizationDeparted ? DEPARTED_INTRO : INTRO[side][editable ? 'edit' : 'read']}</p>
              {editing && calendar ? (
                <PanelForm
                  side={side}
                  projectId={project.id}
                  panel={panel}
                  // Sem o fim do semestre desta turma, quem confere o limite é a API.
                  semester={endsAt && calendar.id === project.semester ? { startsAt: calendar.startsAt, endsAt } : undefined}
                  done={done}
                  // Releitura que falha devolve os dados antigos: compará-los daria um conflito sem nada.
                  reload={async () => {
                    const { data, isError } = await query.refetch();
                    return isError ? undefined : data;
                  }}
                  onClose={() => setEditing(false)}
                />
              ) : (
                <div className="rounded-lg border border-line p-5 sm:p-6">
                  <dl className="flex flex-col gap-4">
                    {PANEL_FIELDS.map((field) => (
                      <div key={field}>
                        <dt className="text-small text-ink-3">{PANEL_FIELD_LABELS[field]}</dt>
                        <dd className="mt-0.5 text-body whitespace-pre-line text-ink">{panelValueText(field, values[field])}</dd>
                      </div>
                    ))}
                  </dl>
                  {editable && (
                    <Button variant="secondary" size="xl" className="mt-5" onClick={() => setEditing(true)}>
                      <PencilIcon size={20} />
                      Mudar o combinado
                    </Button>
                  )}
                </div>
              )}
              <AdjustmentRequests side={side} projectId={project.id} requests={panel.requests} editable={editable} organizationDeparted={project.organizationDeparted} />
              <PanelHistory history={panel.history} reader={side} />
            </>
          );
        }}
      </QueryView>
    </section>
  );
};
