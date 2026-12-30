import { useState, type FormEvent } from 'react';
import { useToast } from '@/components/feedback/toastContext';
import { Button } from '@/components/ui/button';
import { FormGroup } from '@/components/ui/formControls';
import { CloseIcon, PencilIcon, SaveIcon } from '@/components/ui/icons';
import type { Account } from '@/domain/types';
import { CourseChoice } from '@/features/courses/components/courseChoice';
import { CourseList } from '@/features/courses/components/courseLine';
import { approvedKeys, startingKeys } from '@/features/courses/courseSelection';
import { useCourseOptions } from '@/features/courses/useCourseCatalog';
import { useUpdateCourses } from '../useAccount';

const COURSES_HINT = 'Cada cadeira tem a sua situação. As aprovadas ficam no seu perfil; cadeira nova passa por análise.';

/** Editar as cadeiras no perfil: as aprovadas aparecem fixas, e as recusadas não vêm marcadas. */
const CoursesEditor = ({ account, onClose }: { account: Account; onClose: () => void }) => {
  const toast = useToast();
  const courses = useCourseOptions();
  const update = useUpdateCourses();
  const [keys, setKeys] = useState(() => startingKeys(account.courses ?? []));
  const [touched, setTouched] = useState(false);
  const error = touched && keys.length === 0 ? 'Escolha pelo menos uma cadeira.' : undefined;

  const save = (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (keys.length === 0) return;
    update.mutate(keys, {
      onSuccess: () => {
        toast.show('Cadeiras salvas.');
        onClose();
      },
    });
  };

  return (
    <form onSubmit={save} noValidate aria-label="Editar cadeiras" className="@container rounded-lg border border-accent bg-surface p-6 sm:p-7">
      <FormGroup title="Cadeiras" hint={COURSES_HINT}>
        <CourseChoice id="conta-cadeiras" courses={courses} value={keys} onChange={setKeys} fixed={approvedKeys(account.courses ?? [])} known={account.courses} error={error} />
      </FormGroup>
      <div className="mt-8 flex flex-wrap items-center justify-end gap-3 border-t border-line pt-6">
        {update.isError && (
          <p role="alert" className="mr-auto text-small text-critical">
            {update.error.message}
          </p>
        )}
        <Button variant="secondary" size="xl" onClick={onClose}>
          <CloseIcon size={20} />
          Cancelar
        </Button>
        <Button variant="primary" size="xl" type="submit" disabled={update.isPending}>
          <SaveIcon size={20} />
          {update.isPending ? 'Salvando' : 'Salvar cadeiras'}
        </Button>
      </div>
    </form>
  );
};

/** As cadeiras no perfil: cada uma com a sua situação, e "Editar cadeiras" para mudar a escolha. */
export const AccountCourses = ({ account }: { account: Account }) => {
  const [editing, setEditing] = useState(false);

  if (editing) return <CoursesEditor account={account} onClose={() => setEditing(false)} />;

  return (
    <div className="@container rounded-lg border border-line bg-surface p-6 sm:p-7">
      <FormGroup
        title="Cadeiras"
        hint={COURSES_HINT}
        aside={
          <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
            <PencilIcon size={16} />
            Editar cadeiras
          </Button>
        }
      >
        {account.courses && account.courses.length > 0 ? <CourseList courses={account.courses} /> : <p className="text-body text-ink-3">Nenhuma cadeira escolhida.</p>}
      </FormGroup>
    </div>
  );
};
