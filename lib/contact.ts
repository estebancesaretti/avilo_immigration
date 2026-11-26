// Shared by the contact form (client) and /api/contact (server), so the
// server only accepts values the form can actually send.

export const COUNTRIES = [
  'Afghanistan', 'Albania', 'Algeria', 'Angola', 'Argentina', 'Bangladesh',
  'Belgium', 'Bolivia', 'Bosnia and Herzegovina', 'Brazil', 'Cameroon',
  'China', 'Colombia', 'Congo (DRC)', 'Côte d\'Ivoire', 'Ecuador', 'Egypt',
  'Ethiopia', 'France', 'Germany', 'Ghana', 'Guinea', 'Haiti', 'India',
  'Indonesia', 'Iraq', 'Italy', 'Jordan', 'Kazakhstan', 'Kenya', 'Kosovo',
  'Lebanon', 'Luxembourg', 'Mali', 'Mauritania', 'Mexico', 'Morocco',
  'Mozambique', 'Netherlands', 'Nigeria', 'Pakistan', 'Palestine',
  'Peru', 'Philippines', 'Poland', 'Portugal', 'Romania', 'Russia',
  'Senegal', 'Somalia', 'South Africa', 'Spain', 'Sudan', 'Syria',
  'Thailand', 'Tunisia', 'Turkey', 'Ukraine', 'United Kingdom',
  'United States', 'Venezuela', 'Vietnam', 'Yemen', 'Other',
] as const

export const DESTINATIONS = [
  'Belgium',
  'Netherlands',
  'Luxembourg',
  'France',
  'Other EU country',
] as const

export const SERVICES = [
  'Residence permits',
  'Family reunification',
  'Integration support',
  'Asylum support',
  'Work permits',
  'Student visas',
  'Appeals',
  'Other / Not sure yet',
] as const

// Name of the hidden honeypot input. People never see or fill it; bots that
// fill every field do, and their submission is silently dropped.
export const HONEYPOT_FIELD = 'website'
