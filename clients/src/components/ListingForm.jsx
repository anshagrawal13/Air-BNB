import { useMemo, useState } from "react";
import { AlertCircle } from "lucide-react";
import { useMeta } from "../hooks.js";
import { Loading } from "./States.jsx";

// One form for both "create" and "edit". `listing` is only passed when editing.
// onSubmit receives a FormData that uses the field names the server expects
// (listing[title], listing[image], gallery, ...).
const MAX_GALLERY = 4;
const MAX_MB = 5;
export const NO_CHANGES = "No changes detected. Please modify at least one field before saving.";

const text = (v) => String(v ?? "").replace(/\r\n/g, "\n").trim();
const lower = (v) => text(v).toLowerCase();
const amenityKey = (v) => text(v).split(",").map((a) => a.trim().toLowerCase()).filter(Boolean).sort().join("|");

// The values the form starts with (also used to tell whether an edit changed anything).
function initialFields(listing) {
  return {
    title: listing?.title ?? "",
    description: listing?.description ?? "",
    price: listing?.price ?? "",
    location: listing?.location ?? "",
    state: listing?.state ?? "",
    category: listing?.category ?? "",
    lat: listing?.coordinates?.lat ?? "",
    lng: listing?.coordinates?.lng ?? "",
    maxGuests: listing?.maxGuests ?? 4,
    cleaningFee: listing?.cleaningFee ?? 0,
    amenities: (listing?.amenities ?? []).join(", "),
  };
}

// "15.5440" and 15.544 are the same pin; empty means "no pin".
function sameCoordinate(a, b) {
  const empty = (v) => String(v ?? "").trim() === "";
  if (empty(a) || empty(b)) return empty(a) && empty(b);
  return Number(a) === Number(b);
}

// Same rules as the server (utils/listingChanges.js): spacing, upper/lower case and the order of
// amenities are not changes.
function hasChanges(start, now, { cover, gallery, clearGallery }) {
  if (cover || gallery.length > 0 || clearGallery) return true;
  return (
    text(start.title) !== text(now.title) ||
    text(start.description) !== text(now.description) ||
    text(start.location) !== text(now.location) ||
    lower(start.state) !== lower(now.state) ||
    lower(start.category) !== lower(now.category) ||
    Number(start.price) !== Number(now.price) ||
    Number(start.maxGuests) !== Number(now.maxGuests) ||
    Number(start.cleaningFee) !== Number(now.cleaningFee) ||
    amenityKey(start.amenities) !== amenityKey(now.amenities) ||
    !sameCoordinate(start.lat, now.lat) ||
    !sameCoordinate(start.lng, now.lng)
  );
}

