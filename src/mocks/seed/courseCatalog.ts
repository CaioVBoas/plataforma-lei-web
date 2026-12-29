import type { CourseOption } from '@/domain/courses';

/** Catálogo de exemplo da demonstração: nomes repetidos entre cursos e cadeiras sem código, como no catálogo real. */
export const COURSE_CATALOG: CourseOption[] = [
  { key: 'algoritmos', code: 'IF680', name: 'Algoritmos e Estruturas de Dados', programs: ['CC', 'EC', 'IA'] },
  { key: 'aprendizado-maquina', code: 'IF1132', name: 'Aprendizado de Máquina', programs: ['IA'] },
  { key: 'arquitetura-software', code: 'IF1050', name: 'Arquitetura de Software', programs: ['EC', 'SI'] },
  { key: 'banco-dados', code: 'IF1011', name: 'Banco de Dados', programs: ['CC', 'EC', 'SI'] },
  { key: 'compiladores', code: 'IF1061', name: 'Compiladores', programs: ['CC', 'EC'] },
  { key: 'estatistica', code: 'IF1091', name: 'Estatística Aplicada', programs: ['CC', 'IA'] },
  { key: 'etica-sociedade', code: null, name: 'Ética e Sociedade', programs: ['CC', 'EC', 'IA', 'SI'] },
  { key: 'engenharia-requisitos-cc', code: 'IF702', name: 'Engenharia de Requisitos', programs: ['CC'] },
  { key: 'engenharia-requisitos-si', code: null, name: 'Engenharia de Requisitos', programs: ['SI'] },
  { key: 'gestao-projetos-software', code: null, name: 'Gestão de Projetos de Software', programs: ['EC', 'SI'] },
  { key: 'interacao-humano-computador', code: null, name: 'Interação Humano-Computador', programs: ['CC', 'SI'] },
  { key: 'introducao-ia', code: 'IF1017', name: 'Introdução à Inteligência Artificial', programs: ['CC', 'IA'] },
  { key: 'programacao-web', code: null, name: 'Programação para Web', programs: ['SI'] },
  { key: 'redes-computadores', code: 'IF1043', name: 'Redes de Computadores', programs: ['CC', 'EC'] },
  { key: 'sistemas-operacionais', code: 'IF1045', name: 'Sistemas Operacionais', programs: ['CC', 'EC'] },
  { key: 'sistemas-distribuidos', code: 'IF1059', name: 'Sistemas Distribuídos', programs: ['EC', 'SI'] },
];
