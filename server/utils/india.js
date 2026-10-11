// Reference data for the India-only platform. This is the single source of truth:
// the validators, the search filters and (through GET /api/listings/meta) the React forms all use it.

// 28 states + 8 union territories
const STATES = [
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana",
    "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
    "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana",
    "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
    // union territories
    "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi",
    "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
];

// Used for the search box suggestions.
const POPULAR_PLACES = [
    "Delhi", "Noida", "Jaipur", "Udaipur", "Goa", "Manali", "Shimla", "Rishikesh", "Mumbai", "Pune",
    "Bengaluru", "Hyderabad", "Munnar", "Alleppey", "Kochi", "Varanasi", "Agra", "Darjeeling",
];

const PROPERTY_TYPES = [
    { value: "budget", label: "Budget & hostels" },
    { value: "apartment", label: "Apartments" },
    { value: "family", label: "Family homes" },
    { value: "villa", label: "Villas" },
    { value: "cabin", label: "Mountain cabins" },
    { value: "beach", label: "Beach stays" },
    { value: "premium", label: "Premium" },
];

// Offered as filters and as suggestions in the listing form (hosts can still type their own).
const AMENITIES = [
    "Wifi", "Air conditioning", "Kitchen", "Free parking", "Pool", "Hot water", "Breakfast included",
    "Power backup", "Balcony", "Garden", "Workspace", "TV", "Heater", "Washing machine", "Mountain view", "Beach access",
];

// A rough box around India (including the islands). It only exists to reject obviously wrong
// coordinates such as a pin in Paris; it is not a border.
const INDIA_BOUNDS = { latMin: 6, latMax: 37.5, lngMin: 68, lngMax: 97.5 };

const stateByLowerCase = new Map(STATES.map((s) => [s.toLowerCase(), s]));

// "goa" -> "Goa", "Narnia" -> null
function normalizeState(value) {
    return stateByLowerCase.get(String(value || "").trim().toLowerCase()) || null;
}

function isIndia(value) {
    return String(value || "").trim().toLowerCase() === "india";
}

function inIndiaBounds(lat, lng) {
    return lat >= INDIA_BOUNDS.latMin && lat <= INDIA_BOUNDS.latMax && lng >= INDIA_BOUNDS.lngMin && lng <= INDIA_BOUNDS.lngMax;
}

module.exports = {
    STATES,
    POPULAR_PLACES,
    PROPERTY_TYPES,
    PROPERTY_TYPE_VALUES: PROPERTY_TYPES.map((t) => t.value),
    AMENITIES,
    INDIA_BOUNDS,
    normalizeState,
    isIndia,
    inIndiaBounds,
};
