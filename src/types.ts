import type { Timestamp } from 'firebase/firestore';

export type ListingType = 'sell' | 'rent';
export type UnitType = '1BHK' | '2BHK' | '3BHK' | '4BHK';
export type FurnishingType = 'Unfurnished' | 'Semi-Furnished' | 'Fully Furnished';
export type PropertyStatus = 'available' | 'under_offer' | 'sold' | 'rented';
export type InquiryStatus =
  | 'new'
  | 'contacted'
  | 'site_visit'
  | 'negotiation'
  | 'closed_won'
  | 'closed_lost';
export type UserRoleType = 'buyer' | 'seller' | 'landlord';
export type AppView = 'home' | 'buy' | 'rent' | 'alerts' | 'dashboard' | 'contact';
export type DashboardModule = 'admin' | 'sell' | 'rent' | 'client';
export type AnalyticsEventType = 'view' | 'inquiry' | 'call' | 'save';
export type DeliveryStatus = 'sent' | 'queued' | 'preview_ready';

export const UNIT_TYPES: UnitType[] = ['1BHK', '2BHK', '3BHK', '4BHK'];
export const FURNISHING_TYPES: FurnishingType[] = [
  'Unfurnished',
  'Semi-Furnished',
  'Fully Furnished',
];

export const INQUIRY_STATUS_LABELS: Record<InquiryStatus, string> = {
  new: 'New Lead',
  contacted: 'Contacted',
  site_visit: 'Site Visit',
  negotiation: 'Negotiation',
  closed_won: 'Closed Won',
  closed_lost: 'Closed Lost',
};

export const PROPERTY_STATUS_LABELS: Record<PropertyStatus, string> = {
  available: 'Available',
  under_offer: 'Under Offer',
  sold: 'Sold',
  rented: 'Rented',
};

// Blueprint synchronized validation bounds
export const VALIDATION_BOUNDS = {
  TITLE_MIN: 3,
  TITLE_MAX: 160,
  DESC_MIN: 10,
  DESC_MAX: 3000,
  LOCATION_MAX: 160,
  CITY_MAX: 100,
  ADDRESS_MAX: 300,
  MAX_PHOTOS: 8,
  MAX_PHOTO_CHARS: 220000,
  MAX_AMENITIES: 16,
  NAME_MAX: 120,
  EMAIL_MAX: 160,
  PHONE_MAX: 30,
  MESSAGE_MAX: 1500,
  NOTES_MAX: 1500,
  SAVED_MAX: 50,
} as const;

export interface SiteSettings {
  companyName: string;
  founderName: string;
  createdBy: string;
  heroHeadline: string;
  heroSubtitle: string;
  aboutTitle: string;
  aboutDescription: string;
  officeAddress: string;
  supportEmail?: string;
  phoneNumbers: string[];
  announcementText?: string;
  yearsExperience?: number;
  closedDealsCount?: number;
  updatedAt?: Timestamp | Date | string;
}

export interface AuthorizedBroker {
  email: string;
  name: string;
  slot: 1 | 2;
  role: 'admin' | 'broker';
  createdAt?: Timestamp;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  userType: UserRoleType;
  savedPropertyIds: string[];
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Property {
  id: string;
  title: string;
  description: string;
  listingType: ListingType;
  unitType: UnitType;
  price: number;
  deposit: number;
  maintenance: number;
  areaSqFt: number;
  location: string;
  city: string;
  address?: string;
  furnishing: FurnishingType;
  floor: string;
  parking: string;
  bathrooms: number;
  balconies: number;
  facing: string;
  possession: string;
  status: PropertyStatus;
  featured: boolean;
  photos: string[];
  amenities: string[];
  viewsCount: number;
  inquiriesCount: number;
  ownerId: string;
  ownerName: string;
  ownerPhone?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Inquiry {
  id: string;
  propertyId: string;
  propertyTitle: string;
  propertyOwnerId: string;
  listingType: ListingType | 'general';
  unitType: UnitType | 'Any';
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  message: string;
  preferredVisitDate?: string;
  status: InquiryStatus;
  brokerNotes: string;
  userId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PropertyAlert {
  id: string;
  name: string;
  email: string;
  phone?: string;
  listingType: ListingType | 'both';
  unitTypes: UnitType[];
  maxBudget: number;
  preferredLocation: string;
  active: boolean;
  matchesSent: number;
  userId: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface NotificationLog {
  id: string;
  alertId: string;
  recipientName: string;
  recipientEmail: string;
  propertyId: string;
  propertyTitle: string;
  subject: string;
  bodyPreview: string;
  deliveryStatus: DeliveryStatus;
  userId: string;
  createdAt?: Timestamp;
}

export interface AnalyticsEvent {
  id: string;
  propertyId: string;
  propertyOwnerId: string;
  listingType: ListingType;
  unitType: UnitType;
  eventType: AnalyticsEventType;
  dateKey: string;
  createdAt?: Timestamp;
}
