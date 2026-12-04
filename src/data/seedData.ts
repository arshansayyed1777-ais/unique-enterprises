import type { SiteSettings } from '../types';

export const GALLERY_ASSETS = {
  heroExterior: '/src/assets/images/hero_penthouse_exterior_1796390568426.jpg',
  skyVilla4BHK: '/src/assets/images/prop_4bhk_skyvilla_1796390569987.jpg',
  residence3BHK: '/src/assets/images/prop_3bhk_residence_1796390572832.jpg',
  modern2BHK: '/src/assets/images/prop_2bhk_modern_1796390570972.jpg',
  studio1BHK: '/src/assets/images/prop_1bhk_studio_1796390572326.jpg',
  rentalLoft3BHK: '/src/assets/images/prop_3bhk_rental_loft_1796390572851.jpg',
} as const;

export const CURATED_PHOTO_PRESETS = [
  { label: 'Penthouse Tower Exterior', url: GALLERY_ASSETS.heroExterior },
  { label: '4BHK Sky Villa Living', url: GALLERY_ASSETS.skyVilla4BHK },
  { label: '3BHK Marble Dining Suite', url: GALLERY_ASSETS.residence3BHK },
  { label: '2BHK Balcony Residence', url: GALLERY_ASSETS.modern2BHK },
  { label: '1BHK Minimalist Suite', url: GALLERY_ASSETS.studio1BHK },
  { label: '3BHK Executive Kitchen Loft', url: GALLERY_ASSETS.rentalLoft3BHK },
];

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  companyName: 'Unique Enterprises',
  founderName: 'Irfan Sayyed',
  createdBy: 'Arshan Sayyed',
  heroHeadline: 'Architectural residences curated with precision.',
  heroSubtitle:
    'Trusted residential brokerage for buying, selling, and leasing verified 1BHK, 2BHK, 3BHK, and 4BHK homes. Direct advisor representation from discovery to registration.',
  aboutTitle: 'Direct brokerage grounded in clarity and long-term value.',
  aboutDescription:
    'Founded by Irfan Sayyed, Unique Enterprises delivers end-to-end residential advisory across prime urban neighborhoods. Every listing is personally verified for title clarity, fair market valuation, and architectural integrity—giving buyers, sellers, landlords, and tenants a transparent transaction experience.',
  officeAddress: 'Unique Enterprises Advisory Desk, Pune & Mumbai Metropolitan Corridor',
  supportEmail: '',
  phoneNumbers: ['9890088202', '9860820654', '8999244768'],
  announcementText: 'Direct site visits scheduled 7 days a week across 1BHK to 4BHK inventory.',
  yearsExperience: 14,
  closedDealsCount: 640,
};
