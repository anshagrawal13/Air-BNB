import { Star } from "lucide-react";

// Read-only stars: <Stars value={4} />
export function Stars({ value, size = 16 }) {
  return (
    <span className="stars" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} className={n <= value ? "" : "off"} aria-hidden="true" />
      ))}
    </span>
  );
}

const LABELS = ["Terrible", "Not good", "Average", "Very good", "Amazing"];

// Clickable star picker for the review form. `value` is 0 when nothing is chosen yet.
export function StarInput({ value, onChange }) {
  return (
    <div className="star-input" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}: ${LABELS[n - 1]}`}
          title={LABELS[n - 1]}
          className={n <= value ? "on" : ""}
          onClick={() => onChange(n)}
        >
          <Star size={26} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}

// "★ 4.6 (12)" for cards and headings
export function RatingBadge({ average, count }) {
  if (!average) return <span className="rating muted">New</span>;
  return (
    <span className="rating">
      <Star size={14} aria-hidden="true" /> {average}
      {count != null && <span className="muted">&nbsp;({count})</span>}
    </span>
  );
}
