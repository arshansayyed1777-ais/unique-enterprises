import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { ensureUserProfile } from '../lib/firestoreService';
import { DEFAULT_SITE_SETTINGS } from '../data/seedData';
import type {
  AnalyticsEvent,
  AuthorizedBroker,
  Inquiry,
  NotificationLog,
  Property,
  PropertyAlert,
  SiteSettings,
  UserProfile,
} from '../types';

interface AppContextValue {
  user: User | null;
  authReady: boolean;
  isOwner: boolean;
  isAdmin: boolean;
  isAuthorizedBroker: boolean;
  authorizedBrokers: AuthorizedBroker[];
  userProfile: UserProfile | null;
  siteSettings: SiteSettings;
  properties: Property[];
  propertiesLoading: boolean;
  inquiries: Inquiry[];
  alerts: PropertyAlert[];
  notificationLogs: NotificationLog[];
  analyticsEvents: AnalyticsEvent[];
  authError: string | null;
  toast: { message: string; id: number } | null;
  showToast: (message: string) => void;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function sortByCreatedDesc<T extends { createdAt?: { toMillis?: () => number } }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const aMs = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
    const bMs = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
    return bMs - aMs;
  });
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isColleague, setIsColleague] = useState(false);
  const [authorizedBrokers, setAuthorizedBrokers] = useState<AuthorizedBroker[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [properties, setProperties] = useState<Property[]>([]);
  const [propertiesLoading, setPropertiesLoading] = useState(true);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [alerts, setAlerts] = useState<PropertyAlert[]>([]);
  const [notificationLogs, setNotificationLogs] = useState<NotificationLog[]>([]);
  const [analyticsEvents, setAnalyticsEvents] = useState<AnalyticsEvent[]>([]);
  const [authError, setAuthError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; id: number } | null>(null);

  const showToast = (message: string) => {
    const id = Date.now();
    setToast({ message, id });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3600);
  };

  // Auth listener & role resolution (Owner + up to 2 authorized colleagues)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser && nextUser.emailVerified && nextUser.email) {
        const lowerEmail = nextUser.email.toLowerCase();
        const bootstrapped = lowerEmail === ADMIN_EMAIL;

        let adminDocExists = false;
        if (!bootstrapped) {
          try {
            const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
            adminDocExists = adminSnap.exists();
          } catch {
            adminDocExists = false;
          }
        }

        let colleagueExists = false;
        let colleagueIsAdmin = false;
        if (!bootstrapped && !adminDocExists) {
          try {
            const colSnap = await getDoc(doc(db, 'authorizedBrokers', lowerEmail));
            if (colSnap.exists()) {
              colleagueExists = true;
              const data = colSnap.data() as Partial<AuthorizedBroker>;
              colleagueIsAdmin = data.role === 'admin';
            }
          } catch {
            colleagueExists = false;
          }
        }

        setIsOwner(Boolean(bootstrapped));
        setIsAdmin(Boolean(bootstrapped || adminDocExists || colleagueIsAdmin));
        setIsColleague(Boolean(colleagueExists));

        try {
          await ensureUserProfile(nextUser.uid, nextUser.displayName || '', nextUser.email);
        } catch {
          // Handled via structured error logging inside ensureUserProfile
        }
      } else {
        setIsOwner(false);
        setIsAdmin(false);
        setIsColleague(false);
        setAuthorizedBrokers([]);
        setUserProfile(null);
        setInquiries([]);
        setAlerts([]);
        setNotificationLogs([]);
        setAnalyticsEvents([]);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Public site settings listener
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'settings', 'site'),
      (snap) => {
        if (snap.exists()) {
          setSiteSettings({
            ...DEFAULT_SITE_SETTINGS,
            ...(snap.data() as SiteSettings),
          });
        } else {
          setSiteSettings(DEFAULT_SITE_SETTINGS);
        }
      },
      () => {
        setSiteSettings(DEFAULT_SITE_SETTINGS);
      }
    );
    return () => unsub();
  }, []);

  // Public live property catalog listener (zero mock/seed fallback)
  useEffect(() => {
    const q = query(
      collection(db, 'properties'),
      where('listingType', 'in', ['sell', 'rent'])
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Property, 'id'>),
        }));
        setProperties(sortByCreatedDesc(rows));
        setPropertiesLoading(false);
      },
      (error) => {
        setPropertiesLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'properties');
      }
    );
    return () => unsub();
  }, []);

  // Authenticated user profile listener
  useEffect(() => {
    if (!authReady || !user) return;
    const path = `users/${user.uid}`;
    const unsub = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        if (snap.exists()) {
          setUserProfile(snap.data() as UserProfile);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      }
    );
    return () => unsub();
  }, [authReady, user]);

  // Private collections
  useEffect(() => {
    if (!authReady || !user) return;

    const unsubs: (() => void)[] = [];

    if (isOwner) {
      unsubs.push(
        onSnapshot(
          collection(db, 'authorizedBrokers'),
          (snap) => {
            const list = snap.docs
              .map((d) => d.data() as AuthorizedBroker)
              .sort((a, b) => a.slot - b.slot);
            setAuthorizedBrokers(list);
          },
          (error) => handleFirestoreError(error, OperationType.LIST, 'authorizedBrokers')
        )
      );
      unsubs.push(
        onSnapshot(
          collection(db, 'inquiries'),
          (snap) => {
            setInquiries(
              sortByCreatedDesc(
                snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Inquiry, 'id'>) }))
              )
            );
          },
          (error) => handleFirestoreError(error, OperationType.LIST, 'inquiries')
        )
      );
      unsubs.push(
        onSnapshot(
          collection(db, 'alerts'),
          (snap) => {
            setAlerts(
              sortByCreatedDesc(
                snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PropertyAlert, 'id'>) }))
              )
            );
          },
          (error) => handleFirestoreError(error, OperationType.LIST, 'alerts')
        )
      );
      unsubs.push(
        onSnapshot(
          collection(db, 'notificationLogs'),
          (snap) => {
            setNotificationLogs(
              sortByCreatedDesc(
                snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationLog, 'id'>) }))
              )
            );
          },
          (error) => handleFirestoreError(error, OperationType.LIST, 'notificationLogs')
        )
      );
      unsubs.push(
        onSnapshot(
          collection(db, 'analyticsEvents'),
          (snap) => {
            setAnalyticsEvents(
              sortByCreatedDesc(
                snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AnalyticsEvent, 'id'>) }))
              )
            );
          },
          (error) => handleFirestoreError(error, OperationType.LIST, 'analyticsEvents')
        )
      );
    } else {
      let sentByMe: Inquiry[] = [];
      let forMyListings: Inquiry[] = [];
      const mergeInquiries = () => {
        const map = new Map<string, Inquiry>();
        for (const item of [...sentByMe, ...forMyListings]) {
          map.set(item.id, item);
        }
        setInquiries(sortByCreatedDesc(Array.from(map.values())));
      };

      unsubs.push(
        onSnapshot(
          query(collection(db, 'inquiries'), where('userId', '==', user.uid)),
          (snap) => {
            sentByMe = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Inquiry, 'id'>) }));
            mergeInquiries();
          },
          (error) => handleFirestoreError(error, OperationType.LIST, 'inquiries')
        )
      );
      unsubs.push(
        onSnapshot(
          query(collection(db, 'inquiries'), where('propertyOwnerId', '==', user.uid)),
          (snap) => {
            forMyListings = snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<Inquiry, 'id'>),
            }));
            mergeInquiries();
          },
          (error) => handleFirestoreError(error, OperationType.LIST, 'inquiries')
        )
      );
      unsubs.push(
        onSnapshot(
          query(collection(db, 'alerts'), where('userId', '==', user.uid)),
          (snap) => {
            setAlerts(
              sortByCreatedDesc(
                snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PropertyAlert, 'id'>) }))
              )
            );
          },
          (error) => handleFirestoreError(error, OperationType.LIST, 'alerts')
        )
      );
      unsubs.push(
        onSnapshot(
          query(collection(db, 'notificationLogs'), where('userId', '==', user.uid)),
          (snap) => {
            setNotificationLogs(
              sortByCreatedDesc(
                snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationLog, 'id'>) }))
              )
            );
          },
          (error) => handleFirestoreError(error, OperationType.LIST, 'notificationLogs')
        )
      );
      unsubs.push(
        onSnapshot(
          query(collection(db, 'analyticsEvents'), where('propertyOwnerId', '==', user.uid)),
          (snap) => {
            setAnalyticsEvents(
              sortByCreatedDesc(
                snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AnalyticsEvent, 'id'>) }))
              )
            );
          },
          (error) => handleFirestoreError(error, OperationType.LIST, 'analyticsEvents')
        )
      );
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, user, isOwner]);

  const loginWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in successfully.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in right now.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    }
  };

  const logout = async () => {
    await signOut(auth);
    showToast('Signed out.');
  };

  const value: AppContextValue = {
    user,
    authReady,
    isOwner,
    isAdmin,
    isAuthorizedBroker: isAdmin || isColleague,
    authorizedBrokers,
    userProfile,
    siteSettings,
    properties,
    propertiesLoading,
    inquiries,
    alerts,
    notificationLogs,
    analyticsEvents,
    authError,
    toast,
    showToast,
    loginWithGoogle,
    logout,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
