// Sample listings for the demo. Every one is in India.
//
// - `seedId` is what makes seeding repeatable: running the seed again updates these listings
//   instead of creating duplicates, and never touches listings that people created themselves.
// - `coordinates` are approximate (neighbourhood / city level) map pins, not exact addresses.
// - `imageQueries` are search phrases. The seed script looks them up on Wikimedia Commons and stores
//   the photo URLs it finds (destination photos, not photos of these made-up stays). If a lookup
//   fails (offline), a neutral placeholder is stored instead. Replace them with your own photos any time.
// - Hosts, stays and prices are fictional sample data. There are no reviews or ratings here on purpose:
//   those only exist when real users write them.

const data = [
  // ---------------------------------------------------------------- Delhi NCR
  {
    seedId: "delhi-1", title: "Bright Studio near Connaught Place", category: "apartment",
    description: "A compact, well-lit studio a short walk from the Rajiv Chowk metro station. Good for business trips and short city breaks, with a work desk, fast wifi and a small kitchenette.",
    location: "Connaught Place", state: "Delhi", price: 3200, maxGuests: 2, cleaningFee: 300,
    amenities: ["Wifi", "Air conditioning", "Kitchen", "Workspace", "Hot water", "Power backup"],
    coordinates: { lat: 28.6315, lng: 77.2167 }, imageQueries: ["India Gate New Delhi", "Connaught Place Delhi"],
  },
  {
    seedId: "delhi-2", title: "Backpacker Dorm Bed in Paharganj", category: "budget",
    description: "A simple, clean dormitory bed for solo travellers near the New Delhi railway station. Lockers, shared bathrooms with hot water and a rooftop common area to meet other travellers.",
    location: "Paharganj", state: "Delhi", price: 600, maxGuests: 1, cleaningFee: 0,
    amenities: ["Wifi", "Hot water", "Air conditioning", "Power backup"],
    coordinates: { lat: 28.6448, lng: 77.2132 }, imageQueries: ["Humayun's Tomb Delhi", "Old Delhi street"],
  },
  {
    seedId: "noida-1", title: "2BHK Apartment in Noida Sector 62", category: "apartment",
    description: "A comfortable two-bedroom apartment close to the metro and the IT offices of Sector 62. Fully equipped kitchen, a washing machine and covered parking make longer stays easy.",
    location: "Sector 62, Noida", state: "Uttar Pradesh", price: 2800, maxGuests: 4, cleaningFee: 400,
    amenities: ["Wifi", "Air conditioning", "Kitchen", "Washing machine", "Free parking", "Workspace", "TV"],
    coordinates: { lat: 28.6208, lng: 77.3639 }, imageQueries: ["Noida skyline", "Noida Delhi expressway"],
  },

  // ---------------------------------------------------------------- Rajasthan
  {
    seedId: "jaipur-1", title: "Heritage Haveli Room in the Pink City", category: "premium",
    description: "A spacious room in a restored haveli in the old city, with carved wooden doors, a courtyard breakfast and a terrace view of the city's rooftops. Walking distance to the bazaars and the City Palace.",
    location: "Old City, Jaipur", state: "Rajasthan", price: 6500, maxGuests: 3, cleaningFee: 500,
    amenities: ["Wifi", "Air conditioning", "Breakfast included", "Balcony", "Hot water", "Power backup"],
    coordinates: { lat: 26.9239, lng: 75.8267 }, imageQueries: ["Hawa Mahal Jaipur", "City Palace Jaipur"],
  },
  {
    seedId: "jaipur-2", title: "Family Home with Garden in Malviya Nagar", category: "family",
    description: "A three-bedroom family home with a lawn, a quiet street and parking for two cars. A good base for a family trip to Amer Fort, Nahargarh and the city's food streets.",
    location: "Malviya Nagar, Jaipur", state: "Rajasthan", price: 4800, maxGuests: 6, cleaningFee: 600,
    amenities: ["Wifi", "Air conditioning", "Kitchen", "Garden", "Free parking", "TV", "Power backup"],
    coordinates: { lat: 26.8545, lng: 75.8082 }, imageQueries: ["Amber Fort Jaipur", "Nahargarh Fort Jaipur"],
  },
  {
    seedId: "udaipur-1", title: "Lake-view Room above Lake Pichola", category: "premium",
    description: "A calm room on the upper floor of a small guesthouse with a view across Lake Pichola to the City Palace. Sunset from the rooftop is the highlight; breakfast is served on the terrace.",
    location: "Lal Ghat, Udaipur", state: "Rajasthan", price: 7200, maxGuests: 2, cleaningFee: 400,
    amenities: ["Wifi", "Air conditioning", "Breakfast included", "Balcony", "Hot water"],
    coordinates: { lat: 24.5775, lng: 73.6805 }, imageQueries: ["Lake Pichola Udaipur", "City Palace Udaipur"],
  },

  // ---------------------------------------------------------------- Goa
  {
    seedId: "goa-1", title: "Beach Cottage a Short Walk from Calangute", category: "beach",
    description: "A tiled-roof cottage in a quiet lane, about ten minutes on foot from Calangute beach. Outdoor seating, a small garden and room for scooters. Cafes and shacks are close by.",
    location: "Calangute", state: "Goa", price: 4200, maxGuests: 4, cleaningFee: 500,
    amenities: ["Wifi", "Air conditioning", "Garden", "Free parking", "Hot water", "Power backup"],
    coordinates: { lat: 15.5440, lng: 73.7550 }, imageQueries: ["Calangute Beach Goa", "Goa beach sunset"],
  },
  {
    seedId: "goa-2", title: "Pool Villa in Assagao", category: "villa",
    description: "A three-bedroom villa with a private pool in the green village of Assagao. Open-plan living area, a fully equipped kitchen and a caretaker on call for the length of your stay.",
    location: "Assagao", state: "Goa", price: 14500, maxGuests: 6, cleaningFee: 1500,
    amenities: ["Wifi", "Air conditioning", "Pool", "Kitchen", "Garden", "Free parking", "Power backup", "TV"],
    coordinates: { lat: 15.5983, lng: 73.7667 }, imageQueries: ["Goa villa pool", "Assagao Goa"],
  },
  {
    seedId: "goa-3", title: "Beach Hut Stay at Palolem", category: "beach",
    description: "A simple bamboo-and-wood hut a few steps from the sand in South Goa. Fan-cooled, with a hammock on the porch. Best for travellers who want the beach right outside.",
    location: "Palolem", state: "Goa", price: 2500, maxGuests: 2, cleaningFee: 200,
    amenities: ["Wifi", "Hot water", "Beach access", "Power backup"],
    coordinates: { lat: 15.0100, lng: 74.0232 }, imageQueries: ["Palolem Beach Goa", "Palolem beach huts"],
  },

  // ---------------------------------------------------------------- Himachal & Uttarakhand
  {
    seedId: "manali-1", title: "Wooden Cabin with Valley View", category: "cabin",
    description: "A warm wooden cabin on the hillside above Old Manali, with a fireplace, a balcony facing the Beas valley and apple trees around. Roads can be icy in winter, so the host will advise on the best way up.",
    location: "Old Manali", state: "Himachal Pradesh", price: 5400, maxGuests: 4, cleaningFee: 500,
    amenities: ["Wifi", "Heater", "Balcony", "Kitchen", "Hot water", "Free parking", "Power backup"],
    coordinates: { lat: 32.2530, lng: 77.1770 }, imageQueries: ["Manali Himachal Pradesh", "Solang Valley Manali"],
  },
  {
    seedId: "shimla-1", title: "Colonial-style Home on the Ridge", category: "family",
    description: "A pre-war style home with large windows, a sunroom and views of the pine-covered slopes. A short drive from the Mall Road. Heating is provided in every room for the cold months.",
    location: "Summer Hill, Shimla", state: "Himachal Pradesh", price: 5800, maxGuests: 6, cleaningFee: 700,
    amenities: ["Wifi", "Heater", "Kitchen", "Garden", "Free parking", "TV", "Hot water"],
    coordinates: { lat: 31.1048, lng: 77.1734 }, imageQueries: ["Shimla Ridge", "Shimla Himachal Pradesh view"],
  },
  {
    seedId: "rishikesh-1", title: "Riverside Yoga Retreat Room", category: "budget",
    description: "A plain, quiet room in a small retreat above the Ganga, a short walk from Laxman Jhula. Morning yoga can be arranged with a local teacher at extra cost. Vegetarian food only on the property.",
    location: "Tapovan, Rishikesh", state: "Uttarakhand", price: 1800, maxGuests: 2, cleaningFee: 150,
    amenities: ["Wifi", "Hot water", "Balcony", "Garden", "Power backup"],
    coordinates: { lat: 30.1290, lng: 78.3260 }, imageQueries: ["Laxman Jhula Rishikesh", "Ganges Rishikesh"],
  },

  // ---------------------------------------------------------------- Maharashtra
  {
    seedId: "mumbai-1", title: "Sea-facing 1BHK in Bandra West", category: "apartment",
    description: "A tidy one-bedroom apartment a few minutes from Carter Road promenade, with a partial sea view from the balcony. Lots of cafes nearby; the Bandra station is a short rickshaw ride.",
    location: "Bandra West, Mumbai", state: "Maharashtra", price: 7800, maxGuests: 3, cleaningFee: 600,
    amenities: ["Wifi", "Air conditioning", "Balcony", "Kitchen", "Washing machine", "TV", "Power backup"],
    coordinates: { lat: 19.0596, lng: 72.8295 }, imageQueries: ["Gateway of India Mumbai", "Marine Drive Mumbai"],
  },
  {
    seedId: "pune-1", title: "Garden Apartment in Koregaon Park", category: "apartment",
    description: "A ground-floor two-bedroom apartment with its own small garden, on a tree-lined street. Restaurants and the riverside are within walking distance. Good for longer, work-from-anywhere stays.",
    location: "Koregaon Park, Pune", state: "Maharashtra", price: 4200, maxGuests: 4, cleaningFee: 500,
    amenities: ["Wifi", "Air conditioning", "Kitchen", "Garden", "Workspace", "Washing machine", "Free parking"],
    coordinates: { lat: 18.5362, lng: 73.8940 }, imageQueries: ["Shaniwar Wada Pune", "Pune city view"],
  },

  // ---------------------------------------------------------------- South India
  {
    seedId: "bengaluru-1", title: "Modern Flat in Indiranagar", category: "apartment",
    description: "A modern two-bedroom flat in a lively neighbourhood of cafes and breweries. Fibre internet, a proper desk setup and a quiet bedroom make it easy to work as well as explore.",
    location: "Indiranagar, Bengaluru", state: "Karnataka", price: 4500, maxGuests: 4, cleaningFee: 500,
    amenities: ["Wifi", "Air conditioning", "Workspace", "Kitchen", "Washing machine", "Power backup", "TV"],
    coordinates: { lat: 12.9784, lng: 77.6408 }, imageQueries: ["Vidhana Soudha Bengaluru", "Lalbagh Bengaluru"],
  },
  {
    seedId: "hyderabad-1", title: "Comfortable Room near Banjara Hills", category: "budget",
    description: "A private room with a bathroom in a family-run home, close to the main roads of Banjara Hills. Simple, clean and good value for a short business or sightseeing trip to Charminar and Golconda.",
    location: "Banjara Hills, Hyderabad", state: "Telangana", price: 1900, maxGuests: 2, cleaningFee: 150,
    amenities: ["Wifi", "Air conditioning", "Hot water", "Breakfast included", "Power backup"],
    coordinates: { lat: 17.4156, lng: 78.4347 }, imageQueries: ["Charminar Hyderabad", "Golconda Fort Hyderabad"],
  },
  {
    seedId: "munnar-1", title: "Tea Estate Bungalow in Munnar", category: "villa",
    description: "A two-bedroom bungalow set among tea plantations, with a veranda made for morning mist and hot tea. The nearest town is a short drive, and the host can arrange local walks.",
    location: "Chithirapuram, Munnar", state: "Kerala", price: 6800, maxGuests: 5, cleaningFee: 700,
    amenities: ["Wifi", "Heater", "Kitchen", "Garden", "Free parking", "Hot water", "Power backup"],
    coordinates: { lat: 10.0050, lng: 77.0780 }, imageQueries: ["Munnar tea plantation", "Munnar Kerala"],
  },
  {
    seedId: "alleppey-1", title: "Backwater Homestay in Alappuzha", category: "family",
    description: "A family-run homestay on a quiet canal, with home-cooked Kerala meals available and canoe rides at sunset. Rooms are simple and airy; the host helps with houseboat and boat-ride bookings.",
    location: "Alappuzha", state: "Kerala", price: 3600, maxGuests: 4, cleaningFee: 300,
    amenities: ["Wifi", "Air conditioning", "Breakfast included", "Garden", "Hot water", "Power backup"],
    coordinates: { lat: 9.4981, lng: 76.3388 }, imageQueries: ["Alappuzha backwaters Kerala", "Kerala houseboat backwaters"],
  },

  // ---------------------------------------------------------------- Heritage & East
  {
    seedId: "varanasi-1", title: "Ghat-side Room in Varanasi", category: "budget",
    description: "A modest room in an old building near the ghats, reached through narrow lanes on foot. A rooftop for sunrise over the Ganga. Expect the lanes to be busy and noisy at festival times.",
    location: "Assi Ghat, Varanasi", state: "Uttar Pradesh", price: 1500, maxGuests: 2, cleaningFee: 100,
    amenities: ["Wifi", "Hot water", "Air conditioning", "Balcony", "Power backup"],
    coordinates: { lat: 25.2880, lng: 83.0060 }, imageQueries: ["Varanasi ghats Ganges", "Assi Ghat Varanasi"],
  },
  {
    seedId: "agra-1", title: "Courtyard Room, 10 Minutes from the Taj Mahal", category: "premium",
    description: "A comfortable room in a small hotel-style home with a courtyard garden, a short ride from the Taj Mahal and Agra Fort. Breakfast is included, and the host can help with early-morning entry timings.",
    location: "Taj Ganj, Agra", state: "Uttar Pradesh", price: 5200, maxGuests: 3, cleaningFee: 400,
    amenities: ["Wifi", "Air conditioning", "Breakfast included", "Garden", "Hot water", "Power backup"],
    coordinates: { lat: 27.1650, lng: 78.0420 }, imageQueries: ["Taj Mahal Agra", "Agra Fort"],
  },
  {
    seedId: "darjeeling-1", title: "Hillside Cottage with Kanchenjunga Views", category: "cabin",
    description: "A cosy cottage near the tea gardens, with a sunroom that looks toward Kanchenjunga on clear mornings. A heater in each room, a small kitchen, and the toy-train station is within a short drive.",
    location: "Happy Valley, Darjeeling", state: "West Bengal", price: 4600, maxGuests: 4, cleaningFee: 500,
    amenities: ["Wifi", "Heater", "Kitchen", "Balcony", "Hot water", "Mountain view", "Power backup"],
    coordinates: { lat: 27.0410, lng: 88.2663 }, imageQueries: ["Darjeeling tea garden", "Kanchenjunga Darjeeling"],
  },
];

module.exports = { data };
