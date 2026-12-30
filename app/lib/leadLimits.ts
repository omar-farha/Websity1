export const LEAD_LIMITS = {
  name: 100,
  phone: 30,
  category: 80,
  budget: 100,
  timeline: 100,
  monthly_clients: 100,
} as const;

export type LeadField = keyof typeof LEAD_LIMITS;
