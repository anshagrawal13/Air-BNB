import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CheckCircle2, CalendarDays, Users, MapPin, Info, Ban } from "lucide-react";
import { api } from "../api.js";
import { useFlash } from "../context/FlashContext.jsx";
import { useFetch, usePolicy } from "../hooks.js";
import { formatDayLong } from "../utils.js";
import PriceBreakdown from "../components/PriceBreakdown.jsx";
import StatusBadge, { bookingPhase } from "../components/StatusBadge.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { Loading, ErrorState } from "../components/States.jsx";

// Booking details. With `justBooked` it is the confirmation page (shows the success banner).
// The server only returns this booking to the guest who made it or the host who owns the listing.
export default function BookingDetails({ justBooked = false }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const flash = useFlash();
  const policy = usePolicy();

  const { data: booking, error, loading, reload } = useFetch(`/bookings/${id}`);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function cancel() {
    setBusy(true);
    try {
      const data = await api.post(`/bookings/${id}/cancel`);
      flash.success(data.message);
      setConfirming(false);
      if (justBooked) navigate(`/bookings/${id}`, { replace: true });
      else reload();
    } catch (err) {
      flash.error(err.message);
      setConfirming(false);
      reload();
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="container page"><Loading /></div>;
  if (error) return <div className="container page"><ErrorState error={error} onRetry={reload} /></div>;

  const isGuest = booking.viewerRole === "guest";
  const snap = booking.listingSnapshot || {};
  const listing = booking.listing;
  const title = (listing && listing.title) || snap.title || "Listing no longer available";
  const image = (listing && listing.image && listing.image.url) || snap.imageUrl;
  const phase = bookingPhase(booking, policy.today);
  const info = booking.cancellation;

  return (
    <div className="container page">
      <div className="page-medium">
        {justBooked && booking.status === "confirmed" && (
          <div className="success-banner" role="status">
            <CheckCircle2 size={36} />
            <div>
              <h2>Your booking is confirmed</h2>
              <p>The dates are reserved for you. Booking reference: <strong>{booking._id.slice(-8).toUpperCase()}</strong></p>
            </div>
          </div>
        )}

        <div className="page-header">
          <div>
            <h1>{title}</h1>
            <p><MapPin size={15} style={{ verticalAlign: "-2px" }} /> {[snap.location, snap.country].filter(Boolean).join(", ")}</p>
          </div>
          <StatusBadge booking={booking} />
        </div>

        <div className="stack">
          {image && (
            <div className="card" style={{ overflow: "hidden" }}>
              <img src={image} alt="" style={{ width: "100%", maxHeight: 320, objectFit: "cover" }} />
            </div>
          )}

          <section className="card card-pad">
            <h2>Trip details</h2>
            <div className="facts">
              <div className="fact"><div className="k">Check-in</div><div className="v"><CalendarDays size={15} /> {formatDayLong(booking.checkIn)}</div></div>
              <div className="fact"><div className="k">Check-out</div><div className="v"><CalendarDays size={15} /> {formatDayLong(booking.checkOut)}</div></div>
              <div className="fact"><div className="k">Guests</div><div className="v"><Users size={15} /> {booking.guests}</div></div>
              <div className="fact"><div className="k">Nights</div><div className="v">{booking.nights}</div></div>
            </div>
            <hr className="divider" />
            <div className="facts">
              {isGuest ? (
                <div className="fact"><div className="k">Host</div><div className="v">{booking.host ? booking.host.username : "—"}</div></div>
              ) : (
                <>
                  <div className="fact"><div className="k">Guest</div><div className="v">{booking.guest ? booking.guest.username : "—"}</div></div>
                  <div className="fact"><div className="k">Guest email</div><div className="v">{booking.guest ? booking.guest.email : "—"}</div></div>
                </>
              )}
              <div className="fact"><div className="k">Reference</div><div className="v">{booking._id.slice(-8).toUpperCase()}</div></div>
              <div className="fact"><div className="k">Booked on</div><div className="v">{new Date(booking.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</div></div>
            </div>
          </section>

          <section className="card card-pad">
            <h2>Price details</h2>
            <PriceBreakdown price={booking} serviceFeePercent={policy.serviceFeePercent} />
            <div className="alert alert-info" style={{ marginTop: "1rem" }}>
              <Info size={16} style={{ verticalAlign: "-3px" }} />{" "}
              Payment status: <strong>{booking.paymentStatus === "unpaid" ? "not collected" : booking.paymentStatus}</strong>.{" "}
              {policy.paymentNote}
            </div>
          </section>

          {isGuest && (
            <section className="card card-pad">
              <h2>Cancellation</h2>
              {booking.status === "cancelled" ? (
                <p>
                  <Ban size={16} style={{ verticalAlign: "-3px" }} /> Cancelled on{" "}
                  {new Date(booking.cancelledAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}.{" "}
                  {booking.refundEligible ? "This cancellation was refund eligible." : "This cancellation was not refund eligible."}
                </p>
              ) : (
                <>
                  <p>{info.reason}</p>
                  <p className="muted small">
                    Policy: free cancellation up to {policy.freeCancellationDays} days before check-in. Later cancellations are allowed until the check-in day but are not refund eligible.
                  </p>
                  {info.canCancel && (
                    <button type="button" className="btn btn-outline" onClick={() => setConfirming(true)}>Cancel booking</button>
                  )}
                </>
              )}
            </section>
          )}

          <div className="row-gap">
            {isGuest ? <Link to="/bookings" className="btn btn-outline">All my bookings</Link> : <Link to="/host/bookings" className="btn btn-outline">All bookings I host</Link>}
            {listing && <Link to={`/listings/${listing._id}`} className="btn btn-ghost">View listing</Link>}
            {phase === "upcoming" && !isGuest && <span className="muted small">Upcoming stay</span>}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirming}
        danger
        busy={busy}
        title="Cancel this booking?"
        confirmLabel="Yes, cancel booking"
        cancelLabel="Keep booking"
        onConfirm={cancel}
        onCancel={() => setConfirming(false)}
      >
        {info && info.refundEligible
          ? "You are cancelling in time: this cancellation is refund eligible. The dates will be released for other guests."
          : "Heads up: you are cancelling close to check-in, so this cancellation is NOT refund eligible. The dates will be released for other guests."}
      </ConfirmDialog>
    </div>
  );
}
