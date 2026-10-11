import { Link } from "react-router-dom";
import { CalendarDays, Users, MapPin, User } from "lucide-react";
import StatusBadge from "./StatusBadge.jsx";
import SafeImage from "./SafeImage.jsx";
import { formatDay, formatMoney } from "../utils.js";

// One booking in a list. `asHost` shows the guest instead of the place.
export default function BookingCard({ booking, asHost }) {
  const snap = booking.listingSnapshot || {};
  const title = (booking.listing && booking.listing.title) || snap.title || "Listing no longer available";
  const image = (booking.listing && booking.listing.image && booking.listing.image.url) || snap.imageUrl;
  const place = [snap.location, snap.country].filter(Boolean).join(", ");

  return (
    <Link to={`/bookings/${booking._id}`} className="card booking-card">
      <div className="thumb"><SafeImage src={image} alt="" loading="lazy" /></div>
      <div>
        <div className="spread" style={{ alignItems: "flex-start" }}>
          <h3>{title}</h3>
          <StatusBadge booking={booking} />
        </div>
        <div className="line">
          {place && <span><MapPin size={15} /> {place}</span>}
          {asHost && booking.guest && <span><User size={15} /> {booking.guest.username}</span>}
        </div>
        <div className="line">
          <span><CalendarDays size={15} /> {formatDay(booking.checkIn)} &rarr; {formatDay(booking.checkOut)} ({booking.nights} night{booking.nights > 1 ? "s" : ""})</span>
          <span><Users size={15} /> {booking.guests} guest{booking.guests > 1 ? "s" : ""}</span>
        </div>
        <strong>{formatMoney(booking.total)}</strong>
      </div>
    </Link>
  );
}
