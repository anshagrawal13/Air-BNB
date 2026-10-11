// Cancellation rules (shown to the user in the UI as well):
//
//   * A guest can cancel a confirmed booking any time BEFORE the check-in day.
//   * If at least FREE_CANCELLATION_DAYS full days remain before check-in, the
//     cancellation is "refund eligible" (full refund).
//   * Closer than that, the booking can still be cancelled but is NOT refund eligible.
//   * Once the check-in day has arrived, the booking can no longer be cancelled.
//
// Nothing is deleted: a cancelled booking stays in the database as history.
// This app does not collect real payments, so "refund eligible" is a record of
// what the policy says, not a real money transfer.

const { daysBetween, todayKey } = require("./dates");

const FREE_CANCELLATION_DAYS = 2;

function getCancellationInfo(booking, now = new Date()) {
    if (booking.status !== "confirmed") {
        return { canCancel: false, refundEligible: false, reason: "This booking is already cancelled." };
    }

    const daysUntilCheckIn = daysBetween(todayKey(now), booking.checkIn);

    if (daysUntilCheckIn <= 0) {
        return { canCancel: false, refundEligible: false, reason: "Check-in day has arrived, so this booking can no longer be cancelled." };
    }
    if (daysUntilCheckIn >= FREE_CANCELLATION_DAYS) {
        return { canCancel: true, refundEligible: true, reason: "Free cancellation: full refund eligible." };
    }
    return {
        canCancel: true,
        refundEligible: false,
        reason: `Cancelling less than ${FREE_CANCELLATION_DAYS} days before check-in is not refund eligible.`,
    };
}

module.exports = { FREE_CANCELLATION_DAYS, getCancellationInfo };
