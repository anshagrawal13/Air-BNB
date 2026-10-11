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

// Bookings that guests made on listings owned by the logged-in user.
// The server only sends guest name + email (what a host needs to contact them).
export default function HostBookings() {
  const { data: bookings, error, loading, reload } = useFetch("/bookings/host");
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
            <h1>Bookings for my places</h1>
            <p>Guests who have booked your listings.</p>
          </div>
          <Link to="/my-listings" className="btn btn-outline">My listings</Link>
        </div>

        <div className="tabs" role="tablist">
          {TABS.map(([key, label]) => (
            <button key={key} type="button" role="tab" className="tab" aria-selected={tab === key} onClick={() => setTab(key)}>
              {label}<span className="count">{byPhase(key).length}</span>
            </button>
          ))}
        </div>

        {shown.length === 0 ? (
          <EmptyState icon={CalendarX2} title={`No ${tab} bookings`}>
            {bookings.length === 0 ? "When guests book one of your listings, you'll see them here." : "Nothing to show here."}
          </EmptyState>
        ) : (
          <div className="stack">
            {shown.map((b) => <BookingCard key={b._id} booking={b} asHost />)}
          </div>
        )}
      </div>
    </div>
  );
}
