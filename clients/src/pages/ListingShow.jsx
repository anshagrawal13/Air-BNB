import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { MapPin, Users, Check, Trash2, Pencil, Tag, PenLine } from "lucide-react";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useFlash } from "../context/FlashContext.jsx";
import { useFetch } from "../hooks.js";
import { PROPERTY_LABELS, averageRating, formatMonthYear, formatShortDate, placeLabel } from "../utils.js";
import Gallery from "../components/Gallery.jsx";
import ListingMap from "../components/ListingMap.jsx";
import BookingWidget from "../components/BookingWidget.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { Stars, StarInput, RatingBadge } from "../components/Stars.jsx";
import { Loading, ErrorState } from "../components/States.jsx";

const REVIEWS_SHOWN_FIRST = 4; // the rest sit behind a "Show all" button

export default function ListingShow() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const flash = useFlash();

  const { data: listing, error, loading, reload } = useFetch(`/listings/${id}`);

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [reviewErrors, setReviewErrors] = useState({});
  const [posting, setPosting] = useState(false);
  const [confirm, setConfirm] = useState(null); // { type: "listing" } or { type: "review", id }
  const [busy, setBusy] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [showAllReviews, setShowAllReviews] = useState(false);

  if (loading) return <div className="container page"><Loading /></div>;
  if (error) return <div className="container page"><ErrorState error={error} onRetry={reload} /></div>;

  const isOwner = user && listing.owner && user._id === listing.owner._id;
  const average = averageRating(listing.reviews);
  const amenities = listing.amenities || [];

  async function submitReview(e) {
    e.preventDefault();
    const problems = {};
    if (rating < 1) problems.rating = "Please choose a star rating.";
    if (!comment.trim()) problems.comment = "Please write a comment.";
    setReviewErrors(problems);
    if (Object.keys(problems).length) return;

    setPosting(true);
    try {
      const data = await api.post(`/listings/${id}/reviews`, { review: { rating, comment } });
      setRating(0);
      setComment("");
      setShowForm(false);
      flash.success(data.message);
      reload();
    } catch (err) {
      flash.error(err.message);
    } finally {
      setPosting(false);
    }
  }

  async function confirmAction() {
    setBusy(true);
    try {
      if (confirm.type === "listing") {
        const data = await api.delete(`/listings/${id}`);
        flash.success(data.message);
        navigate("/my-listings");
      } else {
        const data = await api.delete(`/listings/${id}/reviews/${confirm.id}`);
        flash.success(data.message);
        setConfirm(null);
        reload();
      }
    } catch (err) {
      flash.error(err.message);
      setConfirm(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container page">
      <div className="spread" style={{ alignItems: "flex-start", flexWrap: "wrap" }}>
        <div>
          <h1 className="detail-title">{listing.title}</h1>
          <div className="detail-sub">
            <RatingBadge average={average} count={listing.reviews.length} />
            <span><MapPin size={15} /> {placeLabel(listing)}</span>
            <span><Users size={15} /> Up to {listing.maxGuests || 4} guests</span>
            {PROPERTY_LABELS[listing.category] && <span><Tag size={15} /> {PROPERTY_LABELS[listing.category]}</span>}
          </div>
        </div>
        {isOwner && (
          <div className="row-gap">
            <Link to={`/listings/${listing._id}/edit`} className="btn btn-outline btn-sm"><Pencil size={15} /> Edit</Link>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setConfirm({ type: "listing" })}>
              <Trash2 size={15} /> Delete
            </button>
          </div>
        )}
      </div>

      <div className="detail-layout">
        <div className="detail-gallery">
          <Gallery listing={listing} />
        </div>

        <div className="detail-main">
          <section className="host-box" aria-label="Host">
            <span className="avatar" aria-hidden="true">{listing.owner ? listing.owner.username.charAt(0) : "?"}</span>
            <div>
              <strong>Hosted by {listing.owner ? listing.owner.username : "a former member"}</strong>
              {listing.owner && listing.owner.createdAt && (
                <div className="small muted">On WanderLust since {formatMonthYear(listing.owner.createdAt)}</div>
              )}
            </div>
          </section>

          <hr className="divider" />
          <h2>About this place</h2>
          <p style={{ whiteSpace: "pre-line" }}>{listing.description}</p>

          {amenities.length > 0 && (
            <>
              <hr className="divider" />
              <h2>What this place offers</h2>
              <ul className="amenities">
                {amenities.map((a) => (
                  <li key={a}><Check size={18} aria-hidden="true" /> {a}</li>
                ))}
              </ul>
            </>
          )}

          <hr className="divider" />
          <div className="spread reviews-head">
            <h2 style={{ margin: 0 }}>
              Reviews {listing.reviews.length > 0 && <span className="muted">({listing.reviews.length})</span>}
            </h2>
            {user && !showForm && (
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowForm(true)}>
                <PenLine size={15} /> Write a review
              </button>
            )}
          </div>

          {!user && (
            <p className="muted small"><Link to="/login" state={{ from: `/listings/${id}` }}>Log in</Link> to leave a review.</p>
          )}

          {user && showForm && (
            <form onSubmit={submitReview} noValidate className="card card-pad review-form">
              <h3>Leave a review</h3>
              <div className="field">
                <span className="label">Your rating</span>
                <StarInput value={rating} onChange={(n) => { setRating(n); setReviewErrors((er) => ({ ...er, rating: undefined })); }} />
                {reviewErrors.rating && <div className="error-text" role="alert">{reviewErrors.rating}</div>}
              </div>
              <div className="field">
                <label htmlFor="comment">Your comments</label>
                <textarea
                  id="comment"
                  className={`textarea${reviewErrors.comment ? " has-error" : ""}`}
                  value={comment}
                  maxLength={1000}
                  onChange={(e) => { setComment(e.target.value); setReviewErrors((er) => ({ ...er, comment: undefined })); }}
                />
                {reviewErrors.comment && <div className="error-text" role="alert">{reviewErrors.comment}</div>}
              </div>
              <div className="row-gap">
                <button className="btn btn-primary btn-sm" disabled={posting}>{posting ? "Posting..." : "Post review"}</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowForm(false)}>Cancel</button>
              </div>
            </form>
          )}

          {listing.reviews.length === 0 ? (
            <p className="muted">No reviews yet. Reviews on WanderLust come from people who wrote them here.</p>
          ) : (
            <>
              <div className="reviews">
                {(showAllReviews ? listing.reviews : listing.reviews.slice(0, REVIEWS_SHOWN_FIRST)).map((review) => (
                  <article className="review" key={review._id}>
                    <div className="who">
                      <span className="avatar" aria-hidden="true">{review.author ? review.author.username.charAt(0) : "?"}</span>
                      <div>
                        <strong>{review.author ? review.author.username : "Deleted user"}</strong>
                        <div className="small muted">{formatShortDate(review.createdAt)}</div>
                      </div>
                      <Stars value={review.rating} size={13} />
                    </div>
                    <p>{review.comment}</p>
                    {user && review.author && user._id === review.author._id && (
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirm({ type: "review", id: review._id })}>
                        <Trash2 size={13} /> Delete
                      </button>
                    )}
                  </article>
                ))}
              </div>
              {listing.reviews.length > REVIEWS_SHOWN_FIRST && (
                <button type="button" className="btn btn-outline btn-sm" style={{ marginTop: "0.9rem" }} aria-expanded={showAllReviews} onClick={() => setShowAllReviews((v) => !v)}>
                  {showAllReviews ? "Show fewer reviews" : `Show all ${listing.reviews.length} reviews`}
                </button>
              )}
            </>
          )}

          <hr className="divider" />
          <h2>Where you'll be</h2>
          <ListingMap listing={listing} />
        </div>

        <BookingWidget
          listing={listing}
          initial={{ checkIn: params.get("checkIn") || "", checkOut: params.get("checkOut") || "", guests: Number(params.get("guests")) || 1 }}
        />
      </div>

      <ConfirmDialog
        open={Boolean(confirm)}
        danger
        busy={busy}
        title={confirm && confirm.type === "listing" ? "Delete this listing?" : "Delete your review?"}
        confirmLabel="Delete"
        onConfirm={confirmAction}
        onCancel={() => setConfirm(null)}
      >
        {confirm && confirm.type === "listing"
          ? "This permanently removes the listing and its reviews. Listings with upcoming bookings can't be deleted."
          : "This can't be undone."}
      </ConfirmDialog>
    </div>
  );
}
