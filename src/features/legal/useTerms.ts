import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { getTerms } from './termsApi';

export const useTerms = () => useQuery({ queryKey: queryKeys.terms, queryFn: getTerms });

const TERMS_ERROR_CODES = ['TERMS_NOT_ACCEPTED', 'TERMS_OUTDATED'];

/** A recusa do servidor por causa do aceite: falta aceitar ou a versão mudou. */
export const isTermsError = (error: (Error & { code?: string }) | null) => TERMS_ERROR_CODES.includes(error?.code ?? '');
