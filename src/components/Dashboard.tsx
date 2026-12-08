import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  ListFilter,
  MapPin,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  categories,
  defaultFilters,
  protocol,
  shortDate,
  type Filters,
  type Report,
  type ReportStatus,
} from '../lib/types';
import { CategoryIcon, ErrorNotice, Spinner, Status } from './UI';

export function Hero({ onCreate }: { onCreate: () => void }) {
  return (
    <section className="city-hero" aria-labelledby="hero-title">
      <img
        className="hero-art"
        src="/images/urban-city.jpg"
        alt="Maquete de uma cidade com prédios, árvores e um marcador de localização violeta"
        fetchPriority="high"
      />
      <div className="hero-content">
        <div className="hero-eyebrow">
          <span />
          PAINEL DO CIDADÃO
        </div>
        <h1 id="hero-title">
          Sua cidade, <span>seu olhar.</span>
        </h1>
        <p>
          Registre problemas urbanos e acompanhe suas
          <br className="desktop-break" /> ocorrências em um só lugar.
        </p>
        <button className="hero-cta" onClick={onCreate}>
          <Plus size={19} strokeWidth={2.1} />
          Nova ocorrência
        </button>
      </div>
    </section>
  );
}

export function ReportCard({
  report,
  index,
  onClick,
}: {
  report: Report;
  index: number;
  onClick: () => void;
}) {
  return (
    <button
      className="report-card"
      style={{ '--i': Math.min(index, 5) } as CSSProperties}
      onClick={onClick}
      aria-label={`Ver ocorrência: ${report.title}`}
    >
      <div className="card-picture">
        <img src={report.photo_url} alt={report.title} loading={index < 3 ? 'eager' : 'lazy'} />
        <span className="category-tag">
          <CategoryIcon category={report.category} size={14} />
          {report.category}
        </span>
      </div>
      <div className="card-body">
        <div className="card-meta">
          <span className="protocol">{protocol(report)}</span>
          <Status value={report.status} />
        </div>
        <h3>{report.title}</h3>
        <p className="card-address">
          <MapPin size={15} />
          {report.address}
        </p>
        <div className="card-bottom">
          <span>
            <CalendarDays size={14} />
            {shortDate(report.created_at)}
          </span>
          <span className="card-open" aria-hidden="true">
            <ArrowUpRight size={17} />
          </span>
        </div>
      </div>
    </button>
  );
}

