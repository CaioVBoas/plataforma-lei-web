import { PANEL_FIELD_LABELS } from '@/domain/projectPanel';
import type { PanelChange, Party } from '@/domain/types';
import { panelDay, panelValueText, sideName } from './panelText';

export const PanelHistory = ({ history, reader }: { history: PanelChange[]; reader: Party }) => {
  if (history.length === 0) return null;
  // Mais recente primeiro, venha na ordem que vier.
  const ordered = [...history].sort((a, b) => b.at.localeCompare(a.at));

  return (
    <section className="mt-8">
      <h3 className="mb-3 text-h4 text-ink">O que já mudou</h3>
      <ul className="flex flex-col gap-3">
        {ordered.map((change) => (
          <li key={change.id} className="rounded-lg border border-line p-4">
            <p className="text-small font-semibold text-ink">
              {sideName(change.side, reader)} {change.side === 'organization' && reader === 'organization' ? 'mudaram' : 'mudou'} “{PANEL_FIELD_LABELS[change.field]}” em {panelDay(change.at)}
            </p>
            <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-small">
              <dt className="text-ink-3">Antes</dt>
              <dd className="whitespace-pre-line text-ink-2">{panelValueText(change.field, change.before)}</dd>
              <dt className="text-ink-3">Depois</dt>
              <dd className="whitespace-pre-line text-ink">{panelValueText(change.field, change.after)}</dd>
            </dl>
          </li>
        ))}
      </ul>
    </section>
  );
};
