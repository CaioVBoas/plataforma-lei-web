/**
 * Cópia do que a pessoa digitou e ainda não foi para o servidor. Fica só nesta
 * aba e some quando ela sai da conta. Guarda de quem é, para outra conta na
 * mesma aba não receber o texto.
 */
const PREFIX = 'plei:typed:';

export const readCopy = <Value,>(key: string, owner: string): Value | undefined => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(PREFIX + key) ?? 'null') as { owner: string; value: Value } | null;
    return saved?.owner === owner ? saved.value : undefined;
  } catch {
    return undefined;
  }
};

export const writeCopy = (key: string, owner: string, value: unknown) => {
  try {
    sessionStorage.setItem(PREFIX + key, JSON.stringify({ owner, value }));
  } catch {
    // Sem armazenamento, a página segue funcionando; só não há o que recuperar.
  }
};

export const removeCopy = (key: string) => {
  try {
    sessionStorage.removeItem(PREFIX + key);
  } catch {
    // Idem.
  }
};

export const clearCopies = () => {
  try {
    Object.keys(sessionStorage)
      .filter((key) => key.startsWith(PREFIX))
      .forEach((key) => sessionStorage.removeItem(key));
  } catch {
    // Idem.
  }
};
