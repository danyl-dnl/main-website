"use client";

type Filter = {
  label: string;
  value: string;
  options: ReadonlyArray<{ label: string; value: string }>;
  onChange: (value: string) => void;
};

export default function MobileCatalog({
  title, query, onQueryChange, filters, items,
}: {
  title: string;
  query: string;
  onQueryChange: (value: string) => void;
  filters: Filter[];
  items: Array<{ id: string; title: string; meta: string; description?: string; onOpen?: () => void }>;
}) {
  return (
    <div className="mobile-catalog">
      <p className="mobile-catalog-kicker">EXCEL Tech Fest</p>
      <h1>{title}</h1>
      <label className="mobile-catalog-search">
        <span>Search {title.toLowerCase()}</span>
        <input type="search" value={query} onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Search by name" />
      </label>
      <div className="mobile-catalog-filters">
        {filters.map((filter) => (
          <label key={filter.label}>
            <span>{filter.label}</span>
            <select value={filter.value} onChange={(event) => filter.onChange(event.target.value)}>
              {filter.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
        ))}
      </div>
      <p className="mobile-catalog-count" aria-live="polite">{items.length} results</p>
      <div className="mobile-catalog-list">
        {items.map((item) => {
          const content = <>
            <span className="mobile-catalog-meta">{item.meta}</span>
            <span className="mobile-catalog-title">{item.title}</span>
            {item.description && <span className="mobile-catalog-description">{item.description}</span>}
            {item.onOpen && <span className="mobile-catalog-more" aria-hidden="true">View details →</span>}
          </>;
          return item.onOpen
            ? <button type="button" className="mobile-catalog-card" key={item.id} onClick={item.onOpen}>{content}</button>
            : <article className="mobile-catalog-card" key={item.id}>{content}</article>;
        })}
        {items.length === 0 && <p className="mobile-catalog-description">No results match your filters.</p>}
      </div>
    </div>
  );
}
