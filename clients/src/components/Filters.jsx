import { useState } from "react";
import { ArrowUpDown, Building2, Castle, Gem, Home, LayoutGrid, Mountain, SlidersHorizontal, Wallet, Waves, X } from "lucide-react";

const TYPE_ICONS = { budget: Wallet, apartment: Building2, family: Home, villa: Castle, cabin: Mountain, beach: Waves, premium: Gem };

const SORTS = [
  { value: "", label: "Newest first" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
];

// The extra filters (price range + amenities). They are applied together with the "Show places" button.
function FilterPanel({ values, amenities, onApply, onClose }) {
  const [minPrice, setMinPrice] = useState(values.minPrice);
  const [maxPrice, setMaxPrice] = useState(values.maxPrice);
  const [picked, setPicked] = useState(values.amenities);
  const [error, setError] = useState("");

  const toggle = (name) => setPicked((list) => (list.includes(name) ? list.filter((a) => a !== name) : [...list, name]));

  function apply(e) {
    e.preventDefault();
    const bad = (v) => v !== "" && (!/^\d+$/.test(v) || Number(v) > 10000000);
    if (bad(minPrice) || bad(maxPrice)) return setError("Prices must be whole numbers in rupees.");
    if (minPrice !== "" && maxPrice !== "" && Number(minPrice) > Number(maxPrice)) return setError("The minimum price can't be higher than the maximum.");
    setError("");
    onApply({ minPrice, maxPrice, amenities: picked });
  }

  return (
    <form className="filter-panel card" onSubmit={apply} noValidate aria-label="More filters">
      <div className="filter-panel-grid">
        <fieldset>
          <legend>Price per night (₹)</legend>
          <div className="price-range">
            <input className="input" inputMode="numeric" placeholder="Min" aria-label="Minimum price" value={minPrice} onChange={(e) => setMinPrice(e.target.value.trim())} />
            <span aria-hidden="true">to</span>
            <input className="input" inputMode="numeric" placeholder="Max" aria-label="Maximum price" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value.trim())} />
          </div>
          {error && <div className="error-text" role="alert">{error}</div>}
        </fieldset>
        <fieldset>
          <legend>Amenities</legend>
          <div className="amenity-picks">
            {amenities.map((name) => (
              <label key={name} className={`pick${picked.includes(name) ? " on" : ""}`}>
                <input type="checkbox" checked={picked.includes(name)} onChange={() => toggle(name)} />
                {name}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <div className="row-gap" style={{ justifyContent: "flex-end" }}>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn btn-primary btn-sm">Show places</button>
      </div>
    </form>
  );
}

// Property-type strip, sort, filters and a clear-all button. All values live in the page URL (see Home).
export default function Filters({ values, meta, activeCount, onChange, onClearAll, countText }) {
  const [open, setOpen] = useState(false);
  const extraCount = (values.minPrice || values.maxPrice ? 1 : 0) + values.amenities.length;

  return (
    <div className="filters">
      <div className="category-strip" role="group" aria-label="Property type">
        <button type="button" className={`cat${values.category === "" ? " on" : ""}`} aria-pressed={values.category === ""} onClick={() => onChange({ category: "" })}>
          <LayoutGrid size={18} aria-hidden="true" /> All
        </button>
        {meta.propertyTypes.map((type) => {
          const Icon = TYPE_ICONS[type.value] || LayoutGrid;
          const on = values.category === type.value;
          return (
            <button key={type.value} type="button" className={`cat${on ? " on" : ""}`} aria-pressed={on} onClick={() => onChange({ category: on ? "" : type.value })}>
              <Icon size={18} aria-hidden="true" /> {type.label}
            </button>
          );
        })}
      </div>

      <div className="toolbar">
        <p className="muted small" role="status" aria-live="polite" style={{ margin: 0 }}>{countText}</p>
        <div className="row-gap">
          {activeCount > 0 && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClearAll}><X size={14} /> Clear all filters</button>
          )}
          <button type="button" className="btn btn-outline btn-sm" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <SlidersHorizontal size={15} /> Filters{extraCount > 0 && <span className="count-dot">{extraCount}</span>}
          </button>
          <label className="sort">
            <ArrowUpDown size={15} aria-hidden="true" />
            <span className="visually-hidden">Sort by</span>
            <select className="select" value={values.sort} onChange={(e) => onChange({ sort: e.target.value })}>
              {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </label>
        </div>
      </div>

      {open && (
        <FilterPanel
          key={`${values.minPrice}|${values.maxPrice}|${values.amenities.join(",")}`}
          values={values}
          amenities={meta.amenities}
          onApply={(patch) => { onChange(patch); setOpen(false); }}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}
