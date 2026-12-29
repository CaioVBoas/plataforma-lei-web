import { useId, useRef, useState } from 'react';
import type { Project } from '@/domain/types';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/emptyState';
import { FilterBar } from '@/components/ui/filterBar';
import { FilterDropdown } from '@/components/ui/filterDropdown';
import { SearchInput } from '@/components/ui/formControls';
import { LayersIcon } from '@/components/ui/icons';
import { FactGrid } from '@/components/ui/page';
import { rankDemandsFor } from '@/domain/matching';
import type { Demand, SemesterCalendar } from '@/domain/types';
import { ProposeDemandModal } from '@/features/demands/components/proposeDemandModal';
import type { DisciplineWithUsage } from '@/features/disciplines/types';
import { LEVEL_COPY, projectsLabel } from '@/features/disciplines/utils/disciplinePresentation';
import { useTabParam } from '@/hooks/useTabParam';
import type { MatchMakerView } from '@/routes/paths';
import { cardGridClassName } from '@/components/ui/card';
import { pluralize } from '@/utils/format';
import { useStage } from '../hooks';
import { resultsStage } from '../utils/stageCopy';
import { ALL_SKILLS, filterableSkills, filterBySearch, filterBySkill, itemsForView, MATCH_MAKER_VIEWS, viewHelp } from '../utils/matchMakerPresentation';
import type { StageState } from './mascotStage';
import { MatchPanel } from './matchPanel';
import { SuggestionCard } from './suggestionCard';

interface SuggestionsStepProps {
  discipline: DisciplineWithUsage;
  disciplines: DisciplineWithUsage[];
  menu: Demand[];
  calendar: SemesterCalendar;
  onStage: (stage: StageState) => void;
  /** A proposta foi enviada: a página conduz a transição até ela. */
  onProposed: (project: Project, demandTitle: string) => void;
}

const EMPTY_COPY: Record<MatchMakerView, { title: string; description: string }> = {
  combinam: { title: 'Nenhuma demanda combina agora', description: 'Revise as competências da turma na página da disciplina, se ela trabalha mais coisas, ou veja as que combinam em parte.' },
  parte: { title: 'Nada combina em parte', description: 'Todas as demandas que têm algo em comum com a turma já estão em "Combinam".' },
};

/** Segunda pergunta: qual destas demandas é a da turma. Lista à esquerda, o porquê e a ação à direita. */
export const SuggestionsStep = ({ discipline, disciplines, menu, calendar, onStage, onProposed }: SuggestionsStepProps) => {
  const groupName = useId();
  const panelRef = useRef<HTMLElement>(null);
  const [view, setViewParam] = useTabParam(MATCH_MAKER_VIEWS);
  const [skill, setSkill] = useState(ALL_SKILLS);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>();
  // A demanda da janela é a do clique: o cardápio pode ser relido com ela aberta, e a sugestão escolhida mudar.
  const [proposing, setProposing] = useState<Demand>();

  const suggestions = rankDemandsFor(menu, discipline);
  const counts: Record<MatchMakerView, number> = {
    combinam: itemsForView('combinam', suggestions).length,
    parte: itemsForView('parte', suggestions).length,
  };

  const viewItems = itemsForView(view, suggestions);
  const skillOptions = filterableSkills(viewItems);
  const items = filterBySearch(filterBySkill(viewItems, skill), search);
  const narrowing = skill !== ALL_SKILLS || search.trim() !== '';
  // Sem escolha (ou com a escolhida fora da lista), vale a primeira: o painel nunca fica vazio com sugestões na tela.
  const selected = items.find(({ demand }) => demand.id === selectedId) ?? items[0];

  useStage(onStage, resultsStage(selected, view, discipline));

  // Trocar de recorte zera a competência: a escolhida antes poderia não existir no novo recorte.
  const setView = (next: MatchMakerView) => {
    setSkill(ALL_SKILLS);
    setSelectedId(undefined);
    setViewParam(next);
  };

  const select = (id: string) => {
    setSelectedId(id);
    // Em tela estreita o painel fica abaixo da lista: leva o olhar até ele.
    if (window.matchMedia('(max-width: 1023px)').matches) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      panelRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
  };

  return (
    <>
      <div className="mt-8 mb-8">
        <FactGrid
          columns={2}
          items={[
            { label: 'Projetos da turma', value: projectsLabel(discipline) },
            { label: 'Altura do curso', value: `${LEVEL_COPY[discipline.level].label}, ${LEVEL_COPY[discipline.level].periods}` },
          ]}
        />
      </div>

      <FilterBar
        label="Filtrar sugestões"
        className="mb-3"
        onClear={narrowing || view !== 'combinam' ? () => {
          setSearch('');
          setView('combinam');
        } : undefined}
      >
        <SearchInput aria-label="Buscar sugestão" placeholder="Buscar pelo nome da demanda ou da organização" value={search} onChange={(event) => setSearch(event.target.value)} />
        <FilterDropdown
          label="Mostrar"
          value={view}
          onChange={setView}
          options={[
            { value: 'combinam', label: 'Combinam', count: counts.combinam },
            { value: 'parte', label: 'Combinam em parte', count: counts.parte },
          ]}
        />
        {skillOptions.length > 1 && (
          <FilterDropdown
            label="Competência"
            value={skill}
            onChange={setSkill}
            options={[{ value: ALL_SKILLS, label: 'Todas' }, ...skillOptions.map((name) => ({ value: name, label: name }))]}
          />
        )}
      </FilterBar>
      <p className="text-small text-ink-2">{viewHelp(view, suggestions)}</p>

      <p role="status" className="sr-only">
        {pluralize(items.length, 'sugestão', 'sugestões')}
      </p>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
        <div className="min-w-0">
          {items.length === 0 ? (
            <EmptyState
              icon={<LayersIcon size={48} variant="duotone" />}
              title={narrowing ? 'Nada com esses filtros' : EMPTY_COPY[view].title}
              description={narrowing ? 'Mude a busca ou a competência para ver mais sugestões.' : EMPTY_COPY[view].description}
              action={
                narrowing ? (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setSearch('');
                      setSkill(ALL_SKILLS);
                    }}
                  >
                    Limpar filtros
                  </Button>
                ) : view === 'combinam' && counts.parte > 0 ? (
                  <Button variant="secondary" onClick={() => setView('parte')}>
                    Ver as que combinam em parte
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div role="radiogroup" aria-label="Sugestões para a turma">
              <ul className={cardGridClassName}>
                {items.map((item, index) => (
                  <li key={item.demand.id} className="animate-rise-in [animation-fill-mode:backwards]" style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}>
                    <SuggestionCard item={item} today={calendar.today} name={groupName} selected={item.demand.id === selected?.demand.id} onSelect={() => select(item.demand.id)} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <aside ref={panelRef} aria-label="Detalhe da sugestão" className="scroll-mt-20 lg:sticky lg:top-20 lg:self-start">
          {selected && (
            <MatchPanel
              item={selected}
              discipline={discipline}
              calendar={calendar}
              onPropose={() => setProposing(selected.demand)}
            />
          )}
        </aside>
      </div>

      {proposing && (
        <ProposeDemandModal
          demand={proposing}
          disciplines={disciplines}
          calendar={calendar}
          initialDisciplineId={discipline.id}
          onProposed={(project) => {
            setProposing(undefined);
            onProposed(project, proposing.title);
          }}
          onClose={() => setProposing(undefined)}
        />
      )}
    </>
  );
};
