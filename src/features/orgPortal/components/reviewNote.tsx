import { formatShortDate } from '@/domain/calendar';
import { isTriageQuestion } from '@/domain/submission';
import type { SubmissionReview } from '@/domain/types';
import { WarningNote } from '@/components/ui/warningNote';

/** A pergunta da análise, ou o motivo de não publicar, no topo do detalhe e do formulário. */
export const ReviewNote = ({ review }: { review: SubmissionReview }) => (
  <WarningNote title={isTriageQuestion(review) ? 'Falta uma informação' : 'Não pôde ser publicada'} className="mb-8">
    <p className="text-body text-ink">{review.note}</p>
    <p className="mt-2 text-small text-ink-2">
      {review.by} · {formatShortDate(review.at)}
    </p>
  </WarningNote>
);
