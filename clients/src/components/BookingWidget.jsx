import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { api } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { usePolicy } from "../hooks.js";
import { addDays, formatMoney } from "../utils.js";
import PriceBreakdown from "./PriceBreakdown.jsx";

// The booking box on the listing page:
//   1. pick dates + guests   2. "Check availability" (asks the server for the price)
//   3. see the breakdown     4. "Reserve" -> checkout page, where the booking is confirmed.
export default function BookingWidget({ listing, initial = {} }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const policy = usePolicy();

  const [checkIn, setCheckIn] = useState(initial.checkIn || "");
  const [checkOut, setCheckOut] = useState(initial.checkOut || "");
  const [guests, setGuests] = useState(initial.guests || 1);
  const [quote, setQuote] = useState(null); // the server's answer
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  const isOwner = user && listing.owner && user._id === listing.owner._id;

  // Any change to the form makes the old quote out of date.
  function change(setter) {
    return (value) => {
      setter(value);
      setQuote(null);
      setError("");
    };
  }

  function onCheckIn(value) {
    change(setCheckIn)(value);
    if (checkOut && value && checkOut <= value) setCheckOut(""); // keep check-out after check-in
  }

  async function checkAvailability(e) {
    e.preventDefault();
    setError("");
    setQuote(null);
    if (!checkIn || !checkOut) {
      setError("Please choose your check-in and check-out dates.");
      return;
    }
    setChecking(true);
    try {
      setQuote(await api.get(`/listings/${listing._id}/quote?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`));
    } catch (err) {
      setError(err.message);
    } finally {
      setChecking(false);
    }
  }

  function reserve() {
    navigate(`/checkout/${listing._id}?checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`);
  }

  if (isOwner) {
    return (
      <aside className="card booking-widget">
        <h3>This is your listing</h3>
        <p className="muted">You can't book your own place. Manage it from here:</p>
        <div className="stack">
          <Link to={`/listings/${listing._id}/edit`} className="btn btn-outline btn-block">Edit listing</Link>
          <Link to="/host/bookings" className="btn btn-primary btn-block">See bookings for your places</Link>
        </div>
      </aside>
    );
  }

  const maxGuests = listing.maxGuests || 4;

  return (
    <aside className="card booking-widget" aria-label="Book this place">
      <div className="price-head">
        {formatMoney(listing.price)} <span>/ night</span>
      </div>

      <form onSubmit={checkAvailability} style={{ marginTop: "1rem" }} noValidate>
        <div className="date-grid">
          <div className="field">
            <label htmlFor="bw-in">Check-in</label>
            <input id="bw-in" type="date" className="input" min={policy.today} value={checkIn} onChange={(e) => onCheckIn(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="bw-out">Check-out</label>
            <input id="bw-out" type="date" className="input" min={checkIn ? addDays(checkIn, 1) : policy.today} value={checkOut} onChange={(e) => change(setCheckOut)(e.target.value)} />
          </div>
        </div>

        <div className="field">
          <label htmlFor="bw-guests">Guests</label>
          <select id="bw-guests" className="select" value={guests} onChange={(e) => change(setGuests)(Number(e.target.value))}>
            {Array.from({ length: maxGuests }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>{n} guest{n > 1 ? "s" : ""}</option>
            ))}
          </select>
          <div className="hint">This place sleeps up to {maxGuests}.</div>
        </div>

        <button type="submit" className="btn btn-outline btn-block" disabled={checking}>
          {checking ? "Checking..." : "Check availability"}
        </button>
      </form>

      {error && (
        <div className="alert alert-danger" role="alert" style={{ marginTop: "1rem" }}>
          <AlertCircle size={16} style={{ verticalAlign: "-3px" }} /> {error}
        </div>
      )}

      {quote && !quote.available && (
        <div className="alert alert-warning" role="alert" style={{ marginTop: "1rem" }}>
          <AlertCircle size={16} style={{ verticalAlign: "-3px" }} /> {quote.message}
        </div>
      )}

      {quote && quote.available && (
        <div style={{ marginTop: "1rem" }}>
          <div className="alert alert-success">
            <CheckCircle2 size={16} style={{ verticalAlign: "-3px" }} /> {quote.message}
          </div>
          <PriceBreakdown price={quote} serviceFeePercent={policy.serviceFeePercent} />
          <button type="button" className="btn btn-primary btn-block" style={{ marginTop: "1rem" }} onClick={reserve}>
            Reserve
          </button>
          <p className="hint center">You won't be charged yet. {policy.paymentNote}</p>
        </div>
      )}
    </aside>
  );
}
