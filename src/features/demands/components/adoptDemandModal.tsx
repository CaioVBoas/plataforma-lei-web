import { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/components/feedback/toastContext';
import { Button } from '@/components/ui/button';
import { ArrowLeftIcon, ArrowRightIcon, CloseIcon, FolderIcon, PlusIcon } from '@/components/ui/icons';
import { Tag } from '@/components/ui/tag';
import { Modal } from '@/components/ui/modal';
import { Stepper } from '@/components/ui/stepper';
import { formatShortDate } from '@/domain/calendar';
import { maxTeams } from '@/domain/disciplineRules';
import { needsConfirmation, rankDisciplines, type DisciplineMatch } from '@/domain/matching';
import { NO_SKILLS_LABEL } from '../utils/demandPresentation';
import type { Demand, Project, SemesterCalendar } from '@/domain/types';
import { DisciplineForm } from '@/features/disciplines/components/disciplineForm';
import { useCreateDiscipline } from '@/features/disciplines/useDisciplines';
import type { DisciplineWithUsage } from '@/features/disciplines/types';
import { LEVEL_COPY, projectsLabel } from '@/features/disciplines/utils/disciplinePresentation';
import { useAdoptDemand } from '@/features/projects/shared/hooks/useAdoptDemand';
import { paths } from '@/routes/paths';
import { cn } from '@/utils/cn';
import { joinWithAnd, pluralize } from '@/utils/format';
import { DialogActions } from '@/components/ui/confirmDialog';
import { WarningNote } from '@/components/ui/warningNote';

const DEFAULT_TEAMS = 2;

const canReceive = (match: DisciplineMatch<DisciplineWithUsage>) => !match.aboveLevel;

interface DisciplineOptionProps {
  match: DisciplineMatch<DisciplineWithUsage>;
  demand: Demand;
  selected: boolean;
  name: string;
  onSelect: () => void;
}

const DisciplineOption = ({ match, demand, selected, name, onSelect }: DisciplineOptionProps) => {
  const { discipline } = match;
  // Turma abaixo do nível pedido não pode receber (RN-03).
  const blocked = !canReceive(match);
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
          {!blocked && needsConfirmation(match) && <Tag tone="caution">Não combina</Tag>}
        </span>
        <span className="mt-0.5 block text-small text-ink-2">
          {match.noVerdict ? NO_SKILLS_LABEL : `Cobre ${match.covered.length} de ${demand.skills.length} competências`} ·{' '}
          {match.aboveLevel ? `Acima do ${LEVEL_COPY[discipline.level].label.toLowerCase()}` : projectsLabel(discipline)}
        </span>
      </span>
    </label>
  );
};

/** O que muda depois de confirmar. Dito antes, para a decisão não ter surpresa. */
const WhatHappensNext = ({ demand, calendar }: { demand: Demand; calendar: SemesterCalendar }) => (
  <div className="mt-6 rounded-md bg-canvas px-4 py-3.5">
    <p className="text-small font-medium text-ink">Depois de confirmar</p>
    <ol className="mt-2 list-decimal space-y-1 pl-4 text-small text-ink-2">
      <li>O projeto é criado com o plano já escrito para você revisar.</li>
      <li>{demand.organization.name} vê o projeto no portal dela e o contato do ponto focal aparece no projeto.</li>
      <li>Você tem até {formatShortDate(calendar.linkDeadline)} para registrar no SIGAA. Até lá, pode desistir.</li>
    </ol>
  </div>
);

interface AdoptDemandModalProps {
  demand: Demand;
  disciplines: DisciplineWithUsage[];
  calendar: SemesterCalendar;
  /** Turma que já vem marcada, como a escolhida no Match Maker. Vale só se ela puder receber a demanda. */
  initialDisciplineId?: string;
  /** Quem quiser conduzir a chegada ao projeto (a transição do Match Maker) recebe o projeto aqui; sem isso, o modal avisa e navega. */
  onAdopted?: (project: Project) => void;
  onClose: () => void;
}

