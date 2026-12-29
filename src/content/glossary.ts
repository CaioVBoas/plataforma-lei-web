/** Rótulos do glossário que aparecem em mais de uma tela. O código chama a turma de `discipline`, como a API. */
export const CLASS_LABELS = {
  classes: 'Turmas',
  class: 'Turma',
  newClass: 'Nova turma',
  registerClass: 'Cadastrar turma',
  noClassThisSemester: 'Nenhuma turma neste semestre',
  classNotFound: 'Turma não encontrada.',
  activeClasses: (total: number) => (total === 1 ? 'turma ativa' : 'turmas ativas'),
} as const;
