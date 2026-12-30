export type PixelWindow = Window & {
  fbq?: (...args: unknown[]) => void;
  ttq?: { load: (id: string) => void; track: (event: string, data?: object, options?: object) => void; page: () => void };
};

/** Reports a sent enquiry to whichever pixels are configured, once each. */
export function trackLead(reference: string) {
  const key = `lead:${reference}`;
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {
    // Storage can be blocked; the ids below still let the platforms dedupe.
  }
  const w = window as PixelWindow;
  w.fbq?.("track", "Lead", {}, { eventID: reference });
  w.ttq?.track("SubmitForm", {}, { event_id: reference });
}
