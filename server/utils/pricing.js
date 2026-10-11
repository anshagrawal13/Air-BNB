// Booking price calculation. This runs ONLY on the server: the browser can show a
// preview, but the numbers stored in the database always come from here.
//
// Money is kept as WHOLE RUPEES (integers) so there are no floating-point rounding errors.

const CURRENCY = "INR";
const SERVICE_FEE_PERCENT = 10; // platform service fee, charged on the nightly subtotal

function calculatePrice({ pricePerNight, nights, cleaningFee = 0 }) {
    const rate = Math.round(Number(pricePerNight) || 0); // rupees per night, whole number
    const cleaning = Math.round(Number(cleaningFee) || 0);

    const subtotal = rate * nights;
    const serviceFee = Math.round((subtotal * SERVICE_FEE_PERCENT) / 100);
    const total = subtotal + cleaning + serviceFee;

    return {
        currency: CURRENCY,
        pricePerNight: rate,
        nights,
        subtotal,
        cleaningFee: cleaning,
        serviceFee,
        total,
    };
}

module.exports = { CURRENCY, SERVICE_FEE_PERCENT, calculatePrice };
