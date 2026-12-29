import { useEffect, useState } from 'react';
import { QueryView } from '@/components/feedback/queryStates';
import { Button } from '@/components/ui/button';
import { ContactEmail } from '@/components/ui/contactEmail';
import { InfoList } from '@/components/ui/infoList';
import { LogoutIcon, TrashIcon } from '@/components/ui/icons';
import { DeleteAccountModal } from '@/features/account/components/accountAccess';
import { useAccount } from '@/features/account/useAccount';
import { CourseList } from '@/features/courses/components/courseLine';
import { LEI_CONTACT } from '@/lib/leiContact';
import { AuthShell } from './components/authShell';
import { useCurrentUser, useLogout } from './useAuth';

/**
 * Tela do docente cujo cadastro ainda não foi aprovado: o que foi enviado e o
 * que acontece agora. "Atualizar" lê a situação de novo, sem cache; quando
 * aprovarem, o portal abre sozinho (ver `TeacherSignupGate`).
 */
export const SignupReviewPage = () => {
  const account = useAccount();
  const situation = useCurrentUser();
  const logout = useLogout();
  const [deleting, setDeleting] = useState(false);
  const rejected = situation.data?.signupStatus === 'REJECTED';

  useEffect(() => {
    document.title = 'Cadastro em análise · PLEI';
  }, []);

  return (
    <AuthShell>
      <h2 className="text-h2 text-ink">{rejected ? 'Cadastro não aprovado' : 'Cadastro em análise'}</h2>
      <p className="mt-3 text-body text-ink-2">Recebemos o que você enviou. Confira abaixo.</p>

      <QueryView query={account}>
        {(data) => (
          <>
            <div className="mt-6 rounded-lg border border-line bg-surface p-5">
              <InfoList
                items={[
                  { label: 'Nome', value: data.name },
                  { label: 'E-mail', value: data.email },
                  { label: 'Cadeiras', value: data.courses && data.courses.length > 0 ? <CourseList courses={data.courses} /> : undefined, wide: true },
                ]}
              />
            </div>

            <div className="mt-6 rounded-lg bg-accent-soft px-4 py-3.5 text-body text-ink">
              {rejected ? (
                <p>
                  Seu cadastro não foi aprovado. Fale com o L.E.I. pelo e-mail <ContactEmail email={LEI_CONTACT.email} name={LEI_CONTACT.name} />.
                </p>
              ) : (
                <p>Quem cuida das cadeiras do seu curso confere o seu cadastro. Quando aprovar, o portal abre para você. Toque em Atualizar para ver se já aprovaram.</p>
              )}
            </div>

            {situation.isError && (
              <p role="alert" className="mt-4 text-small font-medium text-critical">
                Não deu para atualizar agora. Tente de novo.
              </p>
            )}

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Button variant="primary" size="xl" onClick={() => situation.refetch()} disabled={situation.isFetching}>
                {situation.isFetching ? 'Atualizando' : 'Atualizar'}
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

            {deleting && (
              <DeleteAccountModal
                role="docente"
                email={data.email}
                consequence="Seu nome, e-mail, departamento e as cadeiras escolhidas são apagados, e você sai na hora. O cadastro não chega a ser conferido."
                onClose={() => setDeleting(false)}
              />
            )}
          </>
        )}
      </QueryView>
    </AuthShell>
  );
};
