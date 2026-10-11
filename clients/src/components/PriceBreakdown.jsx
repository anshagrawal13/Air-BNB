import { formatMoney } from "../utils.js";

// The itemised price. Works for a live quote and for a saved booking, because both
// have the same fields (pricePerNight, nights, subtotal, cleaningFee, serviceFee, total).
export default function PriceBreakdown({ price, serviceFeePercent }) {
  return (
    <ul className="breakdown" aria-label="Price breakdown">
      <li>
        <span>
          {formatMoney(price.pricePerNight)} &times; {price.nights} night{price.nights > 1 ? "s" : ""}
        </span>
        <span>{formatMoney(price.subtotal)}</span>
      </li>
      {price.cleaningFee > 0 && (
        <li>
          <span>Cleaning fee</span>
          <span>{formatMoney(price.cleaningFee)}</span>
        </li>
      )}
      <li>
        <span>Service fee{serviceFeePercent ? ` (${serviceFeePercent}%)` : ""}</span>
        <span>{formatMoney(price.serviceFee)}</span>
      </li>
      <li className="total">
        <span>Total (INR)</span>
        <span>{formatMoney(price.total)}</span>
      </li>
    </ul>
  );
}
