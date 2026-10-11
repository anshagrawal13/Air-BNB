import { Link } from "react-router-dom";
import { useFetch } from "../hooks.js";
import { formatMonthYear } from "../utils.js";
import { Loading, ErrorState } from "../components/States.jsx";

// The account page: who you are, plus shortcuts with counts.
export default function Profile() {
  const { data, error, loading, reload } = useFetch("/profile");

  if (loading) return <div className="container page"><Loading /></div>;
  if (error) return <div className="container page"><ErrorState error={error} onRetry={reload} /></div>;

  const { user, counts } = data;

  return (
    <div className="container page">
      <div className="page-medium">
        <div className="profile-head">
          <span className="avatar" aria-hidden="true">{user.username.charAt(0)}</span>
          <div>
            <h1 style={{ marginBottom: 0 }}>{user.username}</h1>
            <p className="muted" style={{ margin: 0 }}>{user.email}</p>
            {user.createdAt && <p className="muted small" style={{ margin: 0 }}>Member since {formatMonthYear(user.createdAt)}</p>}
          </div>
        </div>

        <div className="stat-grid">
          <Link to="/bookings" className="card stat">
            <div className="n">{counts.trips}</div>
            <div className="t">My bookings</div>
          </Link>
          <Link to="/my-listings" className="card stat">
            <div className="n">{counts.listings}</div>
            <div className="t">My listings</div>
          </Link>
          <Link to="/host/bookings" className="card stat">
            <div className="n">{counts.hostBookings}</div>
            <div className="t">Active bookings I host</div>
          </Link>
        </div>
      </div>
    </div>
  );
}
