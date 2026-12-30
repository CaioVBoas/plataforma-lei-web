import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PendingState } from '@/components/feedback/queryStates';
import { cardGridClassName } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/emptyState';
import { FilterBar } from '@/components/ui/filterBar';
import { FilterDropdown } from '@/components/ui/filterDropdown';
import { SearchInput } from '@/components/ui/formControls';
import { InfoBanner } from '@/components/ui/infoBanner';
import { MonthPicker } from '@/components/ui/monthPicker';
import { Page } from '@/components/ui/page';
import { useCalendar } from '@/features/calendar/useCalendar';
import type { OrgDemandsTab, OrgDemandsView } from '@/routes/paths';
import { normalizeText } from '@/utils/format';
import { OrgDemandCard } from './components/orgDemandCard';
import { SubmitDemandLink } from './components/submitDemandLink';
import type { OrgDemandSummary } from './types';
import { useOrgDemands } from './useOrgPortal';
import { demandGuidance } from './utils/demandGuidance';
import { VIEW_LABELS, VIEW_STAGES } from './utils/orgPresentation';

const VIEWS = Object.keys(VIEW_STAGES) as OrgDemandsView[];
const TABS: OrgDemandsTab[] = ['vez', 'todas', ...VIEWS];

const TAB_LABELS: Record<OrgDemandsTab, string> = { vez: 'Sua vez', todas: 'Todas', ...VIEW_LABELS };

/** Uma frase por aba, logo abaixo dela: o que aparece aqui e por quê. */
const TAB_HELP: Record<OrgDemandsTab, string> = {
  vez: 'O que espera por vocês: turma, rascunho, demanda devolvida ou pergunta.',
  todas: 'Todas, da mais nova para a mais antiga.',
  preparo: 'Rascunhos, em análise e esperando vocês.',
  cardapio: 'Aprovadas, ainda sem turma aceita. No limite de turmas, ficam fora do cardápio até um lugar voltar.',
  projeto: 'Vocês aceitaram uma turma para elas.',
  concluidas: 'Já terminaram. Veja o que ficou com vocês.',
};

const EMPTY: Record<OrgDemandsTab, string> = {
  vez: 'Tudo em dia. Quando algo precisar de vocês, aparece aqui.',
  todas: 'Nenhuma demanda ainda.',
  preparo: 'Nenhum rascunho nem demanda em análise.',
  cardapio: 'Quando uma demanda é aprovada, ela entra no cardápio e aparece aqui.',
  projeto: 'Quando vocês aceitam a turma de um docente, a demanda aparece aqui.',
  concluidas: 'Demandas antigas que saíram da plataforma ficam aqui. Os projetos encerrados estão em Projetos.',
};

const inTab = (demand: OrgDemandSummary, tab: OrgDemandsTab) =>
  tab === 'todas' || (tab === 'vez' ? demandGuidance(demand).yourTurn : VIEW_STAGES[tab].includes(demand.stage));

const TITLE = 'Demandas';
const SUBTITLE = 'Os problemas que vocês pediram para uma turma do CIn resolver, e em que pé está cada um.';

export const OrgDemandsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const demandsQuery = useOrgDemands();
  const demands = demandsQuery.data;
  const { data: calendar } = useCalendar();
  const [search, setSearch] = useState('');

  if (!demands) {
    return (
      <Page title={TITLE} subtitle={SUBTITLE}>
        <PendingState queries={[demandsQuery]} />
      </Page>
    );
  }

  if (demands.length === 0) {
    return (
      <Page title={TITLE} subtitle={SUBTITLE}>
        <EmptyState
          title="Nenhuma demanda ainda"
          description="Contem um problema e uma turma do CIn ajuda a resolver."
          action={<SubmitDemandLink />}
        />
      </Page>
    );
  }

  const count = (tab: OrgDemandsTab) => demands.filter((demand) => inTab(demand, tab)).length;
  const requested = searchParams.get('ver') as OrgDemandsTab | null;
  // Sem escolha, abre no que espera por vocês; se nada espera, em todas.
  const tab: OrgDemandsTab = requested && TABS.includes(requested) ? requested : count('vez') > 0 ? 'vez' : 'todas';
  const month = searchParams.get('mes') ?? '';
  const months = [...new Set(demands.map((demand) => demand.date.slice(0, 7)))].sort();
  const term = normalizeText(search.trim());
  const inMonth = (demand: OrgDemandSummary) => !month || demand.date.startsWith(month);
  // Quem busca pelo nome quer achar a demanda onde ela estiver: a busca procura em todas as situações.
  const visible = term
    ? demands.filter((demand) => inMonth(demand) && normalizeText(`${demand.title} ${demand.problem}`).includes(term))
    : demands.filter((demand) => inMonth(demand) && inTab(demand, tab));
  const filtering = Boolean(requested) || Boolean(month) || Boolean(term);
  const setParam = (key: string, value: string) =>
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );

  return (
    <Page title={TITLE} subtitle={SUBTITLE} actions={<SubmitDemandLink />}>
      <FilterBar label="Filtrar demandas" onClear={filtering ? () => {
          setSearch('');
          setSearchParams({}, { replace: true });
        } : undefined}>
        <SearchInput
          aria-label="Buscar demandas"
          placeholder="Buscar demanda"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <FilterDropdown
          label="Mostrar"
          value={tab}
          onChange={(next) => setParam('ver', next)}
          options={TABS.map((key) => ({ value: key, label: TAB_LABELS[key], count: count(key) }))}
        />
        <MonthPicker label="Mês" value={month} onChange={(value) => setParam('mes', value)} available={months} current={calendar?.today.slice(0, 7) ?? ''} />
      </FilterBar>
      <InfoBanner className="mb-8">{term ? `Buscando "${search.trim()}" em todas as demandas.` : TAB_HELP[tab]}</InfoBanner>

      {visible.length > 0 ? (
        <ul className={cardGridClassName}>
          {visible.map((demand) => (
            <li key={demand.id}>
              <OrgDemandCard demand={demand} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title={term ? 'Nada encontrado' : month ? 'Nada neste mês' : `Nada em "${TAB_LABELS[tab]}"`}
          description={term ? `Nenhuma demanda com "${search.trim()}".` : month ? 'Escolha outro mês ou limpe os filtros.' : EMPTY[tab]}
        />
      )}
    </Page>
  );
};
