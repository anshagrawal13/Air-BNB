// Decides whether an edit actually changes anything. Used by PATCH /api/listings/:id so an
// unchanged form is rejected (the React form also checks, but the server never trusts the browser).

const text = (value) => String(value ?? "").replace(/\r\n/g, "\n").trim();
const lower = (value) => text(value).toLowerCase();
const sortedLower = (list) => (list || []).map(lower).sort();

// `listing` is the saved document, `next` the validated values from the form
// (already trimmed/converted by Joi). Returns the names of the fields that differ.
function changedFields(listing, next, { newFiles = false, clearGallery = false } = {}) {
    const changed = [];

    const same = (name, a, b) => {
        if (a !== b) changed.push(name);
    };

    same("title", text(listing.title), text(next.title));
    same("description", text(listing.description), text(next.description));
    same("location", text(listing.location), text(next.location));
    same("state", lower(listing.state), lower(next.state));
    same("country", lower(listing.country), lower(next.country));
    same("category", lower(listing.category), lower(next.category));
    same("price", Number(listing.price), Number(next.price));
    // Older listings were saved without these two fields; the schema defaults apply to them.
    same("maxGuests", Number(listing.maxGuests ?? 4), Number(next.maxGuests ?? listing.maxGuests ?? 4));
    same("cleaningFee", Number(listing.cleaningFee ?? 0), Number(next.cleaningFee ?? listing.cleaningFee ?? 0));

    if (next.amenities !== undefined) {
        same("amenities", sortedLower(listing.amenities).join("|"), sortedLower(next.amenitiesList).join("|"));
    }

    const oldLat = listing.coordinates && listing.coordinates.lat != null ? Number(listing.coordinates.lat) : null;
    const oldLng = listing.coordinates && listing.coordinates.lng != null ? Number(listing.coordinates.lng) : null;
    const newLat = next.coordinates ? next.coordinates.lat : null;
    const newLng = next.coordinates ? next.coordinates.lng : null;
    same("coordinates", `${oldLat}|${oldLng}`, `${newLat}|${newLng}`);

    if (newFiles) changed.push("images");
    if (clearGallery && (listing.gallery || []).length > 0) changed.push("gallery");

    return changed;
}

module.exports = { changedFields };
