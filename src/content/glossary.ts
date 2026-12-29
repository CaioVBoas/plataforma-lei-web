/** Nomes do glossário da PLEI. Use estes textos em vez de escrever o termo à mão. */
export const termos = {
  demanda: 'demanda',
  triagem: 'triagem',
  cardapio: 'cardápio',
  indicacao: 'indicação',
  turma: 'turma',
  proposta: 'proposta',
  projeto: 'projeto',
  painel: 'painel',
  limiteDeTurmas: 'limite de turmas',
} as const;

/** Rótulos que aparecem em mais de uma tela: menu, títulos, botões e estados. */
export const rotulos = {
  turmas: 'Turmas',
  turma: 'Turma',
  novaTurma: 'Nova turma',
  cadastrarTurma: 'Cadastrar turma',
  semTurmaNoSemestre: 'Nenhuma turma neste semestre',
  turmaNaoEncontrada: 'Turma não encontrada.',
  turmaAtiva: (total: number) => (total === 1 ? 'turma ativa' : 'turmas ativas'),
} as const;