function FilterMenu({ value, onChange }: { value: Filters; onChange: (f: Filters) => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const ref = useRef<HTMLDivElement>(null);
  const active = [value.search, value.category, value.order === 'old'].filter(Boolean).length;
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', key);
    };
  }, [open]);
  return (
    <div className="filter-anchor" ref={ref}>
      <button
        className={`filter-toggle ${active || open ? 'filter-active' : ''}`}
        aria-expanded={open}
        onClick={() => {
          setDraft(value);
          setOpen(!open);
        }}
      >
        <SlidersHorizontal size={16} />
        Filtros{active > 0 ? <span className="count">{active}</span> : <ChevronDown size={13} />}
      </button>
      {open && (
        <form
          className="popover filter-popover"
          onSubmit={(e) => {
            e.preventDefault();
            onChange(draft);
            setOpen(false);
          }}
        >
          <div className="popover-heading">
            <h3>Filtrar ocorrências</h3>
            <button
              type="button"
              className="icon-button small"
              aria-label="Fechar filtros"
              onClick={() => setOpen(false)}
            >
              <X size={16} />
            </button>
          </div>
          <label className="field-label">
            Buscar
            <div className="input-icon">
              <Search size={16} />
              <input
                autoFocus
                value={draft.search}
                onChange={(e) => setDraft({ ...draft, search: e.target.value })}
                placeholder="Título, endereço ou protocolo"
              />
            </div>
          </label>
          <label className="field-label">
            Categoria
            <select
              aria-label="Categoria"
              value={draft.category}
              onChange={(e) => setDraft({ ...draft, category: e.target.value })}
            >
              <option value="">Todas as categorias</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="field-label">
            Ordenar por
            <select
              aria-label="Ordenar por"
              value={draft.order}
              onChange={(e) => setDraft({ ...draft, order: e.target.value as Filters['order'] })}
            >
              <option value="new">Mais recentes primeiro</option>
              <option value="old">Mais antigas primeiro</option>
            </select>
          </label>
          <div className="filter-actions">
            <button
              type="button"
              className="text-button"
              onClick={() => {
                onChange(defaultFilters);
                setOpen(false);
              }}
            >
              Limpar
            </button>
            <button className="primary-button compact" type="submit">
              <Check size={15} />
              Aplicar filtros
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

interface CollectionProps {
  reports: Report[];
  all: boolean;
  loading: boolean;
  error: string;
  onRetry: () => void;
  onCreate: () => void;
  onViewAll: () => void;
  onSelect: (r: Report) => void;
}
export function ReportCollection({
  reports,
  all,
  loading,
  error,
  onRetry,
  onCreate,
  onViewAll,
  onSelect,
}: CollectionProps) {
  const [status, setStatus] = useState<ReportStatus | 'all'>('all');
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const search = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  const matching = reports.filter(
    (r) =>
      (!filters.category || r.category === filters.category) &&
      search(`${r.title} ${r.address} ${protocol(r)}`).includes(search(filters.search.trim())),
  );
  const sorted = matching
    .filter((r) => status === 'all' || status === r.status)
    .sort((a, b) =>
      filters.order === 'new'
        ? b.created_at.localeCompare(a.created_at)
        : a.created_at.localeCompare(b.created_at),
    );
  const visible = all ? sorted : sorted.slice(0, 3);
  const tabs = [
    { id: 'all', label: 'Todas' },
    { id: 'open', label: 'Abertas' },
    { id: 'review', label: 'Em análise' },
    { id: 'resolved', label: 'Resolvidas' },
  ] as const;
  return (
    <section
      className={`report-collection ${all ? 'collection-all' : ''}`}
      aria-label="Lista de ocorrências"
    >
      <div className="section-heading">
        <div>
          {all && <p className="eyebrow purple">PAINEL DO CIDADÃO</p>}
          {all ? <h1>Minhas ocorrências</h1> : <h2>Ocorrências recentes</h2>}
          <p>
            {all
              ? 'Consulte e gerencie todos os seus registros urbanos.'
              : 'Acompanhe o andamento dos seus registros na cidade.'}
          </p>
        </div>
        {all ? (
          <button className="primary-button" onClick={onCreate}>
            <Plus size={17} />
            Nova ocorrência
          </button>
        ) : (
          <button className="view-all" onClick={onViewAll}>
            Ver todas
            <ArrowRight size={16} />
          </button>
        )}
      </div>
      <div className="collection-tools">
        <div className="status-tabs" role="group" aria-label="Filtrar por situação">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              className={`status-tab ${status === tab.id ? 'selected' : ''}`}
              aria-pressed={status === tab.id}
              onClick={() => setStatus(tab.id)}
            >
              {tab.label}
              <span>
                {tab.id === 'all'
                  ? matching.length
                  : matching.filter((r) => r.status === tab.id).length}
              </span>
            </button>
          ))}
        </div>
        <FilterMenu value={filters} onChange={setFilters} />
      </div>
      {loading ? (
        <div className="loading-state">
          <Spinner />
          Carregando suas ocorrências...
        </div>
      ) : error ? (
        <div className="empty-state">
          <ErrorNotice text={error} />
          <button className="secondary-button" onClick={onRetry}>
            Tentar novamente
          </button>
        </div>
      ) : visible.length ? (
        <div className="reports-grid">
          {visible.map((report, index) => (
            <ReportCard
              key={report.id}
              report={report}
              index={index}
              onClick={() => onSelect(report)}
            />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <span className="empty-icon">
            <ListFilter size={27} />
          </span>
          <h3>
            {reports.length ? 'Nenhuma ocorrência encontrada' : 'Seu primeiro registro começa aqui'}
          </h3>
          <p>
            {reports.length
              ? 'Tente outra categoria, situação ou termo de busca.'
              : 'Adicione uma foto e a localização de um problema na sua cidade.'}
          </p>
          <button
            className="secondary-button"
            onClick={
              reports.length
                ? () => {
                    setStatus('all');
                    setFilters(defaultFilters);
                  }
                : onCreate
            }
          >
            {reports.length ? 'Limpar filtros' : 'Criar ocorrência'}
          </button>
        </div>
      )}
      {!loading && !error && visible.length > 0 && (
        <p className="results-note" aria-live="polite">
          Exibindo {visible.length} de {sorted.length}{' '}
          {sorted.length === 1 ? 'ocorrência' : 'ocorrências'}
        </p>
      )}
    </section>
  );
}
