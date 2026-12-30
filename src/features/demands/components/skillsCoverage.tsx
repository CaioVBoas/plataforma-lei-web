import { CoverageMeter } from '@/components/ui/coverageMeter';
import { CheckIcon } from '@/components/ui/icons';
import { Tag } from '@/components/ui/tag';
import type { DisciplineMatch } from '@/domain/matching';
import type { DisciplineWithUsage } from '@/features/disciplines/types';
import { LEVEL_COPY } from '@/features/disciplines/utils/disciplinePresentation';
import { cn } from '@/utils/cn';

/** Cada competência pedida com o sinal de pronto quando a turma já a trabalha. Leitor de tela ouve o estado. */
export const SkillChecklist = ({ skills, covered, className }: { skills: string[]; covered: Set<string>; className?: string }) => (
  <ul className={cn('space-y-1.5', className)}>
    {skills.map((skill) => (
      <li key={skill} className={cn('flex items-center gap-2 text-small', covered.has(skill) ? 'text-ink' : 'text-ink-3')}>
        <span
          aria-hidden="true"
          className={cn('flex size-4 shrink-0 items-center justify-center rounded-full', covered.has(skill) ? 'bg-positive text-white' : 'border border-line-strong')}
        >
          {covered.has(skill) && <CheckIcon size={11} strokeWidth={2.8} />}
        </span>
        <span className="min-w-0 truncate">{skill}</span>
        <span className="sr-only">{covered.has(skill) ? ', a turma trabalha' : ', falta'}</span>
      </li>
    ))}
  </ul>
);

interface SkillsCoverageProps {
  skills: string[];
  matches: DisciplineMatch<DisciplineWithUsage>[];
}

/**
 * Uma coluna por disciplina: quantas competências a turma já trabalha, quais
 * são e quais faltam. Sem disciplina cadastrada, só a lista do que a demanda pede.
 */
export const SkillsCoverage = ({ skills, matches }: SkillsCoverageProps) => {
  if (skills.length === 0) {
    return <p className="text-body text-ink-2">As competências desta demanda ainda não foram definidas. Por isso não dá para dizer quanto as suas turmas cobrem.</p>;
  }

  if (matches.length === 0) {
    return (
      <>
        <div className="flex flex-wrap gap-1.5">
          {skills.map((skill) => (
            <Tag key={skill}>{skill}</Tag>
          ))}
        </div>
        <p className="mt-4 text-small text-ink-3">Cadastre uma turma deste semestre para ver quanto ela já cobre.</p>
      </>
    );
  }

  const suggested = matches.some((match) => match.suggestion);

  return (
    <>
      {suggested && <p className="mb-4 text-small text-ink-2">Contagem das competências cadastradas, para você conferir a sugestão.</p>}
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {matches.map((match, index) => {
          const covered = new Set(match.covered);
          return (
            <li key={match.discipline.id} className={cn('rounded-lg border p-4', match.countedFits ? 'border-fact-line bg-fact' : 'border-line')}>
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 text-body font-semibold text-ink">{match.discipline.name}</p>
                {!suggested && index === 0 && match.fits && <Tag tone="positive">Combina mais</Tag>}
              </div>
              {match.discipline.skills.length === 0 ? (
                <p className="mt-2 text-small text-ink-2">A turma ainda não tem competências marcadas. Marque na página da turma.</p>
              ) : (
                <>
                  <div className="mt-2 flex items-center gap-2.5">
                    <CoverageMeter covered={match.covered.length} total={skills.length} fits={match.countedFits} />
                    <span className="text-small text-ink-2 tabular-nums">
                      {match.covered.length} de {skills.length}
                    </span>
                  </div>
                  <SkillChecklist skills={skills} covered={covered} className="mt-3" />
                </>
              )}
              {match.aboveLevel && (
                <p className="mt-3 text-small text-caution">
                  Pede mais do que a turma, que está no {LEVEL_COPY[match.discipline.level].label.toLowerCase()}.
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
};
