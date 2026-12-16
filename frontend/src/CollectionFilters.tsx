import { useId, useState } from "react";
import type { Filters } from "./collectionFilter";
import Icon from "./icons";
import { FORMAT_LABELS, PACKAGING_LABELS } from "./labels";

type Props = {
  filters: Filters;
  onChange: (filters: Filters) => void;
  onReset: () => void;
};

const STATUS_OPTIONS: { value: Filters["status"]; label: string }[] = [
  { value: "all", label: "Alle Filme" },
  { value: "seen", label: "Gesehen" },
  { value: "unseen", label: "Ungesehen" },
];

const SORT_OPTIONS: { value: Filters["sort"]; label: string }[] = [
  { value: "added", label: "Zuletzt hinzugefügt" },
  { value: "title", label: "Titel (A–Z)" },
  { value: "year", label: "Jahr (neueste zuerst)" },
  { value: "rating", label: "Bewertung (beste zuerst)" },
];

export default function CollectionFilters({
  filters,
  onChange,
  onReset,
}: Props) {
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    onChange({ ...filters, [key]: value });
  // on a phone the four filters are closed until the button is pressed
  const [open, setOpen] = useState(false);
  const filtersId = useId();
  // search, format, packaging and status count as active filters, the sort order does not
  const activeCount = [
    filters.search.trim() !== "",
    filters.format !== "",
    filters.packaging !== "",
    filters.status !== "all",
  ].filter(Boolean).length;
  return (
    <div id={filtersId} className={open ? "filters open" : "filters"}>
      <div className="search-field">
        <Icon name="search" />
        <input
          type="search"
          aria-label="Suche"
          placeholder="Suchen …"
          value={filters.search}
          onChange={(e) => set("search", e.target.value)}
        />
      </div>
      <button
        type="button"
        className="filter-toggle"
        aria-expanded={open}
        aria-controls={filtersId}
        onClick={() => setOpen(!open)}
      >
        Filter{activeCount > 0 && ` (${activeCount})`}
      </button>
      <select
        aria-label="Format"
        value={filters.format}
        onChange={(e) => set("format", e.target.value)}
      >
        <option value="">Alle Formate</option>
        {Object.entries(FORMAT_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      <select
        aria-label="Verpackung"
        value={filters.packaging}
        onChange={(e) => set("packaging", e.target.value)}
      >
        <option value="">Alle Verpackungen</option>
        {Object.entries(PACKAGING_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      <select
        aria-label="Status"
        value={filters.status}
        onChange={(e) => set("status", e.target.value as Filters["status"])}
      >
        {STATUS_OPTIONS.map(({ value, label }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      <select
        aria-label="Sortierung"
        value={filters.sort}
        onChange={(e) => set("sort", e.target.value as Filters["sort"])}
      >
        {SORT_OPTIONS.map(({ value, label }) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      <button type="button" onClick={onReset}>
        Filter zurücksetzen
      </button>
    </div>
  );
}