export default function ListingForm({ listing, submitLabel, submitting, onSubmit }) {
  const isEdit = Boolean(listing);
  const meta = useMeta();

  const start = useMemo(() => initialFields(listing), [listing]);
  const [fields, setFields] = useState(start);
  const [cover, setCover] = useState(null);
  const [gallery, setGallery] = useState([]);
  const [clearGallery, setClearGallery] = useState(false);
  const [errors, setErrors] = useState({});
  const [noChanges, setNoChanges] = useState(false);

  const coverPreview = useMemo(() => (cover ? URL.createObjectURL(cover) : null), [cover]);
  const galleryPreviews = useMemo(() => gallery.map((f) => URL.createObjectURL(f)), [gallery]);

  const update = (e) => {
    setFields((f) => ({ ...f, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: undefined }));
    setNoChanges(false);
  };

  // Click a suggestion to add it to (or remove it from) the comma separated amenities.
  function toggleAmenity(name) {
    const current = fields.amenities.split(",").map((a) => a.trim()).filter(Boolean);
    const has = current.some((a) => a.toLowerCase() === name.toLowerCase());
    const next = has ? current.filter((a) => a.toLowerCase() !== name.toLowerCase()) : [...current, name];
    setFields((f) => ({ ...f, amenities: next.join(", ") }));
    setNoChanges(false);
  }
  const hasAmenity = (name) => fields.amenities.split(",").some((a) => a.trim().toLowerCase() === name.toLowerCase());

  function checkImage(file) {
    if (!/^image\/(png|jpe?g)$/.test(file.type)) return "Only PNG and JPG images are allowed.";
    if (file.size > MAX_MB * 1024 * 1024) return `Each image must be smaller than ${MAX_MB} MB.`;
    return null;
  }

  function pickCover(e) {
    const file = e.target.files[0] || null;
    const problem = file && checkImage(file);
    setErrors((er) => ({ ...er, cover: problem || undefined }));
    setCover(problem ? null : file);
    setNoChanges(false);
  }

  function pickGallery(e) {
    const files = Array.from(e.target.files);
    const problem = files.length > MAX_GALLERY ? `You can add at most ${MAX_GALLERY} extra photos.` : files.map(checkImage).find(Boolean);
    setErrors((er) => ({ ...er, gallery: problem || undefined }));
    setGallery(problem ? [] : files);
    setNoChanges(false);
  }

  function validate() {
    const e = {};
    if (!fields.title.trim()) e.title = "Please add a title.";
    if (!fields.description.trim()) e.description = "Please describe the place.";
    if (fields.price === "" || Number(fields.price) < 0 || !Number.isInteger(Number(fields.price))) e.price = "Enter a whole number, 0 or more.";
    if (!fields.location.trim()) e.location = "Please add the city or area.";
    if (!fields.state) e.state = "Please choose the state.";
    if (!fields.category) e.category = "Please choose a property type.";
    const guests = Number(fields.maxGuests);
    if (!Number.isInteger(guests) || guests < 1 || guests > 20) e.maxGuests = "Choose between 1 and 20 guests.";
    const fee = Number(fields.cleaningFee);
    if (fields.cleaningFee === "" || !Number.isInteger(fee) || fee < 0) e.cleaningFee = "Enter a whole number, 0 or more.";

    const lat = String(fields.lat).trim();
    const lng = String(fields.lng).trim();
    if (lat || lng) {
      if (!lat || !lng) e.lat = "Give both latitude and longitude, or leave both empty.";
      else if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) e.lat = "Latitude and longitude must be numbers.";
      else if (Number(lat) < 6 || Number(lat) > 37.5 || Number(lng) < 68 || Number(lng) > 97.5) e.lat = "The map pin must be inside India.";
    }
    if (!isEdit && !cover) e.cover = "Please choose a cover image.";
    return e;
  }

  function handleSubmit(e) {
    e.preventDefault();
    const found = { ...errors, ...validate() };
    // keep file errors found while picking files
    Object.keys(found).forEach((k) => found[k] === undefined && delete found[k]);
    setErrors(found);
    if (Object.keys(found).length) return;

    // Editing without changing anything is not a save.
    if (isEdit && !hasChanges(start, fields, { cover, gallery, clearGallery })) {
      setNoChanges(true);
      return;
    }

    const data = new FormData();
    for (const [key, value] of Object.entries(fields)) data.append(`listing[${key}]`, String(value).trim());
    data.append("listing[country]", "India");
    if (cover) data.append("listing[image]", cover);
    gallery.forEach((file) => data.append("gallery", file));
    if (clearGallery) data.append("listing[clearGallery]", "true");
    onSubmit(data);
  }

  if (meta.loading) return <div className="card card-pad"><Loading label="Loading the form..." /></div>;
  if (meta.error) {
    return (
      <div className="card card-pad">
        <div className="alert alert-danger" role="alert">
          Couldn't load the states and property types: {meta.error.message}{" "}
          <button type="button" className="btn btn-outline btn-sm" onClick={meta.reload}>Try again</button>
        </div>
      </div>
    );
  }

  const err = (name) => errors[name] && <div className="error-text" role="alert">{errors[name]}</div>;
  const cls = (name, base = "input") => `${base}${errors[name] ? " has-error" : ""}`;

  return (
    <form onSubmit={handleSubmit} noValidate className="card card-pad">
      <div className="field">
        <label htmlFor="title">Title</label>
        <input id="title" name="title" className={cls("title")} value={fields.title} onChange={update} placeholder="Add a catchy title" maxLength={100} />
        {err("title")}
      </div>

      <div className="field">
        <label htmlFor="description">Description</label>
        <textarea id="description" name="description" className={cls("description", "textarea")} value={fields.description} onChange={update} maxLength={2000} />
        {err("description")}
      </div>

      <div className="field">
        <label htmlFor="cover">{isEdit ? "Replace cover image (optional)" : "Cover image"}</label>
        {isEdit && listing.image && !coverPreview && (
          <div className="image-preview"><img src={listing.image.url} alt="Current cover" /></div>
        )}
        <input id="cover" type="file" accept="image/png,image/jpeg" className={cls("cover")} onChange={pickCover} />
        {coverPreview && <div className="image-preview"><img src={coverPreview} alt="New cover preview" /></div>}
        <div className="hint">PNG or JPG, up to {MAX_MB} MB.</div>
        {err("cover")}
      </div>

      <div className="field">
        <label htmlFor="gallery">More photos (optional, up to {MAX_GALLERY})</label>
        {isEdit && listing.gallery && listing.gallery.length > 0 && (
          <>
            <div className="image-preview">
              {listing.gallery.map((g) => <img key={g.url} src={g.url} alt="Existing extra photo" style={clearGallery ? { opacity: 0.35 } : undefined} />)}
            </div>
            <label className="checkbox" style={{ margin: "0.5rem 0" }}>
              <input type="checkbox" checked={clearGallery} onChange={(e) => { setClearGallery(e.target.checked); setNoChanges(false); }} />
              Remove the existing extra photos
            </label>
          </>
        )}
        <input id="gallery" type="file" multiple accept="image/png,image/jpeg" className={cls("gallery")} onChange={pickGallery} />
        {galleryPreviews.length > 0 && (
          <div className="image-preview">{galleryPreviews.map((src) => <img key={src} src={src} alt="New photo preview" />)}</div>
        )}
        {err("gallery")}
      </div>

      <div className="form-grid">
        <div className="field">
          <label htmlFor="category">Property type</label>
          <select id="category" name="category" className={cls("category", "select")} value={fields.category} onChange={update}>
            <option value="">Choose a type</option>
            {meta.propertyTypes.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
          {err("category")}
        </div>
        <div className="field">
          <label htmlFor="price">Price per night (₹)</label>
          <input id="price" name="price" type="number" min="0" step="1" className={cls("price")} value={fields.price} onChange={update} placeholder="2500" />
          {err("price")}
        </div>
        <div className="field">
          <label htmlFor="location">City / area</label>
          <input id="location" name="location" className={cls("location")} value={fields.location} onChange={update} placeholder="Calangute" />
          {err("location")}
        </div>
        <div className="field">
          <label htmlFor="state">State / union territory</label>
          <select id="state" name="state" className={cls("state", "select")} value={fields.state} onChange={update}>
            <option value="">Choose a state</option>
            {meta.states.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          {err("state")}
        </div>
        <div className="field">
          <label htmlFor="country">Country</label>
          <input id="country" className="input" value="India" disabled readOnly />
          <div className="hint">WanderLust lists places in India only.</div>
        </div>
        <div className="field">
          <label htmlFor="maxGuests">Maximum guests</label>
          <input id="maxGuests" name="maxGuests" type="number" min="1" max="20" className={cls("maxGuests")} value={fields.maxGuests} onChange={update} />
          {err("maxGuests")}
        </div>
        <div className="field">
          <label htmlFor="cleaningFee">Cleaning fee per stay (₹)</label>
          <input id="cleaningFee" name="cleaningFee" type="number" min="0" step="1" className={cls("cleaningFee")} value={fields.cleaningFee} onChange={update} />
          {err("cleaningFee")}
        </div>
        <div className="field full">
          <span className="label">Map pin (optional)</span>
          <div className="form-grid" style={{ gap: "0 1rem" }}>
            <input name="lat" aria-label="Latitude" inputMode="decimal" className={cls("lat")} value={fields.lat} onChange={update} placeholder="Latitude, e.g. 15.5440" />
            <input name="lng" aria-label="Longitude" inputMode="decimal" className={cls("lat")} value={fields.lng} onChange={update} placeholder="Longitude, e.g. 73.7550" />
          </div>
          <div className="hint">Shown on a map on your listing. An approximate spot is fine; the exact address stays private. Leave empty for no map.</div>
          {err("lat")}
        </div>
        <div className="field full">
          <label htmlFor="amenities">Amenities</label>
          <input id="amenities" name="amenities" className="input" value={fields.amenities} onChange={update} placeholder="Wifi, Kitchen, Pool, Free parking" />
          <div className="amenity-picks" style={{ marginTop: "0.5rem" }}>
            {meta.amenities.map((name) => (
              <button key={name} type="button" className={`pick${hasAmenity(name) ? " on" : ""}`} aria-pressed={hasAmenity(name)} onClick={() => toggleAmenity(name)}>
                {name}
              </button>
            ))}
          </div>
          <div className="hint">Click to add, or type your own separated by commas.</div>
        </div>
      </div>

      {noChanges && (
        <div className="alert alert-warning" role="alert" style={{ marginBottom: "1rem" }}>
          <AlertCircle size={16} style={{ verticalAlign: "-3px" }} /> {NO_CHANGES}
        </div>
      )}

      <button type="submit" className="btn btn-primary" disabled={submitting}>
        {submitting ? "Saving..." : submitLabel}
      </button>
    </form>
  );
}
