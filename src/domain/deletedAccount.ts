/** Nomes que a API manda no lugar de quem excluiu a conta. */
export const DELETED_PROFESSOR_NAME = 'Docente que saiu da plataforma';
export const DELETED_FOCAL_NAME = 'Representante que saiu da plataforma';

export const ORGANIZATION_LEFT = 'A organização saiu da plataforma';

export const hasLeft = (name: string) => name === DELETED_PROFESSOR_NAME || name === DELETED_FOCAL_NAME;
