import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useFlash } from "../context/FlashContext.jsx";
import { useFetch } from "../hooks.js";
import ListingForm from "../components/ListingForm.jsx";
import { Loading, ErrorState } from "../components/States.jsx";

export default function ListingEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const flash = useFlash();
  const [submitting, setSubmitting] = useState(false);

  const { data: listing, error, loading, reload } = useFetch(`/listings/${id}`);

  // Same rule the server enforces: only the owner may edit.
  const notOwner = Boolean(listing) && (!listing.owner || listing.owner._id !== user._id);

  useEffect(() => {
    if (notOwner) {
      flash.error("You must be the owner of this listing");
      navigate(`/listings/${id}`, { replace: true });
    }
  }, [notOwner, flash, navigate, id]);

  async function handleSubmit(formData) {
    setSubmitting(true);
    try {
      const data = await api.patch(`/listings/${id}`, formData);
      flash.success(data.message);
      navigate(`/listings/${id}`);
    } catch (err) {
      flash.error(err.message);
      setSubmitting(false);
    }
  }

  if (loading) return <div className="container page"><Loading /></div>;
  if (error) return <div className="container page"><ErrorState error={error} onRetry={reload} /></div>;
  if (notOwner) return null;

  return (
    <div className="container page">
      <div className="page-medium">
        <div className="page-header">
          <div>
            <h1>Edit listing</h1>
            <p><Link to={`/listings/${id}`}>&larr; Back to {listing.title}</Link></p>
          </div>
        </div>
        <ListingForm listing={listing} submitLabel="Save changes" submitting={submitting} onSubmit={handleSubmit} />
      </div>
    </div>
  );
}
