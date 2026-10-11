import { CheckCircle2, XCircle, Clock } from "lucide-react";
import { daysBetween } from "../utils.js";
import { usePolicy } from "../hooks.js";

// Shows "Upcoming", "Completed" or "Cancelled" for a booking.
export function bookingPhase(booking, today) {
  if (booking.status === "cancelled") return "cancelled";
  if (daysBetween(today, booking.checkOut) <= 0) return "completed"; // check-out day reached
  return "upcoming";
}

export default function StatusBadge({ booking }) {
  const { today } = usePolicy();
  const phase = bookingPhase(booking, today);

  if (phase === "cancelled") return <span className="badge badge-danger"><XCircle size={13} /> Cancelled</span>;
  if (phase === "completed") return <span className="badge badge-neutral"><Clock size={13} /> Completed</span>;
  return <span className="badge badge-success"><CheckCircle2 size={13} /> Confirmed</span>;
}
