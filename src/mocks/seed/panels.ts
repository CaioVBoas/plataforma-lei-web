import type { PanelRecord } from '../db';

/** Combinados já mexidos. Os demais nascem do recorte da demanda, no primeiro acesso. */
export const PANELS: Record<string, PanelRecord> = {
  'hc-retornos-2026-2': {
    version: 3,
    scope: 'Aviso de retorno para quem mora fora do Recife, começando por SMS.',
    deliverables: 'Um protótipo que envia o aviso e uma lista dos retornos da semana.',
    requests: [
      { id: 'hc-retornos-2026-2-r1', text: 'Precisamos que o aviso também funcione para quem só tem WhatsApp.', createdAt: '2026-08-21' },
    ],
    history: [
      {
        id: 'hc-retornos-2026-2-h2',
        at: '2026-08-19',
        side: 'organization',
        field: 'deliverables',
        before: 'Um protótipo que envia o aviso.',
        after: 'Um protótipo que envia o aviso e uma lista dos retornos da semana.',
      },
      { id: 'hc-retornos-2026-2-h1', at: '2026-08-15', side: 'teacher', field: 'midterm', before: '2026-10-02', after: '2026-10-09' },
    ],
  },
  'hc-retornos-2025-2': {
    version: 1,
    scope: 'Agenda de retornos do ambulatório.',
    deliverables: 'Agenda de retornos com a lista do dia.',
    requests: [],
    history: [],
  },
};