/** A decisão principal do produto: escolher a turma e confirmar. Sem disciplina, o cadastro acontece aqui mesmo. */
export const AdoptDemandModal = ({ demand, disciplines, calendar, initialDisciplineId, onAdopted, onClose }: AdoptDemandModalProps) => {
  const navigate = useNavigate();
  const toast = useToast();
  const formId = useId();
  const adopt = useAdoptDemand();
  const createDiscipline = useCreateDiscipline();

  const ranked = rankDisciplines(demand, disciplines);
  const firstAvailable = ranked.find(canReceive);
  const preferred = ranked.find((match) => match.discipline.id === initialDisciplineId && canReceive(match));
  const [selectedId, setSelectedId] = useState((preferred ?? firstAvailable)?.discipline.id);
  const [creating, setCreating] = useState(disciplines.length === 0);
  const selectedMatch = ranked.find((match) => match.discipline.id === selectedId);
  const selected = selectedMatch?.discipline;
  // Cobertura baixa não bloqueia (regra 9): o docente pode levar, mas confirma que viu o aviso.
  const [acknowledged, setAcknowledged] = useState(false);
  const needsAck = Boolean(selectedMatch && needsConfirmation(selectedMatch));
  const teamLimit = selected ? maxTeams(selected) : 1;
  const [teams, setTeams] = useState(DEFAULT_TEAMS);
  const effectiveTeams = Math.min(teams, teamLimit);

  const confirm = () => {
    if (!selected) return;
    adopt.mutate(
      { demandId: demand.id, disciplineId: selected.id, teams: effectiveTeams },
      {
        onSuccess: (project) => {
          if (onAdopted) return onAdopted(project);
          toast.show('Projeto criado. Comece revisando o plano.');
          navigate(paths.project(project.id, 'plano'));
        },
      },
    );
  };

  if (creating) {
    return (
      <Modal
        title="Cadastre a disciplina"
        description={`Para levar "${demand.title}" para uma turma, primeiro diga qual turma é essa e o que ela trabalha.`}
        size="lg"
        onClose={onClose}
        footer={
          <DialogActions>
            <Button variant="secondary" size="xl" fullWidth onClick={() => (disciplines.length > 0 ? setCreating(false) : onClose())}>
              {disciplines.length > 0 ? <ArrowLeftIcon size={20} /> : <CloseIcon size={20} />}
              {disciplines.length > 0 ? 'Voltar' : 'Cancelar'}
            </Button>
            <Button variant="primary" size="xl" fullWidth type="submit" form={formId} disabled={createDiscipline.isPending}>
              <ArrowRightIcon size={20} />
              Cadastrar e continuar
            </Button>
          </DialogActions>
        }
      >
        <DisciplineForm
          formId={formId}
          defaultValues={{ name: '', code: '', level: demand.level, students: 40, teamSize: 5, skills: demand.skills }}
          onSubmit={(values) =>
            createDiscipline.mutate(values, {
              onSuccess: (discipline) => {
                setSelectedId(discipline.id);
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
      title="Levar para uma disciplina"
      description={`${demand.title}, de ${demand.organization.name}.`}
      onClose={onClose}
      footer={
        <DialogActions>
          <Button variant="secondary" size="xl" fullWidth onClick={onClose}>
            <CloseIcon size={20} />
            Cancelar
          </Button>
          <Button variant="primary" size="xl" fullWidth disabled={!selected || (needsAck && !acknowledged) || adopt.isPending} onClick={confirm}>
            <FolderIcon size={20} />
            Criar projeto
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
              name={`${formId}-discipline`}
              selected={match.discipline.id === selectedId}
              onSelect={() => {
                setSelectedId(match.discipline.id);
                setAcknowledged(false);
              }}
            />
          ))}
        </div>
        {!firstAvailable && (
          <p className="mt-2.5 text-small text-caution">Nenhuma turma pode receber esta demanda: estão abaixo do nível pedido. Ajuste uma disciplina ou cadastre outra.</p>
        )}
        <Button size="sm" className="mt-3" onClick={() => setCreating(true)}>
          <PlusIcon size={16} />
          Cadastrar outra disciplina
        </Button>
      </fieldset>

      {needsAck && selectedMatch && (
        <WarningNote role="alert" title={`Esta demanda não serve para ${selectedMatch.discipline.name}`} className="mt-5">
          <p className="text-small text-ink-2">
            A turma cobre {selectedMatch.covered.length} de {demand.skills.length} competências pedidas
            {selectedMatch.missing.length > 0 && ` e não trabalha ${joinWithAnd(selectedMatch.missing)}`}. Dá para levar, mas o resultado com a organização fica
            por sua conta.
          </p>
          <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-small text-ink">
            <input type="checkbox" checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} className="mt-0.5 accent-accent" />
            Entendo e quero levar para esta turma mesmo assim.
          </label>
        </WarningNote>
      )}

      {selected && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-small font-medium text-ink-2">Equipes neste projeto</p>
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

      <WhatHappensNext demand={demand} calendar={calendar} />

      {adopt.isError && (
        <p role="alert" className="mt-4 text-small text-critical">
          {adopt.error.message}
        </p>
      )}
    </Modal>
  );
};
