import { useState, type FormEvent } from 'react';
import { useToast } from '@/components/feedback/toastContext';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/formControls';
import { CloseIcon, SaveIcon } from '@/components/ui/icons';
import type { Account } from '@/domain/types';
import { CourseChoice } from '@/features/courses/components/courseChoice';
import { startingKeys, approvedKeys } from '@/features/courses/courseSelection';
import { useCourseOptions } from '@/features/courses/useCourseCatalog';
import { useUpdateAccount, useUpdateCourses } from '@/features/account/useAccount';

type Failed = 'data' | 'courses';

/**
 * Corrigir o cadastro enquanto ele não está aprovado: nome, departamento e
 * cadeiras. Os dados são salvos antes das cadeiras; se as cadeiras falharem, a
 * tela diz isso e a escolha continua aqui para tentar de novo.
 */
export const ReviewCorrection = ({ account, onDone, onCancel }: { account: Account; onDone: () => void; onCancel: () => void }) => {
  const toast = useToast();
  const courses = useCourseOptions();
  const updateAccount = useUpdateAccount();
  const updateCourses = useUpdateCourses();
  const [name, setName] = useState(account.name);
  const [department, setDepartment] = useState(account.department);
  const [keys, setKeys] = useState(() => startingKeys(account.courses ?? []));
  const [touched, setTouched] = useState({ name: false, department: false, keys: false });
  const [failed, setFailed] = useState<{ stage: Failed; message: string } | null>(null);
  const busy = updateAccount.isPending || updateCourses.isPending;

  const errors = {
    name: name.trim() ? undefined : 'Escreva seu nome.',
    department: department.trim() ? undefined : 'Escreva seu departamento. Ex.: Centro de Informática.',
    keys: keys.length > 0 ? undefined : 'Escolha pelo menos uma cadeira.',
  };

  const send = async (event: FormEvent) => {
    event.preventDefault();
    setTouched({ name: true, department: true, keys: true });
    if (errors.name || errors.department || errors.keys) return;
    setFailed(null);
    try {
      await updateAccount.mutateAsync({ name: name.trim(), department: department.trim() });
    } catch (error) {
      setFailed({ stage: 'data', message: error instanceof Error ? error.message : 'Tente de novo em instantes.' });
      return;
    }
    try {
      await updateCourses.mutateAsync(keys);
    } catch (error) {
      setFailed({ stage: 'courses', message: error instanceof Error ? error.message : 'Tente de novo em instantes.' });
      return;
    }
    toast.show('Cadastro enviado de novo. Ele volta para a análise.');
    onDone();
  };

  return (
    <form onSubmit={send} noValidate aria-label="Corrigir cadastro" className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field label="Nome" htmlFor="revisao-nome" required error={touched.name ? errors.name : undefined}>
          <Input id="revisao-nome" value={name} autoComplete="name" onChange={(event) => setName(event.target.value)} />
        </Field>
        <Field label="Departamento" htmlFor="revisao-departamento" required error={touched.department ? errors.department : undefined}>
          <Input id="revisao-departamento" value={department} onChange={(event) => setDepartment(event.target.value)} />
        </Field>
      </div>

      <CourseChoice
        id="revisao-cadeiras"
        courses={courses}
        value={keys}
        onChange={(next) => {
          setTouched((current) => ({ ...current, keys: true }));
          setKeys(next);
        }}
        fixed={approvedKeys(account.courses ?? [])}
        known={account.courses}
        error={touched.keys ? errors.keys : undefined}
      />

      {failed && (
        <div role="alert" className="rounded-lg bg-critical-soft px-4 py-3 text-body text-critical">
          <p>{failed.stage === 'data' ? 'Não deu para salvar seus dados. Tente de novo. O que você escolheu continua aqui.' : 'Seus dados foram salvos, mas as cadeiras não. Tente de novo. O que você escolheu continua aqui.'}</p>
          <p className="mt-1 text-small">{failed.message}</p>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Button variant="primary" size="xl" type="submit" disabled={busy}>
          <SaveIcon size={20} />
          {busy ? 'Enviando' : 'Enviar de novo'}
        </Button>
        <Button variant="secondary" size="xl" onClick={onCancel} disabled={busy}>
          <CloseIcon size={20} />
          Cancelar
        </Button>
      </div>
    </form>
  );
};
