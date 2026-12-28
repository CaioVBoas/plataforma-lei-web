/** Com quantas turmas a organização trabalha ao mesmo tempo. Ela responde uma vez só. */
export const CLASS_LIMIT = { min: 1, max: 50 } as const;

export const CLASS_LIMIT_MISSING = 'Informe com quantas turmas a organização quer trabalhar ao mesmo tempo.';

/** O que corrigir no limite digitado; sem retorno quando ele serve. */
export const classLimitProblem = (value: string | number) => {
  const text = String(value).trim();
  if (!text) return CLASS_LIMIT_MISSING;
  const limit = Number(text);
  if (/^\d+$/.test(text) && limit >= CLASS_LIMIT.min && limit <= CLASS_LIMIT.max) return undefined;
  return `Escreva um número inteiro de ${CLASS_LIMIT.min} a ${CLASS_LIMIT.max}. Ex.: 2.`;
};
