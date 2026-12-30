import { useEffect, useState } from 'react';
import { QueryView } from '@/components/feedback/queryStates';
import { Button } from '@/components/ui/button';
import { ContactEmail } from '@/components/ui/contactEmail';
import { InfoList } from '@/components/ui/infoList';
import { LogoutIcon, PencilIcon, TrashIcon } from '@/components/ui/icons';
import { DeleteAccountModal } from '@/features/account/components/accountAccess';
import { useAccount } from '@/features/account/useAccount';
import { CourseList } from '@/features/courses/components/courseLine';
import { LEI_CONTACT } from '@/lib/leiContact';
import { AuthShell } from './components/authShell';
import { ReviewCorrection } from './components/reviewCorrection';
import { useCurrentUser, useLogout } from './useAuth';

/**
 * Tela do docente cujo cadastro ainda não foi aprovado: o que foi enviado, a
 * situação de cada cadeira e o que acontece agora. "Atualizar" lê a situação de
 * novo, sem cache; com a primeira cadeira aprovada, o portal abre sozinho (ver
 * `TeacherSignupGate`). "Corrigir cadastro" vale em análise e recusado.
 */
export const SignupReviewPage = () => {
  const account = useAccount();
  const situation = useCurrentUser();
  const logout = useLogout();
  const [deleting, setDeleting] = useState(false);
  const [correcting, setCorrecting] = useState(false);
  const refreshing = situation.isFetching || account.isFetching;
  const refresh = () => {
    situation.refetch();
    account.refetch();
  };
  const rejected = situation.data?.signupStatus === 'REJECTED';

  useEffect(() => {
    document.title = rejected ? 'Cadastro não aprovado · PLEI' : 'Cadastro em análise · PLEI';
  }, [rejected]);

  return (
    <AuthShell>
      <h2 className="text-h2 text-ink">{rejected ? 'Cadastro não aprovado' : 'Cadastro em análise'}</h2>
      <p className="mt-3 text-body text-ink-2">Recebemos o que você enviou. Confira abaixo.</p>

      <QueryView query={account}>
        {(data) => (
          <>
            {correcting ? (
              <div className="mt-6">
                <h3 className="text-h4 text-ink">Corrigir cadastro</h3>
                <p className="mt-1.5 text-body text-ink-2">Ajuste o que precisar. Ao enviar de novo, o cadastro volta para a análise.</p>
                <div className="mt-6">
                  <ReviewCorrection account={data} onDone={() => setCorrecting(false)} onCancel={() => setCorrecting(false)} />
                </div>
              </div>
            ) : (
              <>
                <div className="mt-6 rounded-lg border border-line bg-surface p-5">
                  <InfoList
                    items={[
                      { label: 'Nome', value: data.name },
                      { label: 'E-mail', value: data.email },
                      { label: 'Departamento', value: data.department },
                      { label: 'Cadeiras', value: data.courses && data.courses.length > 0 ? <CourseList courses={data.courses} /> : undefined, wide: true },
                    ]}
                  />
                </div>

                <div className="mt-6 rounded-lg bg-accent-soft px-4 py-3.5 text-body text-ink">
                  {rejected ? (
                    <p>
                      Seu cadastro não foi aprovado. Você pode corrigir os dados e as cadeiras e enviar de novo. Se precisar de ajuda, fale com o L.E.I. pelo e-mail <ContactEmail email={LEI_CONTACT.email} name={LEI_CONTACT.name} />.
                    </p>
                  ) : (
                    <p>
                      Cada cadeira é conferida por quem cuida do curso dela. Com a primeira cadeira aprovada, o portal abre para você, e as outras entram conforme forem aprovadas. Toque em Atualizar para ver a situação.
                    </p>
                  )}
                </div>

                {(situation.isError || account.isError) && (
                  <p role="alert" className="mt-4 text-small font-medium text-critical">
                    Não deu para atualizar agora. Tente de novo.
                  </p>
                )}

                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                  <Button variant="primary" size="xl" onClick={refresh} disabled={refreshing}>
                    {refreshing ? 'Atualizando' : 'Atualizar'}
                  </Button>
                  <Button variant="secondary" size="xl" onClick={() => setCorrecting(true)} disabled={refreshing}>
                    <PencilIcon size={20} />
                    Corrigir cadastro
                  </Button>
                  <Button variant="secondary" size="xl" onClick={logout}>
                    <LogoutIcon size={20} />
                    Sair
                  </Button>
                  <Button variant="destructive" size="xl" onClick={() => setDeleting(true)}>
                    <TrashIcon size={20} />
                    Excluir a conta
                  </Button>
                </div>
              </>
            )}

            {deleting && (
              <DeleteAccountModal
                role="docente"
                email={data.email}
                consequence="Seu nome, e-mail, departamento e as cadeiras escolhidas são apagados, e você sai na hora."
                onClose={() => setDeleting(false)}
              />
            )}
          </>
        )}
      </QueryView>
    </AuthShell>
  );
};
