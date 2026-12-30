import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { Outlet } from 'react-router-dom';
import { z } from 'zod';
import { ErrorState, LoadingState } from '@/components/feedback/queryStates';
import { AccessibilityMenu } from '@/components/ui/accessibilityMenu';
import { BrandMark } from '@/components/ui/brandMark';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirmDialog';
import { ArrowRightIcon, CheckIcon, LogoutIcon } from '@/components/ui/icons';
import { classLimitProblem } from '@/domain/classLimit';
import { useLogout } from '@/features/auth/useAuth';
import { pluralize } from '@/utils/format';
import { visibleError } from '@/utils/formProblems';
import { ClassLimitField } from './components/classLimitField';
import { useDefineClassLimit, useOrgAccount } from './useOrgPortal';

const schema = z.object({
  classLimit: z.string().superRefine((value, context) => {
    const problem = classLimitProblem(value);
    if (problem) context.addIssue({ code: 'custom', message: problem });
  }),
});

type Values = z.infer<typeof schema>;

/** A moldura sem o menu do portal: só a marca, a acessibilidade e a saída. */
const GateShell = ({ children }: { children: ReactNode }) => {
  const logout = useLogout();
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface px-4 py-3">
        <BrandMark />
        <div className="ml-auto flex items-center gap-2">
          <AccessibilityMenu />
          <Button variant="secondary" onClick={logout}>
            <LogoutIcon size={20} />
            Sair
          </Button>
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-10">{children}</main>
    </div>
  );
};

const ClassLimitQuestion = () => {
  const define = useDefineClassLimit();
  const [confirming, setConfirming] = useState<number | null>(null);
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitted },
  } = useForm<Values>({ mode: 'onChange', resolver: zodResolver(schema), defaultValues: { classLimit: '' } });

  useEffect(() => {
    document.title = 'Uma pergunta antes de continuar · PLEI';
  }, []);

  const close = () => {
    define.reset();
    setConfirming(null);
  };

  return (
    <div className="w-full max-w-[480px] rounded-lg bg-surface px-6 py-8 shadow-sheet sm:px-10">
      <h1 className="text-h2 text-ink">Uma pergunta antes de continuar</h1>
      <p className="mt-2 mb-7 text-body text-ink-2">Vocês respondem uma vez e seguem para o portal.</p>
      <form onSubmit={handleSubmit(({ classLimit }) => setConfirming(Number(classLimit)))} noValidate className="flex flex-col gap-6">
        <ClassLimitField id="org-class-limit" error={visibleError(errors.classLimit?.message, watch('classLimit'), isSubmitted)} {...register('classLimit')} />
        <Button variant="primary" size="xl" type="submit" fullWidth>
          Continuar
          <ArrowRightIcon size={20} />
        </Button>
      </form>
      {confirming !== null && (
        <ConfirmDialog
          tone="action"
          icon={<CheckIcon size={24} />}
          title={`Confirmar ${pluralize(confirming, 'turma', 'turmas')} ao mesmo tempo?`}
          description="Depois de confirmar, esse número não pode ser mudado."
          cancelLabel="Não, corrigir"
          confirmLabel="Sim, confirmar"
          confirmIcon={<CheckIcon size={20} />}
          pending={define.isPending}
          pendingLabel="Salvando"
          error={define.error?.message}
          onConfirm={() => define.mutate(confirming)}
          onClose={close}
        />
      )}
    </div>
  );
};

/**
 * Antes do portal da organização: quem se cadastrou sem o limite de turmas
 * responde uma vez. Sem resposta não se passa daqui, mas dá para sair.
 */
export const ClassLimitGate = () => {
  const { data: account, isPending, error, refetch } = useOrgAccount();

  if (isPending) return <LoadingState />;
  // Só o "false" bloqueia: se a resposta vier sem o campo (API ainda sem o limite), ninguém fica preso.
  if (account && account.classLimitDefined !== false) return <Outlet />;

  return (
    <GateShell>
      {account ? <ClassLimitQuestion /> : <ErrorState error={error} onRetry={() => refetch()} />}
    </GateShell>
  );
};
