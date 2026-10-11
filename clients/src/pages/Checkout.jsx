import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { CalendarDays, Users, Info, ShieldCheck } from "lucide-react";
import { api } from "../api.js";
import { useFetch, usePolicy } from "../hooks.js";
import { formatDayLong, placeLabel } from "../utils.js";
import SafeImage from "../components/SafeImage.jsx";
import PriceBreakdown from "../components/PriceBreakdown.jsx";
import { Loading, ErrorState } from "../components/States.jsx";

// Step 2 of booking: review everything, then confirm.
// The price shown here is asked from the server again (never trusted from the previous page),
// and the server calculates the price a third time when the booking is created.
export default function Checkout() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const policy = usePolicy();

  const checkIn = params.get("checkIn") || "";
  const checkOut = params.get("checkOut") || "";
  const guests = Number(params.get("guests")) || 1;

  const listingState = useFetch(`/listings/${id}`);
  const quoteState = useFetch(`/listings/${id}/quote?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`);

  const [submitting, setSubmitting] = useState(false);
  const [bookError, setBookError] = useState("");

  async function confirmBooking() {
    setSubmitting(true);
    setBookError("");
    try {
      const data = await api.post("/bookings", { listingId: id, checkIn, checkOut, guests });
      // no toast here: the confirmation page has its own success banner
      navigate(`/bookings/${data.booking._id}/confirmation`, { replace: true });
    } catch (err) {
      setBookError(err.message);
      setSubmitting(false);
      quoteState.reload(); // the dates may have just been taken: refresh availability
    }
  }

  if (listingState.loading || quoteState.loading) return <div className="container page"><Loading label="Preparing your booking..." /></div>;
  if (listingState.error) return <div className="container page"><ErrorState error={listingState.error} onRetry={listingState.reload} /></div>;
  if (quoteState.error) {
    return (
      <div className="container page">
        <ErrorState error={quoteState.error} onRetry={quoteState.reload} />
        <p className="center"><Link to={`/listings/${id}`}>&larr; Back to the listing</Link></p>
      </div>
    );
  }

  const listing = listingState.data;
  const quote = quoteState.data;
  const backLink = `/listings/${id}?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`;

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <h1>Confirm your booking</h1>
          <p><Link to={backLink}>&larr; Change dates or guests</Link></p>
        </div>
      </div>

      <div className="checkout-layout">
        <div className="stack">
          <section className="card card-pad">
            <h2>Your trip</h2>
            <div className="facts">
              <div className="fact"><div className="k">Check-in</div><div className="v"><CalendarDays size={15} /> {formatDayLong(checkIn)}</div></div>
              <div className="fact"><div className="k">Check-out</div><div className="v"><CalendarDays size={15} /> {formatDayLong(checkOut)}</div></div>
              <div className="fact"><div className="k">Guests</div><div className="v"><Users size={15} /> {guests}</div></div>
            </div>
          </section>

          <section className="card card-pad">
            <h2>Cancellation policy</h2>
            <p>
              Cancel for free up to <strong>{policy.freeCancellationDays} days</strong> before check-in for a full refund.
              Closer than that you can still cancel, but it is not refund eligible. After the check-in day starts the booking can't be cancelled.
            </p>
          </section>

          <section className="card card-pad">
            <h2>Payment</h2>
            <div className="alert alert-info"><Info size={16} style={{ verticalAlign: "-3px" }} /> {policy.paymentNote}</div>
          </section>

          {bookError && <div className="alert alert-danger" role="alert">{bookError}</div>}
        </div>

        <aside className="card summary-card">
          <div className="thumb"><SafeImage src={listing.image && listing.image.url} alt="" /></div>
          <h3>{listing.title}</h3>
          <p className="muted small">{placeLabel(listing)}</p>

          {quote.available ? (
            <>
              <PriceBreakdown price={quote} serviceFeePercent={policy.serviceFeePercent} />
              <button type="button" className="btn btn-primary btn-block" style={{ marginTop: "1rem" }} disabled={submitting} onClick={confirmBooking}>
                <ShieldCheck size={18} /> {submitting ? "Booking..." : "Confirm booking"}
              </button>
              <p className="hint center">By confirming you agree to the cancellation policy.</p>
            </>
          ) : (
            <div className="stack">
              <div className="alert alert-warning" role="alert">{quote.message}</div>
              <Link to={backLink} className="btn btn-outline btn-block">Choose different dates</Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
