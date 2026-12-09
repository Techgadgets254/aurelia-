export interface SiteSettingsConfig {
  businessName: string;
  logoUrl: string;
  tagline: string;
  companyDescription: string;
  whatsappNumber: string; // International format without '+', e.g. 254700000000
  telephone: string;
  email: string;
  officeAddress: string;
  domainName: string;
  ga4Id: string;
  metaPixelId: string;
}

export const DEFAULT_SITE_CONFIG: SiteSettingsConfig = {
  businessName: 'Aurelia Real Estate',
  logoUrl: '',
  tagline: 'Residential, Commercial & Investment Real Estate',
  companyDescription:
    'A full-service real estate company curating residential apartments, private villas, luxury homes, commercial offices, retail spaces, land, new developments, and investment properties across prime urban and coastal locations.',
  whatsappNumber: '254700000000',
  telephone: '+254 700 000 000',
  email: 'advisory@aureliarealestate.example',
  officeAddress:
    'Aurelia Advisory Suite, 4th Floor, Westlands Business Corridor, Nairobi (Editable Placeholder)',
  domainName: 'https://aureliarealestate.example',
  ga4Id: import.meta.env.VITE_GA4_MEASUREMENT_ID || '',
  metaPixelId: import.meta.env.VITE_META_PIXEL_ID || '',
};

export const KES_TO_USD_RATE = 129;

export const DEFAULT_MAP_COORDS = {
  lat: -1.274,
  lng: 36.809,
};

export const MARKET_HUBS = [
  {
    id: 'westlands',
    name: 'Westlands & Riverside',
    region: 'Nairobi Metro',
    coords: { lat: -1.2647, lng: 36.8024 },
    focus: 'Grade-A Offices, Apartments, Retail & Penthouses',
  },
  {
    id: 'karen',
    name: 'Karen & Langata',
    region: 'Nairobi South-West',
    coords: { lat: -1.3192, lng: 36.7073 },
    focus: 'Luxury Villas, Half-Acre Homes & Boutique Estates',
  },
  {
    id: 'kilimani',
    name: 'Kilimani & Lavington',
    region: 'Nairobi Central-West',
    coords: { lat: -1.2886, lng: 36.7834 },
    focus: 'Modern Apartments, Townhouses & Mixed-Use Developments',
  },
  {
    id: 'upperhill',
    name: 'Upper Hill',
    region: 'Financial District',
    coords: { lat: -1.2981, lng: 36.8165 },
    focus: 'Commercial Towers, Corporate Offices & Investment Assets',
  },
  {
    id: 'nyali',
    name: 'Nyali & Diani Coast',
    region: 'Kenyan Coast',
    coords: { lat: -4.0435, lng: 39.7082 },
    focus: 'Coastal Villas, Holiday Homes & Beachfront Plots',
  },
] as const;

export const PROPERTY_CATEGORIES = [
  'Residential',
  'Apartments',
  'Houses & Villas',
  'Luxury Homes',
  'Commercial',
  'Office Spaces',
  'Retail Spaces',
  'Land & Plots',
  'New Developments',
  'Investment Properties',
] as const;

export const LISTING_TYPES = ['For Sale', 'For Rent'] as const;

export const AVAILABILITY_STATUSES = [
  'Available',
  'Under Offer',
  'Reserved',
  'Sold',
  'Leased',
] as const;

export const PROPERTY_FEATURES = [
  'Swimming Pool',
  'Garden & Terrace',
  '24/7 Security & CCTV',
  'Dedicated Parking',
  'Backup Power & Solar',
  'High-Speed Fibre',
  'High-Speed Lifts',
  'Borehole Water Supply',
  'Fitted Kitchen',
  'Furnished Option',
  'Conference / Meeting Suite',
  'Street Frontage & Signage',
  'Ready Title Deed',
  'Sea / Skyline Views',
] as const;

export const REAL_ESTATE_SERVICES = [
  {
    number: '01',
    title: 'Property Sales',
    summary:
      'Targeted representation for buyers and sellers across apartments, family homes, estates, commercial buildings, and titled land parcels.',
  },
  {
    number: '02',
    title: 'Property Rentals & Leasing',
    summary:
      'Residential tenancies, executive corporate relocations, and commercial office or retail leasing backed by vetted agreements.',
  },
  {
    number: '03',
    title: 'Property Management',
    summary:
      'End-to-end asset stewardship covering tenant screening, rent administration, preventive maintenance, and service-charge governance.',
  },
  {
    number: '04',
    title: 'Property Marketing',
    summary:
      'Architectural photography, film production, editorial storytelling, and qualified investor outreach tailored to premier listings.',
  },
  {
    number: '05',
    title: 'Real Estate Investment Opportunities',
    summary:
      'Income-producing commercial blocks, hospitality suites, and land banking acquisitions evaluated for long-term resilience.',
  },
  {
    number: '06',
    title: 'Property Development',
    summary:
      'Concept positioning, market feasibility, unit mix planning, and go-to-market execution for residential and mixed-use projects.',
  },
  {
    number: '07',
    title: 'Buyer & Seller Assistance',
    summary:
      'Seamless coordination of physical inspections, offer structuring, title verification, and legal conveyancing through handover.',
  },
  {
    number: '08',
    title: 'Property Consultancy',
    summary:
      'Independent market intelligence, portfolio appraisals, highest-and-best-use reviews, and bespoke acquisition mandates.',
  },
] as const;

export const PORTFOLIO_IMAGES = {
  hero: '/src/assets/images/hero_kilimani_residences_1796828453201.jpg',
  living: '/src/assets/images/interior_penthouse_living_1796828453495.jpg',
  bedroom: '/src/assets/images/interior_bedroom_suite_1796828453839.jpg',
  pool: '/src/assets/images/exterior_courtyard_pool_1796828455153.jpg',
  kitchen: '/src/assets/images/interior_kitchen_marble_1796828455150.jpg',
  skyline: '/src/assets/images/kilimani_streetscape_aerial_1796828455159.jpg',
};

export function buildWhatsAppInquiryUrl(
  whatsappNumber: string,
  propertyRef?: string,
  propertyContext?: string
): string {
  const cleanNumber = whatsappNumber.replace(/[^0-9]/g, '') || '254700000000';
  const message = propertyRef
    ? `Hello, I am interested in property ${propertyRef}${propertyContext ? ` (${propertyContext})` : ''}. Kindly share full details, pricing, and viewing arrangements.`
    : `Hello, I would like to speak with your real estate advisory team regarding available properties for sale or rent.`;
  return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`;
}
