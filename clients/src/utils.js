// Helpers for money and dates.
//
// DATE CONVENTION (same as the server): a day is a plain "YYYY-MM-DD" string.
// Check-in is inclusive, check-out is exclusive.

const MS_PER_DAY = 24 * 60 * 60 * 1000;

// 1200 -> "₹1,200"
export function formatMoney(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

// "2026-12-25" -> "25 Dec 2026"  (no timezone shifting: we format in UTC on purpose)
export function formatDay(key) {
  if (!key) return "";
  return new Date(`${key}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

// "2026-12-25" -> "Fri, 25 Dec 2026"
export function formatDayLong(key) {
  if (!key) return "";
  return new Date(`${key}T00:00:00Z`).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

// ("2026-12-30", 3) -> "2027-01-02"
export function addDays(key, days) {
  return new Date(new Date(`${key}T00:00:00Z`).getTime() + days * MS_PER_DAY).toISOString().slice(0, 10);
}

export function daysBetween(fromKey, toKey) {
  return Math.round((new Date(`${toKey}T00:00:00Z`) - new Date(`${fromKey}T00:00:00Z`)) / MS_PER_DAY);
}

// "Jan 2026" style, for "Hosting since ..."
export function formatMonthYear(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

// Average of review ratings, or null when there are none.
export function averageRating(reviews = []) {
  const ratings = reviews.map((r) => r.rating).filter(Boolean);
  if (!ratings.length) return null;
  return Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10;
}

// "Calangute, Goa". Older listings saved before states existed fall back to "location, country".
export function placeLabel(listing) {
  const withState = [listing.location, listing.state].filter(Boolean);
  return (withState.length > 1 ? withState : [listing.location, listing.country].filter(Boolean)).join(", ");
}

// Property type values come from the server (utils/india.js); these are the short names for cards.
export const PROPERTY_LABELS = {
  budget: "Budget",
  apartment: "Apartment",
  family: "Family home",
  villa: "Villa",
  cabin: "Cabin",
  beach: "Beach stay",
  premium: "Premium",
};

// "2026-10-03T08:00:00Z" -> "Oct 2026"  (review dates)
export function formatShortDate(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}
