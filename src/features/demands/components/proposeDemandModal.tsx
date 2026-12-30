import { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/components/feedback/toastContext';
import { Button } from '@/components/ui/button';
import { Field, Textarea } from '@/components/ui/formControls';
import { ArrowLeftIcon, ArrowRightIcon, CloseIcon, PlusIcon, SendIcon } from '@/components/ui/icons';
import { Tag } from '@/components/ui/tag';
import { Modal } from '@/components/ui/modal';
import { Stepper } from '@/components/ui/stepper';
import { formatShortDate, isLinkWindowOpen } from '@/domain/calendar';
import { maxTeams } from '@/domain/disciplineRules';
import { PROPOSAL_LIMITS, proposalBlock } from '@/domain/projectLifecycle';
import { needsConfirmation, rankDisciplines, type DisciplineMatch } from '@/domain/matching';
import { NO_SKILLS_LABEL, STRENGTH_COPY, SUGGESTION_ORIGIN } from '../utils/demandPresentation';
import type { Demand, IsoDate, Project, SemesterCalendar } from '@/domain/types';
import { useApprovedCourses } from '@/features/account/useAccount';
import { NewClassForm } from '@/features/disciplines/components/newClassForm';
import { useCreateDiscipline } from '@/features/disciplines/useDisciplines';
import type { DisciplineWithUsage } from '@/features/disciplines/types';
import { LEVEL_COPY, projectsLabel } from '@/features/disciplines/utils/disciplinePresentation';
import { useProposeDemand } from '@/features/projects/shared/hooks/useProposeDemand';
import { useProjects } from '@/features/projects/shared/hooks/useProjects';
import { paths } from '@/routes/paths';
import { cn } from '@/utils/cn';
import { joinWithAnd, pluralize } from '@/utils/format';
import { DialogActions } from '@/components/ui/confirmDialog';
import { WarningNote } from '@/components/ui/warningNote';

const DEFAULT_TEAMS = 2;

const BLOCK_COPY = { open: 'Já propôs esta demanda', refused: 'A organização já recusou esta turma' } as const;
/** Por que a turma não pode propor, em texto. */
type Block = string | undefined;

interface DisciplineOptionProps {
  match: DisciplineMatch<DisciplineWithUsage>;
  demand: Demand;
  /** Por que esta turma não pode propor de novo. */
  block: Block;
  selected: boolean;
  name: string;
  onSelect: () => void;
}

const DisciplineOption = ({ match, demand, block, selected, name, onSelect }: DisciplineOptionProps) => {
  const { discipline } = match;
  const counted = match.noVerdict ? NO_SKILLS_LABEL : `Cobre ${match.covered.length} de ${demand.skills.length} competências`;
  // Turma abaixo do nível pedido não pode receber (RN-03).
  const blocked = match.aboveLevel || Boolean(block);
  return (
    <label
      className={cn(
        'flex items-start gap-3 rounded-md border px-3.5 py-3 transition-colors duration-100',
        blocked ? 'cursor-not-allowed border-line opacity-50' : 'cursor-pointer',
        selected ? 'border-accent bg-accent-soft' : !blocked && 'border-line hover:border-line-strong',
      )}
    >
      <input type="radio" name={name} checked={selected} disabled={blocked} onChange={onSelect} className="mt-1 accent-accent" />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-body font-medium text-ink">{discipline.name}</span>
          {!blocked && needsConfirmation(match) && <Tag tone="caution">{match.suggestion ? STRENGTH_COPY.weak : 'Não combina'}</Tag>}
        </span>
        <span className="mt-0.5 block text-small text-ink-2">
          {match.suggestion && !blocked ? `${SUGGESTION_ORIGIN}: ${STRENGTH_COPY[match.suggestion.strength].toLowerCase()}` : counted} ·{' '}
          {block ?? (match.aboveLevel ? `Acima do ${LEVEL_COPY[discipline.level].label.toLowerCase()}` : projectsLabel(discipline))}
        </span>
      </span>
    </label>
  );
};

/** O que acontece depois de enviar. Dito antes, para a decisão não ter surpresa. */
const WhatHappensNext = ({ demand, deadline }: { demand: Demand; deadline: IsoDate | undefined }) => (
  <div className="mt-6 rounded-md bg-canvas px-4 py-3.5">
    <p className="text-small font-medium text-ink">Depois de enviar</p>
    <ol className="mt-2 list-decimal space-y-1 pl-4 text-small text-ink-2">
      <li>{demand.organization.name} vê seu nome, a turma, as equipes e a mensagem, e aceita ou recusa.</li>
      <li>Se aceitar, vocês passam a ver o contato um do outro e o plano vem escrito para você revisar.</li>
      <li>Você tem até {deadline ? formatShortDate(deadline) : 'o prazo da turma'} para registrar no SIGAA. Até lá, pode desistir.</li>
    </ol>
  </div>
);

interface ProposeDemandModalProps {
  demand: Demand;
  disciplines: DisciplineWithUsage[];
  calendar: SemesterCalendar;
  /** Turma que já vem marcada, como a escolhida no Match Maker. Vale só se ela puder propor. */
  initialDisciplineId?: string;
  /** Quem quiser conduzir a chegada à proposta (a transição do Match Maker) a recebe aqui; sem isso, o modal avisa e navega. */
  onProposed?: (project: Project) => void;
  onClose: () => void;
}

/** A decisão principal do produto: escolher a turma e propor. Sem disciplina, o cadastro acontece aqui mesmo. */
export const ProposeDemandModal = ({ demand, disciplines, calendar, initialDisciplineId, onProposed, onClose }: ProposeDemandModalProps) => {
  const navigate = useNavigate();
  const toast = useToast();
  const formId = useId();
  const propose = useProposeDemand();
  const createDiscipline = useCreateDiscipline();
  const { data: courses } = useApprovedCourses();
  const { data: projects = [] } = useProjects();

  const ranked = rankDisciplines(demand, disciplines);
  const blockOf = ({ discipline }: DisciplineMatch<DisciplineWithUsage>): Block => {
    const block = proposalBlock(projects, demand.id, discipline.id);
    if (block) return BLOCK_COPY[block];
    if (isLinkWindowOpen(discipline, calendar.today)) return undefined;
    return discipline.dates ? `Prazo encerrado em ${formatShortDate(discipline.dates.linkDeadline)}` : 'Faltam as datas da turma';
  };
  const canPropose = (match: DisciplineMatch<DisciplineWithUsage>) => !match.aboveLevel && !blockOf(match);
  const firstAvailable = ranked.find(canPropose);
  const [chosenId, setChosenId] = useState(initialDisciplineId);
  const selectedMatch = ranked.find((match) => match.discipline.id === chosenId && canPropose(match)) ?? firstAvailable;
  const selected = selectedMatch?.discipline;
  const [creating, setCreating] = useState(disciplines.length === 0);
  // Cobertura baixa não bloqueia (regra 9): o docente pode propor, mas confirma que viu o aviso.
  const [acknowledged, setAcknowledged] = useState(false);
  const needsAck = Boolean(selectedMatch && needsConfirmation(selectedMatch));
  const teamLimit = selected ? maxTeams(selected) : 1;
  const [teams, setTeams] = useState(DEFAULT_TEAMS);
  const effectiveTeams = Math.min(teams, teamLimit);
  const [message, setMessage] = useState('');

  const confirm = () => {
    if (!selected) return;
    propose.mutate(
      { demandId: demand.id, disciplineId: selected.id, teams: effectiveTeams, message },
      {
        onSuccess: (project) => {
          if (onProposed) return onProposed(project);
          toast.show('Proposta enviada. A resposta aparece aqui.');
          navigate(paths.project(project.id));
        },
      },
    );
  };

  if (creating) {
    return (
      <Modal
        title="Cadastre a turma"
        description={`Para propor "${demand.title}", primeiro diga qual turma é essa.`}
        size="lg"
        onClose={onClose}
        footer={
          <DialogActions>
            <Button variant="secondary" size="xl" fullWidth onClick={() => (disciplines.length > 0 ? setCreating(false) : onClose())}>
              {disciplines.length > 0 ? <ArrowLeftIcon size={20} /> : <CloseIcon size={20} />}
              {disciplines.length > 0 ? 'Voltar' : 'Cancelar'}
            </Button>
            <Button variant="primary" size="xl" fullWidth type="submit" form={formId} disabled={createDiscipline.isPending || !courses?.length}>
              <ArrowRightIcon size={20} />
              Cadastrar e continuar
            </Button>
          </DialogActions>
        }
      >
        <NewClassForm
          formId={formId}
          calendar={calendar}
          onSubmit={(values) =>
            createDiscipline.mutate(values, {
              onSuccess: (discipline) => {
                setChosenId(discipline.id);
                setCreating(false);
              },
            })
          }
        />
        {createDiscipline.isError && (
          <p role="alert" className="mt-4 text-small text-critical">
            {createDiscipline.error.message}
          </p>
        )}
      </Modal>
    );
  }

  return (
    <Modal
      title="Propor para uma turma"
      description={`${demand.title}, de ${demand.organization.name}. Nada fica reservado: outra turma também pode propor.`}
      onClose={onClose}
      footer={
        <DialogActions>
          <Button variant="secondary" size="xl" fullWidth onClick={onClose}>
            <CloseIcon size={20} />
            Cancelar
          </Button>
          <Button variant="primary" size="xl" fullWidth disabled={!selected || (needsAck && !acknowledged) || propose.isPending} onClick={confirm}>
            <SendIcon size={20} />
            Enviar proposta
          </Button>
        </DialogActions>
      }
    >
      <fieldset>
        <legend className="mb-2 text-small font-medium text-ink-2">Qual turma</legend>
        <div className="flex flex-col gap-2">
          {ranked.map((match) => (
            <DisciplineOption
              key={match.discipline.id}
              match={match}
              demand={demand}
              block={blockOf(match)}
              name={`${formId}-discipline`}
              selected={match.discipline.id === selected?.id}
              onSelect={() => {
                setChosenId(match.discipline.id);
                setAcknowledged(false);
              }}
            />
          ))}
        </div>
        {!firstAvailable && (
          <p className="mt-2.5 text-small text-caution">Nenhuma turma pode propor esta demanda: já propuseram, foram recusadas, passaram do prazo ou estão abaixo do nível pedido. Cadastre outra turma.</p>
        )}
        <Button size="sm" className="mt-3" onClick={() => setCreating(true)}>
          <PlusIcon size={16} />
          Cadastrar outra turma
        </Button>
      </fieldset>

      {needsAck && selectedMatch && (
        <WarningNote role="alert" title={
            selectedMatch.suggestion
              ? `Esta demanda combina pouco com ${selectedMatch.discipline.name}`
              : `Esta demanda não serve para ${selectedMatch.discipline.name}`
          } className="mt-5">
          {selectedMatch.suggestion && (
            <p className="mb-2 text-small text-ink-2">
              {SUGGESTION_ORIGIN}: {selectedMatch.suggestion.reason}
            </p>
          )}
          <p className="text-small text-ink-2">
            {demand.skills.length > 0 && selectedMatch.discipline.skills.length > 0 && (
              <>
                A turma cobre {selectedMatch.covered.length} de {demand.skills.length} competências pedidas
                {selectedMatch.missing.length > 0 && ` e não trabalha ${joinWithAnd(selectedMatch.missing)}`}.{' '}
              </>
            )}
            Dá para propor, mas o resultado com a organização fica por sua conta.
          </p>
          <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-small text-ink">
            <input type="checkbox" checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} className="mt-0.5 accent-accent" />
            Entendo e quero propor para esta turma mesmo assim.
          </label>
        </WarningNote>
      )}

      {selected && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-small font-medium text-ink-2">Equipes nesta proposta</p>
            <p className="text-small text-ink-3">A turma forma até {pluralize(teamLimit, 'equipe', 'equipes')}.</p>
          </div>
          <Stepper
            label="equipes"
            value={effectiveTeams}
            min={1}
            max={teamLimit}
            onChange={setTeams}
            formatValue={(value) => pluralize(value, 'equipe', 'equipes')}
          />
        </div>
      )}

      <Field
        label={`Mensagem para ${demand.organization.name}. Não é obrigatório`}
        htmlFor={`${formId}-message`}
        hint="Conte em poucas linhas o que a turma quer fazer. Ela lê antes de responder."
        className="mt-6"
      >
        <Textarea id={`${formId}-message`} rows={3} maxLength={PROPOSAL_LIMITS.message} value={message} onChange={(event) => setMessage(event.target.value)} />
      </Field>

      <WhatHappensNext demand={demand} deadline={selected?.dates?.linkDeadline} />

      {propose.isError && (
        <p role="alert" className="mt-4 text-small text-critical">
          {propose.error.message}
        </p>
      )}
    </Modal>
  );
};
