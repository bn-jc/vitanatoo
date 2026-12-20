import { LayoutGrid, List } from "lucide-react";
import { HOME_SORT_LABELS, isHomeSort, type HomeSort, type HomeView } from "@/lib/dashboard-home";

/** The dashboard home's choice of layout (cards or a list) and order. */
export default function HomeToolbar({ view, sort, onView, onSort }: {
  view: HomeView;
  sort: HomeSort;
  onView: (view: HomeView) => void;
  onSort: (sort: HomeSort) => void;
}) {
  const option = (value: HomeView, label: string, Icon: typeof List) => (
    <button
      type="button"
      role="radio"
      aria-checked={view === value}
      className="dh-seg-btn"
      onClick={() => onView(value)}
    >
      <Icon size={15} aria-hidden /> {label}
    </button>
  );
  return (
    <div className="dh-toolbar">
      <div role="radiogroup" aria-label="Mostrar os convites como" className="dh-seg">
        {option("cards", "Cartões", LayoutGrid)}
        {option("list", "Lista", List)}
      </div>
      <label className="dh-sort">
        <span>Ordenar por</span>
        <select value={sort} onChange={(e) => { if (isHomeSort(e.target.value)) onSort(e.target.value); }}>
          {(Object.keys(HOME_SORT_LABELS) as HomeSort[]).map((key) => (
            <option key={key} value={key}>{HOME_SORT_LABELS[key]}</option>
          ))}
        </select>
      </label>
    </div>
  );
}
