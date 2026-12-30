// The building everything happens in, described once: a low corridor that
// opens into a tall gallery and ends in a chamber around the last doorway.
// Units are metres; visitors walk along -z.

export const GALLERY_Z = -44;
export const CHAMBER_Z = -122;
export const DOOR_Z = -152;
export const START_Z = 14;
export const BAY = 5;

export type Section = { halfWidth: number; height: number; shoulder: number; inset: number };

const CORRIDOR: Section = { halfWidth: 4.2, height: 6.6, shoulder: 3.3, inset: 1.9 };
const GALLERY: Section = { halfWidth: 10.5, height: 12, shoulder: 6.4, inset: 3.6 };
const CHAMBER: Section = { halfWidth: 17, height: 24, shoulder: 13, inset: 6 };

/** The hall's cross-section at a given depth. Mirrored in shaders.ts. */
export function sectionAt(z: number): Section {
  if (z > GALLERY_Z) return CORRIDOR;
  if (z > CHAMBER_Z) return GALLERY;
  return CHAMBER;
}

export type PortalSpot = { x: number; z: number; turn: number };

/** Doorways alternate sides so the walk swings gently from one to the next. */
export const PORTAL_SPOTS: PortalSpot[] = [
  { x: -4.4, z: -62, turn: 0.42 },
  { x: 4.4, z: -82, turn: -0.42 },
  { x: -4.4, z: -102, turn: 0.42 },
];

export const PORTAL_COUNT = PORTAL_SPOTS.length;
