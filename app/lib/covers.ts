// Screenshots uploaded before the dashboard compressed images are PNGs of up to
// 2 MB, too slow to resize on demand. Small copies ship with the site instead,
// matched by the original's file name: replacing the image in the dashboard
// gives it a new name, so the new upload is used from then on.
const COVERS: Record<string, string> = {
  "personal-portfolio.png": "personal-portfolio",
  "ne3ma.png": "ne3ma",
  "1790271276570-du42z5wv1vw.jpeg": "toma-restaurant-restaurant-website",
  "1790020027065-kqqa55iz7o.png": "luxury-perfume-e-commerce-website",
  "1789741144462-d7nygckheed.png": "gym-fitness-training-platform",
  "1789741025227-25dm9omcuq.png": "personal-portfolio-developer-portfolio",
  "1789741700788-lnr7yjulst.png": "perfumes-accessories-e-commerce-website",
  "1789751195626-pezol06curr.png": "online-coaching-coaching-platform",
  "1790017977067-owxl4lwmsib.png": "massage-booking-wellness-service-platform",
  "1790211840677-wk6q40kn1sh.png": "fashion-store-e-commerce-website",
  "1789742017239-lym4ojtdm9r.png": "car-wash-service-booking-website",
  "1789741236219-2d6odbeznhj.png": "parliament-member-personal-website",
  "1790015389572-pieoqgrcmd.png": "skincare-e-commerce-website",
  "1789740438216-37gm8jf6g1a.png": "safe-sahel-luxury-property-rental-platform",
  "1789740680132-910o8pxefr9.png": "dried-fruits-e-commerce-website",
};

export function coverFor(imageUrl: string): string {
  const slug = COVERS[imageUrl?.split("/").pop() ?? ""];
  return slug ? `/projects/screens/${slug}.webp` : imageUrl;
}

// No phone picture of these ships with the site: they aren't online, or not in a state to photograph.
const NO_PHONE = ["personal-portfolio", "ne3ma", "car-wash-service-booking-website", "perfumes-accessories-e-commerce-website"];

/** The phone picture that ships with the site, until one is uploaded. */
export function phoneFor(slug: string): string | null {
  return Object.values(COVERS).includes(slug) && !NO_PHONE.includes(slug) ? `/projects/screens/${slug}-phone.webp` : null;
}
