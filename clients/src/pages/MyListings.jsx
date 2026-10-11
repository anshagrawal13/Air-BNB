import { Link } from "react-router-dom";
import { Pencil, Home as HomeIcon } from "lucide-react";
import { useFetch } from "../hooks.js";
import ListingCard from "../components/ListingCard.jsx";
import { CardSkeletons, ErrorState, EmptyState } from "../components/States.jsx";

// The listings owned by the logged-in user.
export default function MyListings() {
  const { data: listings, error, loading, reload } = useFetch("/listings/mine");

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <h1>My listings</h1>
          <p>Places you host on WanderLust.</p>
        </div>
        <div className="row-gap">
          <Link to="/host/bookings" className="btn btn-outline">Bookings I host</Link>
          <Link to="/listings/create" className="btn btn-primary">Add a listing</Link>
        </div>
      </div>

      {loading && <CardSkeletons count={3} />}
      {error && <ErrorState error={error} onRetry={reload} />}

      {listings && listings.length === 0 && (
        <EmptyState icon={HomeIcon} title="You haven't listed a place yet" action={<Link to="/listings/create" className="btn btn-primary">Create your first listing</Link>}>
          Listing a place takes a couple of minutes.
        </EmptyState>
      )}

      {listings && listings.length > 0 && (
        <div className="grid">
          {listings.map((listing) => (
            <div key={listing._id}>
              <ListingCard listing={listing} />
              <Link to={`/listings/${listing._id}/edit`} className="btn btn-outline btn-sm" style={{ marginTop: "0.6rem" }}>
                <Pencil size={14} /> Edit
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
