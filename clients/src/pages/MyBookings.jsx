import { useState } from "react";
import { Link } from "react-router-dom";
import { CalendarX2 } from "lucide-react";
import { useFetch, usePolicy } from "../hooks.js";
import BookingCard from "../components/BookingCard.jsx";
import { bookingPhase } from "../components/StatusBadge.jsx";
import { Loading, ErrorState, EmptyState } from "../components/States.jsx";

const TABS = [
  ["upcoming", "Upcoming"],
  ["completed", "Completed"],
  ["cancelled", "Cancelled"],
];

// Bookings the logged-in user made as a guest.
export default function MyBookings() {
  const { data: bookings, error, loading, reload } = useFetch("/bookings");
  const { today } = usePolicy();
  const [tab, setTab] = useState("upcoming");

  if (loading) return <div className="container page"><Loading /></div>;
  if (error) return <div className="container page"><ErrorState error={error} onRetry={reload} /></div>;

  const byPhase = (phase) => bookings.filter((b) => bookingPhase(b, today) === phase);
  const shown = byPhase(tab);

  return (
    <div className="container page">
      <div className="page-medium">
        <div className="page-header">
          <div>
            <h1>My bookings</h1>
            <p>Places you've booked.</p>
          </div>
          <Link to="/" className="btn btn-primary">Find a place</Link>
        </div>

        <div className="tabs" role="tablist">
          {TABS.map(([key, label]) => (
            <button key={key} type="button" role="tab" className="tab" aria-selected={tab === key} onClick={() => setTab(key)}>
              {label}<span className="count">{byPhase(key).length}</span>
            </button>
          ))}
        </div>

        {shown.length === 0 ? (
          <EmptyState
            icon={CalendarX2}
            title={`No ${tab} bookings`}
            action={tab === "upcoming" ? <Link to="/" className="btn btn-outline">Browse places</Link> : null}
          >
            {tab === "upcoming" ? "When you book a stay it will show up here." : "Nothing to show here yet."}
          </EmptyState>
        ) : (
          <div className="stack">
            {shown.map((b) => <BookingCard key={b._id} booking={b} />)}
          </div>
        )}
      </div>
    </div>
  );
}
