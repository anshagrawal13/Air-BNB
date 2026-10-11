import { memo } from "react";
import { Link } from "react-router-dom";
import { RatingBadge } from "./Stars.jsx";
import SafeImage from "./SafeImage.jsx";
import { PROPERTY_LABELS, formatMoney, placeLabel } from "../utils.js";

// One property in the grid. `showTax` adds the "+18% GST" note (the old "display total after taxes" switch).
function ListingCard({ listing, showTax }) {
  return (
    <Link to={`/listings/${listing._id}`} className="listing-card">
      <div className="thumb">
        <SafeImage src={listing.image && listing.image.url} alt={listing.title} loading="lazy" />
        {PROPERTY_LABELS[listing.category] && <span className="tag">{PROPERTY_LABELS[listing.category]}</span>}
      </div>
      <div className="meta">
        <div className="title-row">
          <h3 title={listing.title}>{listing.title}</h3>
          <RatingBadge average={listing.ratingAvg} />
        </div>
        <div className="where">{placeLabel(listing)}</div>
        <div className="price">
          <strong>{formatMoney(listing.price)}</strong> <span className="muted">/ night</span>
          {showTax && <span className="tax-note"> &nbsp;+18% GST</span>}
        </div>
      </div>
    </Link>
  );
}

export default memo(ListingCard);
