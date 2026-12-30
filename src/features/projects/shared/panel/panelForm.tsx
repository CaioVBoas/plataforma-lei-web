import { useId, useState } from 'react';
import { useToast } from '@/components/feedback/toastContext';
import { Button } from '@/components/ui/button';
import { AutoResizeTextarea, Field, Input } from '@/components/ui/formControls';
import { CheckIcon } from '@/components/ui/icons';
import { WarningNote } from '@/components/ui/warningNote';
import { dueDay } from '@/domain/calendar';
import {
  DATE_FIELDS,
  PANEL_FIELD_LABELS,
  PANEL_FIELDS,
  PANEL_LIMITS,
  panelChanges,
  PanelOutdatedError,
  panelProblems,
  panelValues,
  type PanelValues,
  type SemesterRange,
} from '@/domain/projectPanel';
import type { PanelField, Party, ProjectPanel } from '@/domain/types';
import { useUpdatePanel } from '../hooks/useProjectPanel';
import { panelValueText } from './panelText';

interface PanelFormProps {
  side: Party;
  projectId: string;
  panel: ProjectPanel;
  /** O início e o fim do semestre da turma, quando o site os tem. */
  semester?: SemesterRange;
  /** Etapas já feitas: a data delas não muda. */
  done: ReadonlySet<string>;
  /** Relê o combinado depois que o servidor recusa uma versão antiga. */
  reload: () => Promise<ProjectPanel | undefined>;
  onClose: () => void;
}

export const PanelForm = ({ side, projectId, panel, semester, done, reload, onClose }: PanelFormProps) => {
  const id = useId();
  const toast = useToast();
  const update = useUpdatePanel(side, projectId);
  // A versão de onde a pessoa partiu: é ela que vai na gravação, para o servidor recusar se algo mudou.
  const [base, setBase] = useState(panel);
  const [edits, setEdits] = useState<Partial<PanelValues>>({});
  const [outdated, setOutdated] = useState<PanelField[]>();
  const [reloading, setReloading] = useState(false);
  const [reloadFailed, setReloadFailed] = useState(false);
  // Enquanto salva, e até a versão nova chegar, nada se digita: o que entrasse agora se perderia.
  const busy = update.isPending || reloading;

  const saved = panelValues(base);
  const values: PanelValues = { ...saved, ...edits };
  const changes = panelChanges(saved, edits);
  const problems = panelProblems(saved, changes, semester, done);
  const reader = side === 'organization' ? 'vocês escreviam' : 'você escrevia';

  const edit = (field: PanelField, value: string) => setEdits((current) => ({ ...current, [field]: value }));
  const keepNew = (field: PanelField) => setEdits(({ [field]: _discarded, ...rest }) => rest);

  const save = () => {
    setReloadFailed(false);
    update.mutate(
      { version: base.version, changes },
      {
        onSuccess: () => {
          toast.show('Mudanças salvas.');
          onClose();
        },
        onError: async (error) => {
          if (!(error instanceof PanelOutdatedError)) return;
          setReloading(true);
          const fresh = await reload();
          setReloading(false);
          if (!fresh) {
            setReloadFailed(true);
            return;
          }
          const before = panelValues(base);
          const after = panelValues(fresh);
          // Campo mexido e desfeito não é mudança da pessoa: sem isto ele reverteria o outro lado.
          setEdits((current) => panelChanges(before, current));
          // Um segundo conflito soma ao primeiro, que a pessoa pode não ter conferido ainda.
          setOutdated((previous) => PANEL_FIELDS.filter((field) => previous?.includes(field) || before[field] !== after[field]));
          setBase(fresh);
        },
      },
    );
  };

  return (
    <form
      noValidate
      className="flex flex-col gap-5 rounded-lg border border-line bg-surface p-5 sm:p-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (Object.keys(changes).length === 0) onClose();
        else if (Object.keys(problems).length === 0) save();
      }}
    >
      <fieldset disabled={busy} className="contents">
        {outdated && (
          <WarningNote role="alert" title={`O combinado mudou enquanto ${reader}`}>
            <p>Nada foi salvo, e o que está nos campos continua lá. Confira e salve de novo.</p>
            <ul className="mt-2 flex flex-col gap-3">
              {outdated.map((field) => (
                <li key={field}>
                  <p className="font-semibold">{PANEL_FIELD_LABELS[field]} agora está assim:</p>
                  <p className="whitespace-pre-line">{panelValueText(field, saved[field])}</p>
                  {edits[field] !== undefined && edits[field] !== saved[field] && (
                    <Button variant="secondary" size="xl" className="mt-1.5 max-w-full" onClick={() => keepNew(field)}>
                      Ficar com este e apagar o meu
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </WarningNote>
        )}

        {(['scope', 'deliverables'] as const).map((field) => (
          <Field
            key={field}
            label={PANEL_FIELD_LABELS[field]}
            htmlFor={`${id}-${field}`}
            error={problems[field]}
            hint={`${values[field].length} de ${PANEL_LIMITS[field]} caracteres.`}
          >
            <AutoResizeTextarea id={`${id}-${field}`} maxLength={PANEL_LIMITS[field]} value={values[field]} onChange={(event) => edit(field, event.target.value)} />
          </Field>
        ))}

        {/* As colunas saem do espaço do próprio formulário, que pode ser uma coluna estreita numa janela larga. */}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-4">
          {DATE_FIELDS.map((field) => (
            <Field
              key={field}
              label={PANEL_FIELD_LABELS[field]}
              htmlFor={`${id}-${field}`}
              error={problems[field]}
              hint={done.has(field) ? 'Já aconteceu.' : undefined}
            >
              <Input
                id={`${id}-${field}`}
                type="date"
                min={semester?.startsAt}
                max={semester?.endsAt}
                disabled={done.has(field)}
                value={dueDay(values[field])}
                onChange={(event) => edit(field, event.target.value)}
              />
            </Field>
          ))}
        </div>

        {update.isError && !(update.error instanceof PanelOutdatedError) && (
          <p role="alert" className="text-small text-critical">
            {update.error.message}
          </p>
        )}
        {reloadFailed && (
          <p role="alert" className="text-small text-critical">
            O combinado mudou, mas não deu para ler a versão nova. Nada foi salvo, e o que você digitou continua. Salve de novo em instantes.
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <Button variant="primary" size="xl" type="submit">
            <CheckIcon size={20} />
            {busy ? 'Salvando' : 'Salvar mudanças'}
          </Button>
          <Button variant="secondary" size="xl" onClick={onClose}>
            Cancelar
          </Button>
        </div>
      </fieldset>
    </form>
  );
};
