/**
 * Business details. VALUES MARKED "PLACEHOLDER" ARE NOT REAL: replace them
 * before launch (see OWNER_DECISIONS.md). They are here so every page works
 * in demo mode.
 */
export const site = {
  name: "Goodlicious",
  tagline: "Nigerian kitchen · Delivery & event catering",
  city: "Port Harcourt",
  cityShort: "PH",
  state: "Rivers State",

  // PLACEHOLDER contact details.
  phone: "+234 800 000 0000",
  phoneHref: "tel:+2348000000000",
  whatsapp: "2348000000000",
  email: "hello@goodlicious.example",
  hours: "Mon – Sat, 8am – 9pm · Sun, 12pm – 8pm",

  // PLACEHOLDER kitchen location (GRA, Port Harcourt). Used to work out delivery
  // fees and distance. Put the real kitchen address and coordinates here.
  kitchen: {
    label: "Goodlicious Kitchen, GRA",
    area: "GRA",
    address: "Olu Obasanjo Road, GRA, Port Harcourt",
    lat: 4.8122,
    lng: 7.0028,
  },

  // Delivery pricing in kobo (₦1 = 100 kobo). Demo values: set your own.
  delivery: {
    baseKobo: 80000, // ₦800
    perKmKobo: 15000, // ₦150 per km
    minKobo: 100000, // ₦1,000
    maxKobo: 600000, // ₦6,000
    maxKm: 30,
    serviceFeeKobo: 20000, // ₦200 per order
    freeOverKobo: null as number | null,
  },

  // Rough kitchen-to-door estimate in minutes.
  prepMinutes: 25,

  catering: {
    minGuests: 20,
    maxGuests: 2000,
    leadTimeDays: 5,
    depositPercent: 50,
    quoteValidityDays: 7,
  },

  social: {
    instagram: "https://instagram.com/",
    tiktok: "https://tiktok.com/",
    x: "https://x.com/",
  },
} as const;

export const NIGERIA_BBOX = { minLon: 2.67, minLat: 4.27, maxLon: 14.68, maxLat: 13.89 };
