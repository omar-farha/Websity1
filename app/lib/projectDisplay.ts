// Portfolio titles are entered as "Name — Kind of site" (e.g. "Toma
// Restaurant — Restaurant Website"). The public site shows the name large and
// the kind as a caption, so split on the first dash with spaces around it.
export function splitTitle(title: string): { name: string; kind: string | null } {
  const match = title.match(/^(.*?)\s+[—–-]\s+(.+)$/);
  if (!match) return { name: title, kind: null };
  return { name: match[1], kind: match[2] };
}

// The dashboard's portfolio form fills these in when a testimonial is left
// blank; they must never reach the public site.
const PLACEHOLDER_QUOTE = "Add your client's testimonial here.";
const PLACEHOLDER_NAME = "Client name";

export function hasRealTestimonial(t: { name: string; quote: string }): boolean {
  const quote = t.quote?.trim() ?? "";
  return quote !== "" && quote !== PLACEHOLDER_QUOTE && t.name?.trim() !== PLACEHOLDER_NAME;
}
