import { ExternalLink, MapPin } from "lucide-react";
import { placeLabel } from "../utils.js";

// Where the place is. Uses the listing's own coordinates (an OpenStreetMap embed, no extra package).
// With no coordinates it shows the place name and a link that searches for it; nothing is guessed.
export default function ListingMap({ listing }) {
  const pin = listing.coordinates;
  const hasPin = pin && Number.isFinite(pin.lat) && Number.isFinite(pin.lng);
  const place = placeLabel(listing);

  if (!hasPin) {
    const search = `https://www.openstreetmap.org/search?query=${encodeURIComponent(`${place}, India`)}`;
    return (
      <div className="map-fallback">
        <MapPin size={22} aria-hidden="true" />
        <div>
          <strong>{place}</strong>
          <p className="small muted" style={{ margin: "0.15rem 0 0.5rem" }}>
            The host hasn't added a map pin for this place, so no map is shown.
          </p>
          <a className="btn btn-outline btn-sm" href={search} target="_blank" rel="noopener noreferrer">
            Search this area on OpenStreetMap <ExternalLink size={14} />
          </a>
        </div>
      </div>
    );
  }

  const span = 0.02; // about 2 km each way: shows the area, not a doorstep
  const bbox = [pin.lng - span, pin.lat - span, pin.lng + span, pin.lat + span].join(",");
  const embed = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${pin.lat},${pin.lng}`;
  const big = `https://www.openstreetmap.org/?mlat=${pin.lat}&mlon=${pin.lng}#map=15/${pin.lat}/${pin.lng}`;

  return (
    <div>
      <p className="map-place"><MapPin size={16} aria-hidden="true" /> <strong>{place}</strong></p>
      <div className="map-frame">
        <iframe title={`Map showing ${place}`} src={embed} loading="lazy" referrerPolicy="no-referrer" />
      </div>
      <p className="hint">
        Approximate area. The host shares the exact address after you book.{" "}
        <a href={big} target="_blank" rel="noopener noreferrer">Open larger map</a>
      </p>
    </div>
  );
}
