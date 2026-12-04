import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  formatINR,
  getTodayDateKey,
  sanitizeEmail,
} from './format';
import { DEFAULT_SITE_SETTINGS } from '../data/seedData';
import type {
  AnalyticsEventType,
  InquiryStatus,
  ListingType,
  Property,
  PropertyAlert,
  SiteSettings,
  UnitType,
  UserRoleType,
} from '../types';
import { VALIDATION_BOUNDS } from '../types';

export type PropertyInput = Omit<
  Property,
  'id' | 'viewsCount' | 'inquiriesCount' | 'ownerId' | 'ownerName' | 'createdAt' | 'updatedAt'
> & {
  ownerPhone?: string;
};

export interface InquiryInput {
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
}

export interface AlertInput {
  name: string;
  email: string;
  phone?: string;
  listingType: ListingType | 'both';
  unitTypes: UnitType[];
  maxBudget: number;
  preferredLocation: string;
}

export async function saveSiteSettings(settings: SiteSettings): Promise<void> {
  const path = 'settings/site';
  try {
    const cleanedPhones = settings.phoneNumbers
      .map((p) => p.trim().slice(0, 30))
      .filter((p) => p.length >= 7)
      .slice(0, 5);

    const payload = {
      companyName: settings.companyName.trim().slice(0, 120) || DEFAULT_SITE_SETTINGS.companyName,
      founderName: settings.founderName.trim().slice(0, 120) || DEFAULT_SITE_SETTINGS.founderName,
      createdBy: settings.createdBy.trim().slice(0, 120) || DEFAULT_SITE_SETTINGS.createdBy,
      heroHeadline: settings.heroHeadline.trim().slice(0, 180),
      heroSubtitle: settings.heroSubtitle.trim().slice(0, 400),
      aboutTitle: settings.aboutTitle.trim().slice(0, 160),
      aboutDescription: settings.aboutDescription.trim().slice(0, 1200),
      officeAddress: settings.officeAddress.trim().slice(0, 300),
      supportEmail: settings.supportEmail?.trim() ? sanitizeEmail(settings.supportEmail) : '',
      phoneNumbers: cleanedPhones.length > 0 ? cleanedPhones : DEFAULT_SITE_SETTINGS.phoneNumbers,
      announcementText: (settings.announcementText || '').trim().slice(0, 200),
      yearsExperience: Math.max(0, Math.min(200, Number(settings.yearsExperience ?? 14))),
      closedDealsCount: Math.max(0, Math.min(1000000, Number(settings.closedDealsCount ?? 640))),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'settings', 'site'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function ensureUserProfile(
  uid: string,
  displayName: string,
  email: string
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid,
        displayName: (displayName || email.split('@')[0] || 'Member').slice(0, 120),
        email: sanitizeEmail(email),
        phone: '',
        userType: 'buyer' as UserRoleType,
        savedPropertyIds: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserRole(uid: string, userType: UserRoleType): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      userType,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleSavedProperty(
  uid: string,
  propertyId: string,
  currentlySaved: boolean,
  property?: Property
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      savedPropertyIds: currentlySaved ? arrayRemove(propertyId) : arrayUnion(propertyId),
      updatedAt: serverTimestamp(),
    });
    if (!currentlySaved && property && !propertyId.startsWith('seed_')) {
      void recordAnalyticsEvent(property, 'save');
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function sanitizePropertyPayload(input: PropertyInput, isAdminUser: boolean) {
  const photos = input.photos
    .map((u) => u.trim())
    .filter((u) => u.length >= 5 && u.length <= VALIDATION_BOUNDS.MAX_PHOTO_CHARS)
    .slice(0, VALIDATION_BOUNDS.MAX_PHOTOS);

  const amenities = input.amenities
    .map((a) => a.trim().slice(0, 60))
    .filter((a) => a.length > 0)
    .slice(0, VALIDATION_BOUNDS.MAX_AMENITIES);

  return {
    title: input.title.trim().slice(0, VALIDATION_BOUNDS.TITLE_MAX),
    description: input.description.trim().slice(0, VALIDATION_BOUNDS.DESC_MAX),
    listingType: input.listingType,
    unitType: input.unitType,
    price: Math.max(1, Number(input.price)),
    deposit: Math.max(0, Number(input.deposit || 0)),
    maintenance: Math.max(0, Number(input.maintenance || 0)),
    areaSqFt: Math.max(100, Math.min(100000, Number(input.areaSqFt))),
    location: input.location.trim().slice(0, VALIDATION_BOUNDS.LOCATION_MAX),
    city: input.city.trim().slice(0, VALIDATION_BOUNDS.CITY_MAX),
    address: (input.address || '').trim().slice(0, VALIDATION_BOUNDS.ADDRESS_MAX),
    furnishing: input.furnishing,
    floor: input.floor.trim().slice(0, 40) || '1st',
    parking: input.parking.trim().slice(0, 60) || '1 Covered Bay',
    bathrooms: Math.max(1, Math.min(20, Number(input.bathrooms || 1))),
    balconies: Math.max(0, Math.min(20, Number(input.balconies || 0))),
    facing: input.facing.trim().slice(0, 40) || 'East',
    possession: input.possession.trim().slice(0, 80) || 'Ready to Move',
    status: input.status,
    featured: isAdminUser ? Boolean(input.featured) : false,
    photos,
    amenities,
    ownerPhone: (input.ownerPhone || '9890088202').trim().slice(0, VALIDATION_BOUNDS.PHONE_MAX),
  };
}

export async function createProperty(
  input: PropertyInput,
  isAdminUser: boolean,
  activeAlerts?: PropertyAlert[],
  settings?: SiteSettings
): Promise<{ id: string; matchedCount: number }> {
  const path = 'properties';
  const user = auth.currentUser;
  if (!user) throw new Error('You must be signed in to add a listing.');

  try {
    const clean = sanitizePropertyPayload(input, isAdminUser);
    const ref = await addDoc(collection(db, path), {
      ...clean,
      viewsCount: 0,
      inquiriesCount: 0,
      ownerId: user.uid,
      ownerName: (user.displayName || 'Unique Enterprises Broker').slice(0, 120),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    let matchedCount = 0;
    if (isAdminUser && activeAlerts && activeAlerts.length > 0) {
      matchedCount = await dispatchMatchingAlertsForProperty(
        {
          id: ref.id,
          ...clean,
          viewsCount: 0,
          inquiriesCount: 0,
          ownerId: user.uid,
          ownerName: user.displayName || 'Unique Enterprises Broker',
        },
        activeAlerts,
        settings || DEFAULT_SITE_SETTINGS
      );
    }

    return { id: ref.id, matchedCount };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProperty(
  propertyId: string,
  input: Partial<PropertyInput>,
  isAdminUser: boolean
): Promise<void> {
  const path = `properties/${propertyId}`;
  try {
    const updates: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };

    if (input.title !== undefined) updates.title = input.title.trim().slice(0, VALIDATION_BOUNDS.TITLE_MAX);
    if (input.description !== undefined)
      updates.description = input.description.trim().slice(0, VALIDATION_BOUNDS.DESC_MAX);
    if (input.listingType !== undefined) updates.listingType = input.listingType;
    if (input.unitType !== undefined) updates.unitType = input.unitType;
    if (input.price !== undefined) updates.price = Math.max(1, Number(input.price));
    if (input.deposit !== undefined) updates.deposit = Math.max(0, Number(input.deposit));
    if (input.maintenance !== undefined) updates.maintenance = Math.max(0, Number(input.maintenance));
    if (input.areaSqFt !== undefined)
      updates.areaSqFt = Math.max(100, Math.min(100000, Number(input.areaSqFt)));
    if (input.location !== undefined)
      updates.location = input.location.trim().slice(0, VALIDATION_BOUNDS.LOCATION_MAX);
    if (input.city !== undefined)
      updates.city = input.city.trim().slice(0, VALIDATION_BOUNDS.CITY_MAX);
    if (input.address !== undefined)
      updates.address = input.address.trim().slice(0, VALIDATION_BOUNDS.ADDRESS_MAX);
    if (input.furnishing !== undefined) updates.furnishing = input.furnishing;
    if (input.floor !== undefined) updates.floor = input.floor.trim().slice(0, 40);
    if (input.parking !== undefined) updates.parking = input.parking.trim().slice(0, 60);
    if (input.bathrooms !== undefined) updates.bathrooms = Math.max(1, Math.min(20, Number(input.bathrooms)));
    if (input.balconies !== undefined) updates.balconies = Math.max(0, Math.min(20, Number(input.balconies)));
    if (input.facing !== undefined) updates.facing = input.facing.trim().slice(0, 40);
    if (input.possession !== undefined) updates.possession = input.possession.trim().slice(0, 80);
    if (input.status !== undefined) updates.status = input.status;
    if (input.featured !== undefined && isAdminUser) updates.featured = Boolean(input.featured);
    if (input.ownerPhone !== undefined)
      updates.ownerPhone = input.ownerPhone.trim().slice(0, VALIDATION_BOUNDS.PHONE_MAX);
    if (input.photos !== undefined) {
      updates.photos = input.photos
        .map((u) => u.trim())
        .filter((u) => u.length >= 5 && u.length <= VALIDATION_BOUNDS.MAX_PHOTO_CHARS)
        .slice(0, VALIDATION_BOUNDS.MAX_PHOTOS);
    }
    if (input.amenities !== undefined) {
      updates.amenities = input.amenities
        .map((a) => a.trim().slice(0, 60))
        .filter((a) => a.length > 0)
        .slice(0, VALIDATION_BOUNDS.MAX_AMENITIES);
    }

    await updateDoc(doc(db, 'properties', propertyId), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProperty(propertyId: string): Promise<void> {
  const path = `properties/${propertyId}`;
  try {
    await deleteDoc(doc(db, 'properties', propertyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearAllProperties(): Promise<number> {
  const path = 'properties';
  try {
    const snap = await getDocs(collection(db, path));
    if (snap.empty) return 0;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
    return snap.size;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveAuthorizedBroker(
  slot: 1 | 2,
  name: string,
  email: string,
  role: 'admin' | 'broker' = 'admin',
  previousEmail?: string
): Promise<void> {
  const normalized = sanitizeEmail(email);
  const path = `authorizedBrokers/${normalized}`;
  try {
    if (previousEmail && sanitizeEmail(previousEmail) !== normalized) {
      await deleteDoc(doc(db, 'authorizedBrokers', sanitizeEmail(previousEmail)));
    }
    await setDoc(doc(db, 'authorizedBrokers', normalized), {
      email: normalized,
      name: name.trim().slice(0, VALIDATION_BOUNDS.NAME_MAX),
      slot,
      role,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeAuthorizedBroker(email: string): Promise<void> {
  const normalized = sanitizeEmail(email);
  const path = `authorizedBrokers/${normalized}`;
  try {
    await deleteDoc(doc(db, 'authorizedBrokers', normalized));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function incrementPropertyView(property: Property): Promise<void> {
  if (property.id.startsWith('seed_')) return;
  try {
    await updateDoc(doc(db, 'properties', property.id), {
      viewsCount: increment(1),
    });
    await recordAnalyticsEvent(property, 'view');
  } catch {
    // Non-blocking telemetry failure
  }
}

export async function recordAnalyticsEvent(
  property: Property,
  eventType: AnalyticsEventType
): Promise<void> {
  if (property.id.startsWith('seed_')) return;
  try {
    await addDoc(collection(db, 'analyticsEvents'), {
      propertyId: property.id,
      propertyOwnerId: property.ownerId,
      listingType: property.listingType,
      unitType: property.unitType,
      eventType,
      dateKey: getTodayDateKey(),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking analytics failure
  }
}

export async function submitInquiry(
  input: InquiryInput,
  property?: Property
): Promise<string> {
  const path = 'inquiries';
  const uid = auth.currentUser?.uid || '';
  const isSeed = input.propertyId.startsWith('seed_');
  const resolvedPropertyId = isSeed ? 'general' : input.propertyId;

  try {
    const ref = await addDoc(collection(db, path), {
      propertyId: resolvedPropertyId,
      propertyTitle: input.propertyTitle.trim().slice(0, 180),
      propertyOwnerId: input.propertyOwnerId || 'unique_enterprises_broker',
      listingType: input.listingType,
      unitType: input.unitType,
      clientName: input.clientName.trim().slice(0, VALIDATION_BOUNDS.NAME_MAX),
      clientEmail: sanitizeEmail(input.clientEmail),
      clientPhone: input.clientPhone.trim().slice(0, VALIDATION_BOUNDS.PHONE_MAX),
      message: input.message.trim().slice(0, VALIDATION_BOUNDS.MESSAGE_MAX),
      preferredVisitDate: (input.preferredVisitDate || '').trim().slice(0, 40),
      status: 'new' as InquiryStatus,
      brokerNotes: '',
      userId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (property && !isSeed) {
      try {
        await updateDoc(doc(db, 'properties', property.id), {
          inquiriesCount: increment(1),
        });
        await recordAnalyticsEvent(property, 'inquiry');
      } catch {
        // Non-blocking counter update
      }
    }

    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateInquiryStatus(
  inquiryId: string,
  status: InquiryStatus,
  brokerNotes: string
): Promise<void> {
  const path = `inquiries/${inquiryId}`;
  try {
    await updateDoc(doc(db, 'inquiries', inquiryId), {
      status,
      brokerNotes: brokerNotes.trim().slice(0, VALIDATION_BOUNDS.NOTES_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInquiry(inquiryId: string): Promise<void> {
  const path = `inquiries/${inquiryId}`;
  try {
    await deleteDoc(doc(db, 'inquiries', inquiryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createPropertyAlert(input: AlertInput): Promise<string> {
  const path = 'alerts';
  const uid = auth.currentUser?.uid || '';
  try {
    const ref = await addDoc(collection(db, path), {
      name: input.name.trim().slice(0, VALIDATION_BOUNDS.NAME_MAX),
      email: sanitizeEmail(input.email),
      phone: (input.phone || '').trim().slice(0, VALIDATION_BOUNDS.PHONE_MAX),
      listingType: input.listingType,
      unitTypes: input.unitTypes.slice(0, 4),
      maxBudget: Math.max(0, Number(input.maxBudget || 0)),
      preferredLocation: input.preferredLocation.trim().slice(0, VALIDATION_BOUNDS.LOCATION_MAX),
      active: true,
      matchesSent: 0,
      userId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleAlertActive(alertId: string, active: boolean): Promise<void> {
  const path = `alerts/${alertId}`;
  try {
    await updateDoc(doc(db, 'alerts', alertId), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePropertyAlert(alertId: string): Promise<void> {
  const path = `alerts/${alertId}`;
  try {
    await deleteDoc(doc(db, 'alerts', alertId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function doesPropertyMatchAlert(property: Property, alert: PropertyAlert): boolean {
  if (!alert.active) return false;
  if (alert.listingType !== 'both' && alert.listingType !== property.listingType) return false;
  if (!alert.unitTypes.includes(property.unitType)) return false;
  if (alert.maxBudget > 0 && property.price > alert.maxBudget) return false;
  if (alert.preferredLocation.trim().length > 0) {
    const needle = alert.preferredLocation.trim().toLowerCase();
    const haystack = `${property.location} ${property.city} ${property.address || ''}`.toLowerCase();
    if (!haystack.includes(needle)) return false;
  }
  return true;
}

export async function dispatchMatchingAlertsForProperty(
  property: Property,
  alerts: PropertyAlert[],
  settings: SiteSettings
): Promise<number> {
  const matched = alerts.filter((a) => doesPropertyMatchAlert(property, a));
  if (matched.length === 0) return 0;

  let dispatched = 0;
  for (const alert of matched) {
    const priceLabel = formatINR(property.price, property.listingType);
    const subject = `New ${property.unitType} ${property.listingType === 'sell' ? 'For Sale' : 'For Rent'}: ${property.title} (${priceLabel})`;
    const bodyPreview = [
      `Hello ${alert.name},`,
      ``,
      `A new residence matching your alert criteria is now available at ${settings.companyName}:`,
      `• Property: ${property.title}`,
      `• Unit: ${property.unitType} · ${property.areaSqFt.toLocaleString('en-IN')} sq.ft · ${property.furnishing}`,
      `• Location: ${property.location}, ${property.city}`,
      `• Price: ${priceLabel}`,
      ``,
      `To schedule a private site visit, call our advisory desk:`,
      `${settings.phoneNumbers.join(' / ')}`,
      ``,
      `Regards,`,
      `${settings.founderName} — Founder, ${settings.companyName}`,
    ].join('\n');

    try {
      await addDoc(collection(db, 'notificationLogs'), {
        alertId: alert.id,
        recipientName: alert.name.slice(0, 120),
        recipientEmail: sanitizeEmail(alert.email),
        propertyId: property.id,
        propertyTitle: property.title.slice(0, 180),
        subject: subject.slice(0, 240),
        bodyPreview: bodyPreview.slice(0, 2000),
        deliveryStatus: 'queued',
        userId: alert.userId || '',
        createdAt: serverTimestamp(),
      });

      await updateDoc(doc(db, 'alerts', alert.id), {
        matchesSent: increment(1),
        updatedAt: serverTimestamp(),
      });
      dispatched += 1;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'notificationLogs');
    }
  }
  return dispatched;
}

export async function fetchAllActiveAlertsForAdmin(): Promise<PropertyAlert[]> {
  const path = 'alerts';
  try {
    const snap = await getDocs(query(collection(db, path), where('active', '==', true)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PropertyAlert, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function markNotificationSent(logId: string): Promise<void> {
  const path = `notificationLogs/${logId}`;
  try {
    await updateDoc(doc(db, 'notificationLogs', logId), {
      deliveryStatus: 'sent',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
