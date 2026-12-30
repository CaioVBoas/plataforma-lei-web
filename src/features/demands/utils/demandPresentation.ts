import { daysBetween } from '@/domain/calendar';
import type { DisciplineMatch } from '@/domain/matching';
import type { Demand, DemandConstraint, IsoDate, MatchStrength, ProposalStage, ScopeFit } from '@/domain/types';
import type { StatusTone } from '@/components/ui/statusLabel';

/** Publicada há até uma semana: aparece como nova. */
const NEW_FOR_DAYS = 7;

export const isNew = (demand: Demand, today: IsoDate) => daysBetween(demand.publishedAt, today) <= NEW_FOR_DAYS;

export const SCOPE_COPY: Record<ScopeFit, { label: string; tone: StatusTone }> = {
  fits: { label: 'Cabe no semestre', tone: 'neutral' },
  'needs-cut': { label: 'Precisa de recorte', tone: 'caution' },
};

export const EXPECTED_OUTCOME_TITLE = 'O que ajudaria, nas palavras da organização';

/** Sem um recorte próprio, o escopo repete o que a organização escreveu: não se mostra duas vezes. */
export const ownScopeNote = ({ scopeNote, expectedOutcome }: Pick<Demand, 'scopeNote' | 'expectedOutcome'>) =>
  scopeNote === expectedOutcome ? undefined : scopeNote;

export const NO_SKILLS_LABEL = 'Competências ainda não definidas';

export const STRENGTH_COPY: Record<MatchStrength, string> = { strong: 'Combina muito', good: 'Combina bem', weak: 'Combina pouco' };

/** De onde vem o veredito que não é a contagem de competências. */
export const SUGGESTION_ORIGIN = 'Sugestão automática';

/** Versão curta para tag: a disciplina que mais combina, ou por que nenhuma combina. */
export const matchTag = (demand: Pick<Demand, 'skills'>, best: DisciplineMatch | undefined): { label: string; tone: StatusTone } => {
  if (best?.suggestion && !best.aboveLevel) return { label: `${STRENGTH_COPY[best.suggestion.strength]} com ${best.discipline.name}`, tone: best.fits ? 'accent' : 'neutral' };
  if ((demand.skills.length === 0 || best?.noVerdict) && !best?.aboveLevel) return { label: NO_SKILLS_LABEL, tone: 'neutral' };
  if (!best) return { label: 'Sem turma cadastrada', tone: 'neutral' };
  if (best.fits) return { label: best.discipline.name, tone: 'accent' };
  return { label: best.aboveLevel ? 'Acima do nível das suas turmas' : 'Não combina com suas turmas', tone: 'neutral' };
};

/** O que pesa na rotina da turma, dito antes de aceitar. */
export const CONSTRAINT_COPY: Record<DemandConstraint, { label: string; detail: string }> = {
  'on-site': { label: 'Presencial', detail: 'A turma precisa ir até a organização em parte do semestre.' },
  'sensitive-data': { label: 'Dados sensíveis', detail: 'Há dados pessoais. A turma trabalha com dados anonimizados e segue a LGPD.' },
  confidential: { label: 'Sigilo', detail: 'Parte do que a turma vê não pode ser divulgada. Combine as regras na reunião de abertura.' },
};

/** O que cabe num semestre, dito no começo para a organização não esperar um sistema pronto. */
export const SEMESTER_DELIVERY =
  'Pesquisa com usuários, protótipo ou prova de conceito. Um sistema pronto para uso costuma ficar fora de um semestre; combine isso com a organização na reunião de abertura.';

/** A etiqueta da demanda que o docente já propôs. */
export const MY_PROPOSAL_TAG: Record<ProposalStage, string> = {
  sent: 'Proposta enviada',
  negotiating: 'Proposta aceita',
  registered: 'Seu projeto',
  refused: 'Proposta recusada',
  withdrawn: 'Proposta desfeita',
};
