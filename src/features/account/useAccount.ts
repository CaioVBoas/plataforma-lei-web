import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Account } from '@/domain/types';
import { queryKeys } from '@/lib/queryKeys';
import type { ApiUserResponse } from '@/features/auth/types';
import * as accountApi from './accountApi';

export const useAccount = () => useQuery({ queryKey: queryKeys.account, queryFn: accountApi.getAccount });

const approvedCourses = (account: Account) => (account.courses ?? []).filter((course) => course.status === 'APPROVED');

/** As cadeiras de onde sai uma turma. */
export const useApprovedCourses = () => useQuery({ queryKey: queryKeys.account, queryFn: accountApi.getAccount, select: approvedCourses });

export const useUpdateAccount = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: accountApi.updateAccount,
    onSuccess: (account) => queryClient.setQueryData(queryKeys.account, account),
  });
};

/** Trocar as cadeiras pode devolver o cadastro para a análise: a situação de /auth/me acompanha a conta. */
export const useUpdateCourses = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: accountApi.updateCourses,
    onSuccess: (account) => {
      queryClient.setQueryData(queryKeys.account, account);
      queryClient.setQueryData<ApiUserResponse>(queryKeys.authMe, (current) => current && { ...current, signupStatus: account.signupStatus });
    },
  });
};
