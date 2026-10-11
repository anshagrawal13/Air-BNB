// Unit tests for the booking rules (dates, pricing, cancellation). No database needed.
//   cd server && npm test
const test = require("node:test");
const assert = require("node:assert/strict");

process.env.APP_TIMEZONE = "Asia/Kolkata";

const { parseDay, addDays, daysBetween, listNights, validateStay, todayKey, MAX_NIGHTS } = require("../utils/dates.js");
const { calculatePrice } = require("../utils/pricing.js");
const { getCancellationInfo } = require("../utils/cancellation.js");

const NOW = new Date("2026-12-10T06:00:00Z"); // 11:30 in Kolkata, so "today" is 2026-12-10

test("parseDay accepts real dates and rejects bad ones", () => {
    assert.ok(parseDay("2026-12-25"));
    assert.equal(parseDay("2026-02-31"), null); // not a real date
    assert.equal(parseDay("25-12-2026"), null);
    assert.equal(parseDay("2026-13-01"), null);
    assert.equal(parseDay(20261225), null);
    assert.equal(parseDay(undefined), null);
});

test("addDays and daysBetween work across month and leap-year boundaries", () => {
    assert.equal(addDays("2026-12-30", 3), "2027-01-02");
    assert.equal(addDays("2028-02-28", 1), "2028-02-29");
    assert.equal(daysBetween("2026-12-25", "2026-12-28"), 3);
});

test("todayKey uses the app timezone, not UTC", () => {
    // 20:00 UTC on the 10th is already 01:30 on the 11th in Kolkata
    assert.equal(todayKey(new Date("2026-12-10T20:00:00Z")), "2026-12-11");
});

test("check-in is inclusive and check-out is exclusive", () => {
    assert.deepEqual(listNights("2026-12-25", "2026-12-28"), ["2026-12-25", "2026-12-26", "2026-12-27"]);
    // Back-to-back stays share a day but never share a night
    const a = listNights("2026-12-25", "2026-12-28");
    const b = listNights("2026-12-28", "2026-12-30");
    assert.equal(a.filter((n) => b.includes(n)).length, 0);
});

test("validateStay catches past dates, bad order and too-long stays", () => {
    assert.equal(validateStay("2026-12-10", "2026-12-12", NOW), null); // today is allowed
    assert.match(validateStay("2026-12-09", "2026-12-12", NOW), /past/);
    assert.match(validateStay("2026-12-14", "2026-12-14", NOW), /after check-in/);
    assert.match(validateStay("2026-12-14", "2026-12-12", NOW), /after check-in/);
    assert.match(validateStay("nope", "2026-12-12", NOW), /valid/);
    assert.match(validateStay("2026-12-12", addDays("2026-12-12", MAX_NIGHTS + 1), NOW), /at most/);
    assert.equal(validateStay("2026-12-12", addDays("2026-12-12", MAX_NIGHTS), NOW), null);
});

test("pricing uses whole rupees and adds up", () => {
    const p = calculatePrice({ pricePerNight: 1500, nights: 3, cleaningFee: 500 });
    assert.equal(p.subtotal, 4500);
    assert.equal(p.serviceFee, 450); // 10% of the subtotal
    assert.equal(p.cleaningFee, 500);
    assert.equal(p.total, 4500 + 450 + 500);
    assert.equal(p.currency, "INR");
    for (const v of [p.subtotal, p.serviceFee, p.cleaningFee, p.total]) assert.ok(Number.isInteger(v));
});

test("pricing rounds the service fee to a whole rupee", () => {
    const p = calculatePrice({ pricePerNight: 999, nights: 1 }); // 10% = 99.9
    assert.equal(p.serviceFee, 100);
    assert.equal(p.total, 999 + 100);
});

test("pricing ignores missing or junk input safely", () => {
    const p = calculatePrice({ pricePerNight: undefined, nights: 2 });
    assert.equal(p.total, 0);
});

test("cancellation: free, late, and not allowed", () => {
    const base = { status: "confirmed" };
    // 2+ days before check-in: free
    assert.deepEqual(
        (({ canCancel, refundEligible }) => ({ canCancel, refundEligible }))(getCancellationInfo({ ...base, checkIn: "2026-12-12" }, NOW)),
        { canCancel: true, refundEligible: true }
    );
    // 1 day before: allowed but not refund eligible
    assert.deepEqual(
        (({ canCancel, refundEligible }) => ({ canCancel, refundEligible }))(getCancellationInfo({ ...base, checkIn: "2026-12-11" }, NOW)),
        { canCancel: true, refundEligible: false }
    );
    // check-in day itself and the past: not allowed
    assert.equal(getCancellationInfo({ ...base, checkIn: "2026-12-10" }, NOW).canCancel, false);
    assert.equal(getCancellationInfo({ ...base, checkIn: "2026-12-01" }, NOW).canCancel, false);
    // already cancelled
    assert.equal(getCancellationInfo({ status: "cancelled", checkIn: "2027-01-01" }, NOW).canCancel, false);
});
