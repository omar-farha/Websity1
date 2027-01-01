/** Every project stands in its own colours, taken from the site we made for it. */
export type Look = { wall: string; name: string; text: string };

const LOOKS: Record<string, Look> = {
  "toma-restaurant-restaurant-website": { wall: "#4a1a5c", name: "#ffa62b", text: "#ffffff" },
  "fashion-store-e-commerce-website": { wall: "#e4ddd1", name: "#11100e", text: "#11100e" },
  "safe-sahel-luxury-property-rental-platform": { wall: "#0b5a62", name: "#f3e3c3", text: "#ffffff" },
  "skincare-e-commerce-website": { wall: "#ffc4d6", name: "#c42f62", text: "#3b0b1d" },
  "luxury-perfume-e-commerce-website": { wall: "#f9d5d6", name: "#b04b62", text: "#33131b" },
  "online-coaching-coaching-platform": { wall: "#ff5a1f", name: "#14100e", text: "#14100e" },
  "car-wash-service-booking-website": { wall: "#d81f2a", name: "#ffffff", text: "#ffffff" },
  "gym-fitness-training-platform": { wall: "#a80f12", name: "#ffffff", text: "#ffffff" },
  "dried-fruits-e-commerce-website": { wall: "#f7b548", name: "#3a1c0a", text: "#3a1c0a" },
  "massage-booking-wellness-service-platform": { wall: "#1d3350", name: "#e3b95c", text: "#ffffff" },
  "perfumes-accessories-e-commerce-website": { wall: "#c9ccd1", name: "#101114", text: "#101114" },
  "personal-portfolio": { wall: "#2b2a86", name: "#dcdcff", text: "#ffffff" },
  "personal-portfolio-developer-portfolio": { wall: "#0a3b3c", name: "#45f5ed", text: "#ffffff" },
  "parliament-member-personal-website": { wall: "#12284a", name: "#dcae45", text: "#ffffff" },
  ne3ma: { wall: "#ef6a6d", name: "#2a0c0d", text: "#2a0c0d" },
};
const OURS: Look[] = [
  { wall: "#0fc6c5", name: "#07191e", text: "#07191e" },
  { wall: "#07191e", name: "#0fc6c5", text: "#ffffff" },
  { wall: "#d4f1f0", name: "#067a7b", text: "#07191e" },
];

/** Projects added later stand in our colours. */
export const lookOf = (slug: string): Look => LOOKS[slug] ?? OURS[[...slug].reduce((sum, c) => sum + c.charCodeAt(0), 0) % OURS.length];
