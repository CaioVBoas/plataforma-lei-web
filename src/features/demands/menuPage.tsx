import { CLASS_LABELS } from '@/content/glossary';
import { useMemo } from 'react';
import { PlusIcon, TrayIcon } from '@/components/ui/icons';
import { Link, useSearchParams } from 'react-router-dom';
import { PendingState } from '@/components/feedback/queryStates';
import { Button } from '@/components/ui/button';
import { buttonClassName } from '@/components/ui/buttonStyles';
import { EmptyState } from '@/components/ui/emptyState';
import { FilterBar } from '@/components/ui/filterBar';
import { FilterDropdown } from '@/components/ui/filterDropdown';
import { SearchInput } from '@/components/ui/formControls';
import { Page } from '@/components/ui/page';
import { closedWindowSince, formatShortDate } from '@/domain/calendar';
import { isListedFor, rankDisciplines } from '@/domain/matching';
import { useCalendar } from '@/features/calendar/useCalendar';
import { useCurrentDisciplines } from '@/features/disciplines/useDisciplines';
import { paths } from '@/routes/paths';
import { normalizeText } from '@/utils/format';
import { DemandCard } from './components/demandCard';
import { useMenu } from './useDemands';
import { WarningNote } from '@/components/ui/warningNote';

type Scope = 'turmas' | 'todas';

const TITLE = 'Cardápio';
const SUBTITLE = 'Problemas reais de organizações parceiras, prontos para virar o projeto de uma turma sua.';

export const MenuPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get('ver');
  const scope: Scope = requested === 'todas' ? requested : 'turmas';
  const search = searchParams.get('busca') ?? '';

  const demandsQuery = useMenu();
  const demands = demandsQuery.data;
  const disciplinesQuery = useCurrentDisciplines();
  const disciplines = disciplinesQuery.data;
  const calendarQuery = useCalendar();
  const calendar = calendarQuery.data;

  // Filtro e busca moram na URL para que voltar do detalhe devolva o mesmo cardápio.
  // Parte sempre da URL mais recente, para trocar de aba e digitar logo em seguida não perder nada.
  const updateParams = (next: { ver?: Scope; busca?: string }) =>
    setSearchParams(
      (current) => {
        const params = new URLSearchParams(current);
        if (next.ver !== undefined) params.set('ver', next.ver);
        if (next.busca !== undefined) params.set('busca', next.busca);
        if (params.get('ver') === 'turmas') params.delete('ver');
        if (!params.get('busca')) params.delete('busca');
        return params;
      },
      { replace: true },
    );

  // A ordem é a que a API manda: ela já vem pela sugestão automática.
  const ranked = useMemo(
    () => (demands ?? []).map((demand) => ({ demand, best: rankDisciplines(demand, disciplines ?? [])[0] })),
    [demands, disciplines],
  );

  if (!demands || !disciplines || !calendar) {
    return (
      <Page title={TITLE} subtitle={SUBTITLE}>
        <PendingState queries={[demandsQuery, disciplinesQuery, calendarQuery]} />
      </Page>
    );
  }

  const closedSince = closedWindowSince(disciplines, calendar.today);
  const byScope = {
    turmas: ranked.filter(({ best }) => best && isListedFor(best)),
    todas: ranked,
  };
  const term = normalizeText(search.trim());
  const visible = byScope[scope].filter(
    ({ demand }) => !term || normalizeText(`${demand.title} ${demand.problem} ${demand.organization.name} ${demand.skills.join(' ')}`).includes(term),
  );

  const renderEmpty = () => {
    if (term) return <EmptyState title="Nada encontrado" description={`Nenhuma demanda com "${search}".`} />;
    if (disciplines.length === 0) {
      return (
        <EmptyState
          title="Cadastre suas turmas primeiro"
          description="O cardápio mostra as demandas que combinam com o que suas turmas trabalham."
          action={
            <Link to={paths.newDiscipline} className={buttonClassName({ variant: 'primary' })}>
              <PlusIcon size={16} />
              {CLASS_LABELS.registerClass}
            </Link>
          }
        />
      );
    }
    return (
      <EmptyState
        title="Nenhuma demanda combina agora"
        description="Novas demandas chegam toda semana. Você também pode ver o cardápio inteiro e revisar as competências das suas turmas."
        action={
          <Button variant="secondary" onClick={() => updateParams({ ver: 'todas' })}>
            <TrayIcon size={16} />
            Ver o cardápio inteiro
          </Button>
        }
      />
    );
  };

  return (
    <Page title={TITLE} subtitle={SUBTITLE}>
      {closedSince && (
        <WarningNote title={`O prazo para propor demandas às suas turmas de ${calendar.id} terminou em ${formatShortDate(closedSince)}`} className="mb-6">
          Você ainda pode explorar as demandas e perguntar às organizações.
        </WarningNote>
      )}

      <FilterBar label="Filtrar o cardápio" onClear={search || scope !== 'turmas' ? () => setSearchParams({}, { replace: true }) : undefined}>
        <SearchInput
          aria-label="Buscar no cardápio"
          placeholder="Buscar no cardápio"
          value={search}
          onChange={(event) => updateParams({ busca: event.target.value })}
        />
        <FilterDropdown
          label="Mostrar"
          value={scope}
          onChange={(ver) => updateParams({ ver })}
          options={[
            { value: 'turmas', label: 'Para minhas turmas', count: byScope.turmas.length },
            { value: 'todas', label: 'Todas', count: byScope.todas.length },
          ]}
        />
      </FilterBar>
      {visible.length > 0 ? (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visible.map(({ demand, best }) => (
            <li key={demand.id}>
              <DemandCard demand={demand} best={best} today={calendar.today} />
            </li>
          ))}
        </ul>
      ) : (
        renderEmpty()
      )}
    </Page>
  );
};
