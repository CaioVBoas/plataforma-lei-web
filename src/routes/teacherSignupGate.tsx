import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ErrorState, LoadingState } from '@/components/feedback/queryStates';
import { useCurrentUser } from '@/features/auth/useAuth';
import { paths } from './paths';

/**
 * O portal do docente só abre com o cadastro aprovado. Quem está em análise ou
 * foi recusado cai na tela de análise; quem já foi aprovado e a abre vai ao
 * Início. Se a situação não puder ser lida, o erro tem "Tentar de novo": o
 * portal não se libera e a sessão não se desfaz.
 */
export const TeacherSignupGate = () => {
  const { pathname } = useLocation();
  const situation = useCurrentUser();

  if (situation.isPending) return <LoadingState />;
  if (situation.data === undefined) return <ErrorState error={situation.error} onRetry={() => situation.refetch()} />;

  const approved = situation.data.signupStatus === 'APPROVED';
  const onReview = pathname === paths.signupReview;
  if (approved && onReview) return <Navigate to={paths.home} replace />;
  if (!approved && !onReview) return <Navigate to={paths.signupReview} replace />;
  return <Outlet />;
};
