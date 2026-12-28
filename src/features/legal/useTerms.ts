import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { getTerms } from './termsApi';

export const useTerms = () => useQuery({ queryKey: queryKeys.terms, queryFn: getTerms });

/** A recusa do servidor por causa do aceite: falta aceitar ou a versão mudou. */
export const isTermsError = (message: string | undefined) => /\btermos\b/i.test(message ?? '');
