import type { Clarification } from '@/domain/types';

/** O que a análise perguntou à organização e o que ela respondeu. */
export const Clarifications = ({ items }: { items: Clarification[] }) => (
  <dl className="space-y-4">
    {items.map(({ question, answer }) => (
      <div key={question}>
        <dt className="text-body font-medium text-ink">{question}</dt>
        <dd className="mt-1 text-body whitespace-pre-line text-ink-2">{answer}</dd>
      </div>
    ))}
  </dl>
);
