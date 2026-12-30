import { z } from 'zod';
import { DEMAND_QUESTIONS, SUBMISSION_LIMITS } from '@/domain/submission';
import type { DemandDraft } from '@/domain/types';

const tooLong = (limit: number) => `Passou do limite de ${limit} caracteres. Apague um pouco do texto.`;

const required = (message: string, limit: number) => z.string().trim().min(1, message).max(limit, tooLong(limit));

/**
 * Validação das quatro perguntas. O que é obrigatório é o mesmo que o mock
 * confere ao enviar para a análise (`missingForReview`).
 */
export const demandFormSchema = z.object({
  description: required('Conte o que acontece hoje, em poucas linhas.', SUBMISSION_LIMITS.description),
  affectedPublic: required('Diga quem sofre com isso. Ex.: Pacientes do interior.', SUBMISSION_LIMITS.affectedPublic),
  expectedOutcome: required('Diga o que já ajudaria. Ex.: Um jeito de avisar o paciente na véspera.', SUBMISSION_LIMITS.expectedOutcome),
  offers: z
    .array(z.object({ value: z.string().trim().max(SUBMISSION_LIMITS.offer, tooLong(SUBMISSION_LIMITS.offer)) }))
    .refine((offers) => offers.some((offer) => offer.value), 'Escreva pelo menos uma coisa. Ex.: Uma conversa com a equipe.'),
  // Só demanda antiga tem referências. Aqui elas podem ser removidas, não escritas.
  references: z.array(z.object({ name: z.string(), url: z.string(), description: z.string() })),
});

export type DemandFormValues = z.input<typeof demandFormSchema>;

/** Os campos que têm pergunta na tela e podem faltar. */
export const FORM_FIELDS = ['description', 'affectedPublic', 'expectedOutcome', 'offers'] as const;

/** Nome e campo que recebe o cursor, para o aviso de "Falta preencher". */
export const FIELD_COPY: Record<(typeof FORM_FIELDS)[number], { label: string; focus: string }> = {
  description: { label: DEMAND_QUESTIONS.description, focus: 'description' },
  affectedPublic: { label: DEMAND_QUESTIONS.affectedPublic, focus: 'affectedPublic' },
  expectedOutcome: { label: DEMAND_QUESTIONS.expectedOutcome, focus: 'expectedOutcome' },
  offers: { label: DEMAND_QUESTIONS.offers, focus: 'offers.0.value' },
};

export const toFormValues = (draft: DemandDraft): DemandFormValues => ({
  description: draft.description,
  affectedPublic: draft.affectedPublic,
  expectedOutcome: draft.expectedOutcome,
  offers: draft.offers.length > 0 ? draft.offers.map((value) => ({ value })) : [{ value: '' }],
  references: draft.references.map((reference) => ({ ...reference })),
});

/** O formulário só mexe nas quatro respostas e tira referências: o resto da demanda segue como veio. */
export const toDraft = (values: DemandFormValues, base: DemandDraft): DemandDraft => ({
  title: base.title,
  problem: base.problem,
  skills: base.skills,
  constraints: base.constraints,
  meetingCadence: base.meetingCadence,
  references: values.references,
  description: values.description,
  affectedPublic: values.affectedPublic,
  expectedOutcome: values.expectedOutcome,
  offers: values.offers.map((offer) => offer.value.trim()).filter(Boolean),
});

const answersOf = ({ description, affectedPublic, expectedOutcome, offers, references }: DemandDraft) =>
  JSON.stringify([description.trim(), affectedPublic.trim(), expectedOutcome.trim(), offers, references.map((reference) => reference.url)]);

/** O que está na tela é diferente do que está guardado no servidor. */
export const hasChanges = (values: DemandFormValues, base: DemandDraft) => answersOf(toDraft(values, base)) !== answersOf(base);
