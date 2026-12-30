// Hand-written notes for individual projects, keyed by slug. Everything here
// was read off the finished site itself — no results or numbers are claimed.
// Projects without an entry simply show their dashboard description.

export type Shot = { src: string; kind: "desktop" | "mobile"; alt: string };

export type CaseStudy = {
  /** One line for the doorways and the portfolio grid. */
  summary: string;
  design?: string[];
  features?: string[];
  shots?: Shot[];
};

const shot = (slug: string, name: "mobile" | "home" | "inside" | "more", alt: string): Shot => ({
  src: `/projects/shots/${slug}-${name}.webp`,
  kind: name === "mobile" ? "mobile" : "desktop",
  alt,
});

const TOMA = "toma-restaurant-restaurant-website";
const FASHION = "fashion-store-e-commerce-website";
const SAHEL = "safe-sahel-luxury-property-rental-platform";
const SKINCARE = "skincare-e-commerce-website";
const PERFUME = "luxury-perfume-e-commerce-website";
const COACH = "online-coaching-coaching-platform";
const FRUIT = "dried-fruits-e-commerce-website";
const DEV = "personal-portfolio-developer-portfolio";

export const CASE_STUDIES: Record<string, CaseStudy> = {
  [TOMA]: {
    summary: "An Egyptian koshary restaurant with a website as loud as its food.",
    design: [
      "Hand-drawn Arabic lettering carries the headlines",
      "The order appears as a printed receipt beside the bowl",
      "Aubergine, lime and orange taken from the packaging",
    ],
    features: ["Arabic and English", "Menu with prices", "Branch finder by city", "Order button on every screen"],
    shots: [
      shot(TOMA, "inside", "Toma website: the crispy onion page in brown and orange"),
      shot(TOMA, "mobile", "Toma website on a phone"),
      shot(TOMA, "more", "Toma website: map for finding the nearest branch"),
    ],
  },
  [FASHION]: {
    summary: "A Cairo clothing label where every outfit can be bought as a complete look.",
    design: [
      "Oversized brand letters that sit behind and in front of the model",
      "Condensed black type against a loose italic",
      "A seven-look lookbook that moves like a film strip",
    ],
    features: ["Shop with category filters", "Shop the full look", "Search and bag", "Cash on delivery and free-delivery threshold"],
    shots: [
      shot(FASHION, "inside", "Ashe website: the third look in the lookbook with its pieces listed"),
      shot(FASHION, "mobile", "Ashe website on a phone"),
      shot(FASHION, "more", "Ashe website: the shop page with filters"),
    ],
  },
  [SAHEL]: {
    summary: "Book chalets and villas on Egypt's North Coast directly from their owners.",
    design: [
      "Opens on the coast from above, with the search bar floating over the water",
      "Listings lead with large photography",
      "Badges make verified owners easy to spot",
    ],
    features: [
      "Search by place, dates and guests",
      "Browse by location or type of stay",
      "Owner accounts and property listings",
      "Saved favourites and bookings",
      "Arabic and English",
    ],
    shots: [
      shot(SAHEL, "inside", "Safe Sahel website: stays grouped by location"),
      shot(SAHEL, "mobile", "Safe Sahel website on a phone, with the booking search"),
    ],
  },
  [SKINCARE]: {
    summary: "An online store for beauty boxes, makeup and skincare.",
    design: [
      "Product cards pinned like photos around a gift box",
      "One pink palette across the whole store",
      "Handwritten accents between plain, readable type",
    ],
    features: ["Shop by category", "Wishlist and customer accounts", "Shipping and returns pages"],
    shots: [
      shot(SKINCARE, "home", "Tuana store: the current homepage"),
      shot(SKINCARE, "mobile", "Tuana store on a phone"),
      shot(SKINCARE, "more", "Tuana store: new products grid"),
    ],
  },
  [PERFUME]: {
    summary: "A perfume store that gives each bottle the space of a gallery piece.",
    design: ["A blush archway frames the hero bottle", "Light serif headlines with a pink italic", "Generous empty space around every product"],
    features: ["Product collection and detail pages", "Shopping bag", "Seasonal sale banner"],
    shots: [
      shot(PERFUME, "inside", "Perfume store: best-selling scents"),
      shot(PERFUME, "mobile", "Perfume store on a phone"),
    ],
  },
  [COACH]: {
    summary: "Online fitness coaching with plans, nutrition and follow-up in one place.",
    design: ["Heavy Arabic type in white and orange on black", "Dark throughout, so the training photography stands out"],
    features: ["Arabic and English", "Training packages", "Client portal", "Common questions"],
    shots: [shot(COACH, "mobile", "Forge coaching website on a phone")],
  },
  [FRUIT]: {
    summary: "Dried fruit sold with the calm of a tasting menu.",
    design: ["Fruit drifts across the page as you scroll", "Warm cream background with ink and amber type", "One product at a time, large and centred"],
    features: ["Product pages with tasting notes", "Bag that opens beside the page", "Full collection in one view"],
    shots: [
      shot(FRUIT, "inside", "Could Crunch website: fruit floating on a cream background"),
      shot(FRUIT, "mobile", "Could Crunch website on a phone"),
    ],
  },
  "massage-booking-wellness-service-platform": {
    summary: "A home massage service with treatments, areas and booking on one site.",
    features: ["Treatment list", "Booking page", "Areas covered", "Common questions"],
  },
  "perfumes-accessories-e-commerce-website": {
    summary: "A store for perfumes, bags and accessories.",
    features: ["Product search", "Shop by category", "Discount codes", "Customer accounts and cart"],
  },
  [DEV]: {
    summary: "A developer's portfolio built around a turning wireframe sculpture.",
    design: ["A teal 3D wireframe follows the page", "Dark background with quiet, centred type"],
    features: ["Milestones, awards and publications", "Resume and contact links"],
    shots: [shot(DEV, "mobile", "Developer portfolio on a phone")],
  },
  "parliament-member-personal-website": {
    summary: "A member of parliament's public site, where residents can file and follow complaints.",
    features: ["Complaint form", "Complaint tracking", "Profile and services pages", "Fully in Arabic"],
  },
  "gym-fitness-training-platform": {
    summary: "A gym website with classes, trainers and memberships.",
    features: ["Class overview", "Membership plans", "Trainer profiles", "Login and registration"],
  },
  "car-wash-service-booking-website": {
    summary: "Book a car wash in Arabic, without a phone call.",
    features: ["Online booking", "Services and prices", "Photo gallery", "Booking lookup"],
  },
};
