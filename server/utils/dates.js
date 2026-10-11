// Date helpers for bookings.
//
// DATE CONVENTION (used everywhere, frontend and backend):
//   * A "day" is a plain string like "2026-12-25" (YYYY-MM-DD). No times, no timezones.
//   * Check-in is INCLUSIVE, check-out is EXCLUSIVE.
//     A stay from 2026-12-25 to 2026-12-28 occupies the NIGHTS of 25, 26 and 27.
//     So another guest can check in on the 28th (the same day you check out).
//   * "Today" is worked out in APP_TIMEZONE (default Asia/Kolkata), not the server's timezone.

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// Longest stay allowed in one booking (keeps the reservation small and sensible).
const MAX_NIGHTS = 30;

// Turns "2026-12-25" into a Date at midnight UTC, or returns null if it is not a real date.
function parseDay(value) {
    if (typeof value !== "string" || !DAY_PATTERN.test(value)) return null;
    const date = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime())) return null;
    // Rejects things like 2026-02-31 (JS would silently roll that over to March).
    if (date.toISOString().slice(0, 10) !== value) return null;
    return date;
}

// Date -> "YYYY-MM-DD"
function dayKey(date) {
    return date.toISOString().slice(0, 10);
}

// "2026-12-25" + 3 -> "2026-12-28"
function addDays(key, days) {
    return dayKey(new Date(parseDay(key).getTime() + days * MS_PER_DAY));
}

// Today's date as "YYYY-MM-DD" in the app's timezone.
function todayKey(now = new Date()) {
    const timeZone = process.env.APP_TIMEZONE || "Asia/Kolkata";
    // The "en-CA" locale formats dates as YYYY-MM-DD.
    return new Intl.DateTimeFormat("en-CA", { timeZone }).format(now);
}

// Whole days from one day string to another (can be negative).
function daysBetween(fromKey, toKey) {
    return Math.round((parseDay(toKey) - parseDay(fromKey)) / MS_PER_DAY);
}

// Every occupied night of a stay: check-in inclusive, check-out exclusive.
//   listNights("2026-12-25", "2026-12-28") -> ["2026-12-25", "2026-12-26", "2026-12-27"]
function listNights(checkInKey, checkOutKey) {
    const nights = [];
    const total = daysBetween(checkInKey, checkOutKey);
    for (let i = 0; i < total; i++) {
        nights.push(addDays(checkInKey, i));
    }
    return nights;
}

// Checks a requested stay. Returns an error message (string) or null when it is fine.
function validateStay(checkIn, checkOut, now = new Date()) {
    if (!parseDay(checkIn) || !parseDay(checkOut)) {
        return "Please choose valid check-in and check-out dates (YYYY-MM-DD).";
    }
    if (checkIn < todayKey(now)) {
        return "Check-in date can't be in the past.";
    }
    if (checkOut <= checkIn) {
        return "Check-out must be after check-in.";
    }
    if (daysBetween(checkIn, checkOut) > MAX_NIGHTS) {
        return `You can book at most ${MAX_NIGHTS} nights at a time.`;
    }
    return null;
}

module.exports = {
    MAX_NIGHTS,
    parseDay,
    dayKey,
    addDays,
    todayKey,
    daysBetween,
    listNights,
    validateStay,
};
