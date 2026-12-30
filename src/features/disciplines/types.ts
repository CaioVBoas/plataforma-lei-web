import type { ClassDates, Discipline } from '@/domain/types';

export interface DisciplineWithUsage extends Discipline {
  /** Projetos ainda não encerrados, calculados a partir dos projetos. */
  activeProjects: number;
  /** Só disciplinas do semestre atual recebem demandas (regra 4). */
  isCurrent: boolean;
}

/** Nome, código, altura e tamanho de equipe saem da cadeira escolhida e do tamanho da turma. */
export interface NewClassInput {
  courseKey: string;
  students: number;
  dates: ClassDates;
}

/** Os docentes da disciplina têm ações próprias. Nome e código só vão em turma sem cadeira do catálogo. */
export type DisciplineInput = Pick<Discipline, 'students' | 'teamSize' | 'level' | 'skills'> &
  Partial<Pick<Discipline, 'name' | 'code'>> & { dates?: ClassDates };
