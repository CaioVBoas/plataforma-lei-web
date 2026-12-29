import { RuleError } from '../db';

/** Na API esta é a constante única da versão vigente; aqui ela só é imitada. */
const TERMS_VERSION = '2026-12-provisorio';

export const getTerms = () => ({ version: TERMS_VERSION });

/** Conta nova só com o aceite da versão vigente. Vale para o pedido de código e para a criação. */
export const checkTermsAcceptance = (version: string) => {
  if (!version) throw new RuleError('Aceite os termos de uso e a política de privacidade para criar a conta.', 'TERMS_NOT_ACCEPTED');
  if (version !== TERMS_VERSION) throw new RuleError('Os termos mudaram. Leia a versão nova e aceite de novo.', 'TERMS_OUTDATED');
};
