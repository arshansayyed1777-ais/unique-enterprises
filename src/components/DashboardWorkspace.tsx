import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  Bookmark,
  Building2,
  Edit3,
  Home,
  KeyRound,
  LogOut,
  MessageSquare,
  Plus,
  Settings,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  DashboardModule,
  ListingType,
  Property,
  PropertyStatus,
  UserRoleType,
} from '../types';
import { INQUIRY_STATUS_LABELS, PROPERTY_STATUS_LABELS, UNIT_TYPES } from '../types';
import { useApp } from '../context/AppContext';
import {
  clearAllProperties,
  deleteProperty,
  updateProperty,
  updateUserRole,
} from '../lib/firestoreService';
import { formatCompactINR, formatINR, formatPricePerSqFt, formatTimestamp } from '../lib/format';
import { SafeImage } from './SafeImage';
import { PropertyCard } from './PropertyCard';
import { PropertyEditorModal } from './PropertyEditorModal';
import { AnalyticsPanel } from './AnalyticsPanel';
import { LeadTrackerPanel } from './LeadTrackerPanel';
import { EmailAlertsAdminPanel } from './EmailAlertsAdminPanel';
import { SiteSettingsPanel } from './SiteSettingsPanel';
import { AuthorizedBrokersPanel } from './AuthorizedBrokersPanel';

type AdminTab = 'listings' | 'team' | 'leads' | 'alerts' | 'analytics' | 'settings';

interface DashboardWorkspaceProps {
  initialModule?: DashboardModule;
  savedIds: string[];
  onToggleSave: (property: Property) => void;
  onSelectProperty: (property: Property) => void;
  onOpenAlertsPage: () => void;
}

export function DashboardWorkspace({
  initialModule,
  savedIds,
  onToggleSave,
  onSelectProperty,
  onOpenAlertsPage,
}: DashboardWorkspaceProps) {
  const {
    user,
    isOwner,
    isAdmin,
    isAuthorizedBroker,
    authorizedBrokers,
    userProfile,
    properties,
    inquiries,
    alerts,
    notificationLogs,
    analyticsEvents,
    loginWithGoogle,
    logout,
    showToast,
  } = useApp();

  const [activeModule, setActiveModule] = useState<DashboardModule>(
    initialModule || (isAdmin ? 'admin' : isAuthorizedBroker ? 'sell' : 'client')
  );
  const [adminTab, setAdminTab] = useState<AdminTab>('listings');

  // If user signs in as admin while viewing dashboard without an explicit non-admin choice, land on Admin Panel
  useEffect(() => {
    if (isAdmin && !initialModule) {
      setActiveModule('admin');
    }
  }, [isAdmin, initialModule]);
  const [listingFilterType, setListingFilterType] = useState<'all' | ListingType>('all');
  const [listingFilterUnit, setListingFilterUnit] = useState<string>('ALL');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [editorDefaultType, setEditorDefaultType] = useState<ListingType>('sell');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);

  // Quick inline price & description editor inside Admin/Sell/Rent tables
  const [inlineEditId, setInlineEditId] = useState<string | null>(null);
  const [inlinePrice, setInlinePrice] = useState('');
  const [inlineDesc, setInlineDesc] = useState('');
  const [inlineStatus, setInlineStatus] = useState<PropertyStatus>('available');
  const [inlineSaving, setInlineSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openCreateModal = (type: ListingType) => {
    setEditingProperty(null);
    setEditorDefaultType(type);
    setEditorOpen(true);
  };

  const openEditModal = (prop: Property) => {
    setEditingProperty(prop);
    setEditorDefaultType(prop.listingType);
    setEditorOpen(true);
  };

  const startInlineEdit = (prop: Property) => {
    setInlineEditId(prop.id);
    setInlinePrice(String(prop.price));
    setInlineDesc(prop.description);
    setInlineStatus(prop.status);
  };

  const saveInlineEdit = async (prop: Property) => {
    if (prop.id.startsWith('seed_')) {
      showToast('Publish the sample catalog first to edit properties live.');
      return;
    }
    const numPrice = Number(inlinePrice);
    if (!Number.isFinite(numPrice) || numPrice <= 0) {
      showToast('Enter a valid price greater than 0.');
      return;
    }
    if (inlineDesc.trim().length < 10) {
      showToast('Description must be at least 10 characters.');
      return;
    }
    setInlineSaving(true);
    try {
      await updateProperty(
        prop.id,
        {
          price: numPrice,
          description: inlineDesc,
          status: inlineStatus,
        },
        isAdmin
      );
      setInlineEditId(null);
      showToast('Pricing & description updated.');
    } finally {
      setInlineSaving(false);
    }
  };

  const handleDeleteProperty = async (id: string) => {
    if (id.startsWith('seed_')) return;
    await deleteProperty(id);
    setConfirmDeleteId(null);
    showToast('Listing permanently deleted.');
  };

  const handleClearAllProperties = async () => {
    setClearingAll(true);
    try {
      const removed = await clearAllProperties();
      setConfirmClearAll(false);
      showToast(
        removed > 0
          ? `Removed all ${removed} properties from the database.`
          : 'No properties to remove.'
      );
    } finally {
      setClearingAll(false);
    }
  };

  // Filtered subsets for each specialized module
  const adminListings = useMemo(() => {
    return properties.filter((p) => {
      if (listingFilterType !== 'all' && p.listingType !== listingFilterType) return false;
      if (listingFilterUnit !== 'ALL' && p.unitType !== listingFilterUnit) return false;
      return true;
    });
  }, [properties, listingFilterType, listingFilterUnit]);

  const sellProperties = useMemo(
    () =>
      properties.filter(
        (p) => p.listingType === 'sell' && (isAdmin || p.ownerId === user?.uid)
      ),
    [properties, isAdmin, user]
  );

  const rentProperties = useMemo(
    () =>
      properties.filter(
        (p) => p.listingType === 'rent' && (isAdmin || p.ownerId === user?.uid)
      ),
    [properties, isAdmin, user]
  );

  const sellInquiries = useMemo(
    () => inquiries.filter((i) => i.listingType === 'sell'),
    [inquiries]
  );

  const rentInquiries = useMemo(
    () => inquiries.filter((i) => i.listingType === 'rent'),
    [inquiries]
  );

  const savedProperties = useMemo(
    () => properties.filter((p) => savedIds.includes(p.id)),
    [properties, savedIds]
  );

  const mySubmittedInquiries = useMemo(
    () => inquiries.filter((i) => i.userId === user?.uid),
    [inquiries, user]
  );

  // Unauthenticated gate
  if (!user) {
    return (
      <section className="max-w-3xl mx-auto px-4 sm:px-6 py-20">
        <div className="border border-neutral-300 bg-white p-8 sm:p-12 space-y-6">
          <p className="text-xs font-mono text-neutral-500">Unique Enterprises · Workspace</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-neutral-950">
            Sign in to access your dashboard
          </h1>
          <p className="text-sm text-neutral-600 leading-relaxed">
            Access the dedicated <strong>Sell Module</strong>, <strong>Rent Module</strong>,{' '}
            <strong>Buyer / Tenant Portal</strong>, or the <strong>Broker Admin Panel</strong> to
            manage property descriptions, pricing, photos, client leads, automated email alerts,
            and live analytics.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => void loginWithGoogle()}
              className="px-7 py-3 bg-neutral-950 text-white text-sm font-medium hover:bg-neutral-800 transition-colors cursor-pointer min-h-[44px]"
            >
              Continue with Google
            </button>
          </div>
          <p className="text-xs text-neutral-500">
            Sign in with the registered broker account to unlock full site-wide admin controls.
          </p>
        </div>
      </section>
    );
  }

  const renderListingsTable = (rows: Property[], canEditAll: boolean, defaultType: ListingType) => (
    <div className="border border-neutral-200 bg-white overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-neutral-200 bg-neutral-50 text-xs text-neutral-500">
              <th className="py-3 px-4 font-medium">Listing</th>
              <th className="py-3 px-4 font-medium">Module / Unit</th>
              <th className="py-3 px-4 font-medium">Status</th>
              <th className="py-3 px-4 font-medium text-right">Pricing</th>
              <th className="py-3 px-4 font-medium text-right">Views / Leads</th>
              <th className="py-3 px-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {rows.map((p) => {
              const isSeed = p.id.startsWith('seed_');
              const isOwnerRow = p.ownerId === user.uid;
              const editable = !isSeed && isAuthorizedBroker && (canEditAll || isOwnerRow);
              const isInline = inlineEditId === p.id;

              return (
                <tr key={p.id} className="align-top hover:bg-neutral-50/70">
                  <td className="py-3.5 px-4 min-w-[240px]">
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => onSelectProperty(p)}
                        className="w-16 h-12 shrink-0 bg-neutral-100 border border-neutral-200 overflow-hidden cursor-pointer"
                      >
                        <SafeImage
                          src={p.photos[0]}
                          alt={p.title}
                          className="w-full h-full object-cover"
                        />
                      </button>
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => onSelectProperty(p)}
                          className="font-medium text-neutral-950 hover:underline text-left cursor-pointer"
                        >
                          {p.title}
                        </button>
                        <p className="text-xs text-neutral-500">
                          {p.location}, {p.city} · {p.photos.length} photo
                          {p.photos.length === 1 ? '' : 's'}
                          {p.featured ? ' · Featured' : ''}
                          {isSeed ? ' · Preview' : ''}
                        </p>
                        {isInline ? (
                          <textarea
                            rows={2}
                            value={inlineDesc}
                            onChange={(e) => setInlineDesc(e.target.value)}
                            className="mt-2 w-full px-2.5 py-1.5 text-xs border border-neutral-950 bg-white focus:outline-none"
                          />
                        ) : (
                          <p className="text-xs text-neutral-600 line-clamp-1 mt-1 max-w-md">
                            {p.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-4 text-xs font-mono whitespace-nowrap">
                    <span className="text-neutral-950">
                      {p.listingType === 'sell' ? 'Sale' : 'Rent'}
                    </span>{' '}
                    · {p.unitType}
                    <span className="block text-neutral-500 mt-0.5 tabular-nums">
                      {p.areaSqFt.toLocaleString('en-IN')} sq.ft
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                    {isInline ? (
                      <select
                        value={inlineStatus}
                        onChange={(e) => setInlineStatus(e.target.value as PropertyStatus)}
                        className="px-2 py-1 text-xs border border-neutral-950 bg-white"
                      >
                        {(Object.keys(PROPERTY_STATUS_LABELS) as PropertyStatus[]).map((st) => (
                          <option key={st} value={st}>
                            {PROPERTY_STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="font-medium text-neutral-800">
                        {PROPERTY_STATUS_LABELS[p.status]}
                      </span>
                    )}
                  </td>

                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    {isInline ? (
                      <input
                        type="number"
                        min={1}
                        value={inlinePrice}
                        onChange={(e) => setInlinePrice(e.target.value)}
                        className="w-32 px-2 py-1 text-xs font-mono tabular-nums text-right border border-neutral-950 bg-white"
                      />
                    ) : (
                      <>
                        <p className="font-mono font-medium tabular-nums text-neutral-950">
                          {formatINR(p.price, p.listingType)}
                        </p>
                        <p className="text-[11px] font-mono tabular-nums text-neutral-500">
                          {p.listingType === 'sell'
                            ? formatPricePerSqFt(p.price, p.areaSqFt)
                            : `Dep. ${formatCompactINR(p.deposit)}`}
                        </p>
                      </>
                    )}
                  </td>

                  <td className="py-3.5 px-4 text-right text-xs font-mono tabular-nums whitespace-nowrap text-neutral-700">
                    {p.viewsCount} / {p.inquiriesCount}
                  </td>

                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    {isInline ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={inlineSaving}
                          onClick={() => void saveInlineEdit(p)}
                          className="px-2.5 py-1.5 text-xs bg-neutral-950 text-white hover:bg-neutral-800 cursor-pointer"
                        >
                          {inlineSaving ? '…' : 'Save'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setInlineEditId(null)}
                          className="px-2 py-1.5 text-xs border border-neutral-300 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : confirmDeleteId === p.id ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleDeleteProperty(p.id)}
                          className="px-2.5 py-1.5 text-xs bg-neutral-950 text-white cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 text-xs border border-neutral-300 cursor-pointer"
                        >
                          Keep
                        </button>
                      </div>
                    ) : editable ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => startInlineEdit(p)}
                          className="px-2.5 py-1.5 text-xs border border-neutral-300 hover:border-neutral-950 cursor-pointer"
                        >
                          Quick Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          aria-label="Full edit including photos"
                          className="p-1.5 border border-neutral-300 hover:border-neutral-950 cursor-pointer"
                          title="Full edit & photos"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(p.id)}
                          aria-label="Delete listing"
                          className="p-1.5 border border-neutral-300 hover:bg-neutral-950 hover:text-white cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectProperty(p)}
                        className="text-xs text-neutral-600 underline underline-offset-4 cursor-pointer"
                      >
                        View
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="py-12 text-center space-y-3">
                  <p className="text-sm text-neutral-600">No properties listed yet.</p>
                  {isAuthorizedBroker && (
                    <button
                      type="button"
                      onClick={() => openCreateModal(defaultType)}
                      className="px-4 py-2 bg-neutral-950 text-white text-xs font-medium cursor-pointer"
                    >
                      Add First Listing
                    </button>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-neutral-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Sidebar Navigation (240-260px feel on 12-col grid) */}
          <aside className="lg:col-span-3 space-y-6">
            <div className="border border-neutral-200 bg-white p-5 space-y-4">
              <div className="border-b border-neutral-200 pb-4">
                <p className="text-xs font-mono text-neutral-500">
                  {isOwner
                    ? 'Owner Admin · Seat 1 of 3'
                    : isAdmin
                      ? 'Co-Admin · Authorized'
                      : isAuthorizedBroker
                        ? 'Authorized Colleague'
                        : 'Client Account'}
                </p>
                <p className="font-serif text-lg font-medium text-neutral-950 truncate mt-0.5">
                  {user.displayName || 'Member'}
                </p>
              </div>

              <div className="space-y-1" role="tablist" aria-label="Specialized dashboards">
                <p className="text-[11px] font-medium text-neutral-400 px-2 pb-1">
                  Specialized Modules
                </p>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setActiveModule('admin')}
                    className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium text-left cursor-pointer min-h-[42px] transition-colors ${
                      activeModule === 'admin'
                        ? 'bg-neutral-950 text-white'
                        : 'text-neutral-700 hover:bg-neutral-100'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Building2 className="w-4 h-4" />
                      Admin Panel
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setActiveModule('sell')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium text-left cursor-pointer min-h-[42px] transition-colors ${
                    activeModule === 'sell'
                      ? 'bg-neutral-950 text-white'
                      : 'text-neutral-700 hover:bg-neutral-100'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Home className="w-4 h-4" />
                    Sell Dashboard
                  </span>
                  <span className="text-xs font-mono tabular-nums opacity-70">
                    {sellProperties.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModule('rent')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium text-left cursor-pointer min-h-[42px] transition-colors ${
                    activeModule === 'rent'
                      ? 'bg-neutral-950 text-white'
                      : 'text-neutral-700 hover:bg-neutral-100'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <KeyRound className="w-4 h-4" />
                    Rent Dashboard
                  </span>
                  <span className="text-xs font-mono tabular-nums opacity-70">
                    {rentProperties.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModule('client')}
                  className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium text-left cursor-pointer min-h-[42px] transition-colors ${
                    activeModule === 'client'
                      ? 'bg-neutral-950 text-white'
                      : 'text-neutral-700 hover:bg-neutral-100'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Bookmark className="w-4 h-4" />
                    Client Portal
                  </span>
                  <span className="text-xs font-mono tabular-nums opacity-70">
                    {savedProperties.length}
                  </span>
                </button>
              </div>

              <div className="pt-3 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-neutral-600 hover:text-neutral-950 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </div>

            {/* Admin Sub-Navigation */}
            {activeModule === 'admin' && isAdmin && (
              <div className="border border-neutral-200 bg-white p-4 space-y-1">
                <p className="text-[11px] font-medium text-neutral-400 px-2 pb-1">
                  Admin Controls
                </p>
                {(
                  [
                    { id: 'listings', label: 'Listings & Photos', icon: Building2, count: properties.length },
                    ...(isOwner
                      ? [{ id: 'team' as const, label: 'Add Admins (3 Max)', icon: Users, count: 1 + authorizedBrokers.length }]
                      : []),
                    { id: 'leads', label: 'Lead Tracker CRM', icon: MessageSquare, count: inquiries.length },
                    { id: 'alerts', label: 'Email Match Alerts', icon: Bell, count: alerts.length },
                    { id: 'analytics', label: 'Live Analytics', icon: BarChart3, count: undefined },
                    { id: 'settings', label: 'Site Content', icon: Settings, count: undefined },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setAdminTab(item.id)}
                      className={`w-full flex items-center justify-between px-3 py-2 text-xs font-medium cursor-pointer min-h-[38px] ${
                        adminTab === item.id
                          ? 'bg-neutral-100 text-neutral-950 font-semibold'
                          : 'text-neutral-600 hover:text-neutral-950 hover:bg-neutral-50'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <Icon className="w-3.5 h-3.5" />
                        {item.label}
                      </span>
                      {item.count !== undefined && (
                        <span className="font-mono tabular-nums text-neutral-500">
                          {item.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Main Workspace Viewport */}
          <main className="lg:col-span-9 space-y-8 min-w-0">
            {/* ─── ADMIN BROKER PANEL ─────────────────────────────────────────── */}
            {activeModule === 'admin' && isAdmin && (
              <>
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-neutral-200">
                  <div>
                    <p className="text-xs font-mono text-neutral-500">
                      Dashboards / Admin Broker Console
                    </p>
                    <h1 className="font-serif text-3xl font-medium tracking-tight text-neutral-950 mt-1">
                      Full Brokerage Control
                    </h1>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => setAdminTab('team')}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 border text-xs font-medium cursor-pointer whitespace-nowrap min-h-[40px] transition-colors ${
                          adminTab === 'team'
                            ? 'bg-neutral-950 text-white border-neutral-950'
                            : 'bg-white text-neutral-950 border-neutral-950 hover:bg-neutral-100'
                        }`}
                      >
                        <Users className="w-3.5 h-3.5" /> Add Admin ({1 + authorizedBrokers.length}/3)
                      </button>
                    )}
                    {properties.length > 0 &&
                      (confirmClearAll ? (
                        <div className="inline-flex items-center gap-1.5 border border-neutral-950 bg-white px-2.5 py-1.5">
                          <span className="text-xs font-medium">Delete all?</span>
                          <button
                            type="button"
                            disabled={clearingAll}
                            onClick={() => void handleClearAllProperties()}
                            className="px-2.5 py-1 bg-neutral-950 text-white text-xs cursor-pointer"
                          >
                            {clearingAll ? '…' : 'Yes'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmClearAll(false)}
                            className="px-2 py-1 text-xs border border-neutral-300 cursor-pointer"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmClearAll(true)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 border border-neutral-300 bg-white text-neutral-800 text-xs font-medium hover:border-neutral-950 cursor-pointer whitespace-nowrap min-h-[40px]"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Remove All
                        </button>
                      ))}
                    <button
                      type="button"
                      onClick={() => openCreateModal('sell')}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-neutral-950 text-white text-xs font-medium hover:bg-neutral-800 cursor-pointer whitespace-nowrap min-h-[40px]"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Listing
                    </button>
                  </div>
                </div>

                {/* Quick horizontal admin tabs (always visible on mobile & desktop) */}
                <div className="flex flex-wrap gap-1.5 border-b border-neutral-200 pb-4">
                  {(
                    [
                      { id: 'listings', label: 'Listings' },
                      ...(isOwner
                        ? [{ id: 'team' as const, label: `Admins (${1 + authorizedBrokers.length}/3)` }]
                        : []),
                      { id: 'leads', label: `Leads (${inquiries.length})` },
                      { id: 'alerts', label: `Alerts (${alerts.length})` },
                      { id: 'analytics', label: 'Analytics' },
                      { id: 'settings', label: 'Site Content' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setAdminTab(t.id)}
                      className={`px-3.5 py-2 text-xs font-medium border cursor-pointer whitespace-nowrap min-h-[38px] transition-colors ${
                        adminTab === t.id
                          ? 'bg-neutral-950 text-white border-neutral-950'
                          : 'bg-white text-neutral-700 border-neutral-300 hover:border-neutral-950'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {adminTab === 'listings' && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div className="border border-neutral-200 bg-white p-4">
                        <p className="text-xs text-neutral-500">Total Listings</p>
                        <p className="font-mono text-2xl font-semibold tabular-nums mt-1">
                          {properties.length}
                        </p>
                      </div>
                      <div className="border border-neutral-200 bg-white p-4">
                        <p className="text-xs text-neutral-500">Open Leads</p>
                        <p className="font-mono text-2xl font-semibold tabular-nums mt-1">
                          {inquiries.filter((i) => i.status !== 'closed_lost' && i.status !== 'closed_won').length}
                        </p>
                      </div>
                      <div className="border border-neutral-200 bg-white p-4">
                        <p className="text-xs text-neutral-500">Active Alerts</p>
                        <p className="font-mono text-2xl font-semibold tabular-nums mt-1">
                          {alerts.filter((a) => a.active).length}
                        </p>
                      </div>
                      <div className="border border-neutral-200 bg-white p-4">
                        <p className="text-xs text-neutral-500">Match Emails</p>
                        <p className="font-mono text-2xl font-semibold tabular-nums mt-1">
                          {notificationLogs.length}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="inline-flex border border-neutral-300 bg-white p-0.5">
                        {(
                          [
                            { id: 'all', label: 'All' },
                            { id: 'sell', label: 'For Sale' },
                            { id: 'rent', label: 'For Rent' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setListingFilterType(opt.id)}
                            className={`px-3 py-1.5 text-xs font-medium cursor-pointer ${
                              listingFilterType === opt.id
                                ? 'bg-neutral-950 text-white'
                                : 'text-neutral-600 hover:text-neutral-950'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {(['ALL', ...UNIT_TYPES] as const).map((u) => (
                          <button
                            key={u}
                            type="button"
                            onClick={() => setListingFilterUnit(u)}
                            className={`px-2.5 py-1.5 text-xs font-mono border cursor-pointer ${
                              listingFilterUnit === u
                                ? 'bg-neutral-950 text-white border-neutral-950'
                                : 'bg-white text-neutral-700 border-neutral-300'
                            }`}
                          >
                            {u}
                          </button>
                        ))}
                      </div>
                    </div>

                    {renderListingsTable(adminListings, true, 'sell')}
                  </div>
                )}

                {adminTab === 'team' && <AuthorizedBrokersPanel />}

                {adminTab === 'leads' && (
                  <LeadTrackerPanel
                    inquiries={inquiries}
                    canManage={true}
                    canDelete={true}
                  />
                )}

                {adminTab === 'alerts' && <EmailAlertsAdminPanel />}

                {adminTab === 'analytics' && (
                  <AnalyticsPanel
                    properties={properties}
                    inquiries={inquiries}
                    events={analyticsEvents}
                    scopeLabel="Real-Time Portfolio Analytics"
                  />
                )}

                {adminTab === 'settings' && <SiteSettingsPanel />}
              </>
            )}

            {/* Non-admin trying to view admin module */}
            {activeModule === 'admin' && !isAdmin && (
              <div className="border border-neutral-200 bg-white p-8 space-y-3">
                <h2 className="font-serif text-2xl font-medium">Broker Admin Access Required</h2>
                <p className="text-sm text-neutral-600">
                  Full site administration is restricted to authorized Unique Enterprises broker
                  accounts. Use the Sell Dashboard, Rent Dashboard, or Client Portal to manage your
                  own listings, leads, and alerts.
                </p>
              </div>
            )}

            {/* ─── SPECIALIZED SELL MODULE DASHBOARD ──────────────────────────── */}
            {activeModule === 'sell' && (
              <div className="space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-neutral-200">
                  <div>
                    <p className="text-xs font-mono text-neutral-500">
                      Dashboards / Sell Module
                    </p>
                    <h1 className="font-serif text-3xl font-medium tracking-tight text-neutral-950 mt-1">
                      Sales &amp; Seller Dashboard
                    </h1>
                    <p className="text-xs text-neutral-600 mt-1">
                      Manage sale mandates, capital valuations, price per sq.ft., and buyer leads.
                    </p>
                  </div>
                  {isAuthorizedBroker && (
                    <button
                      type="button"
                      onClick={() => openCreateModal('sell')}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-neutral-950 text-white text-xs font-medium hover:bg-neutral-800 cursor-pointer whitespace-nowrap min-h-[42px]"
                    >
                      <Plus className="w-3.5 h-3.5" /> List Property for Sale
                    </button>
                  )}
                </div>

                {!isAuthorizedBroker && (
                  <div className="border border-neutral-300 bg-white p-5 text-xs text-neutral-700 leading-relaxed">
                    Property publishing is restricted to the 3 authorized Unique Enterprises
                    brokers. To list a property for sale, please contact our advisory desk by phone.
                  </div>
                )}

                {/* Specialized Sales KPIs */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="border border-neutral-200 bg-white p-5">
                    <p className="text-xs text-neutral-500">Capital Inventory</p>
                    <p className="font-mono text-2xl font-semibold tabular-nums mt-1.5">
                      {formatCompactINR(sellProperties.reduce((s, p) => s + p.price, 0))}
                    </p>
                  </div>
                  <div className="border border-neutral-200 bg-white p-5">
                    <p className="text-xs text-neutral-500">Avg. Rate / sq.ft</p>
                    <p className="font-mono text-2xl font-semibold tabular-nums mt-1.5">
                      {sellProperties.length > 0
                        ? `₹${Math.round(
                            sellProperties.reduce((s, p) => s + p.price / p.areaSqFt, 0) /
                              sellProperties.length
                          ).toLocaleString('en-IN')}`
                        : '—'}
                    </p>
                  </div>
                  <div className="border border-neutral-200 bg-white p-5">
                    <p className="text-xs text-neutral-500">Under Offer / Sold</p>
                    <p className="font-mono text-2xl font-semibold tabular-nums mt-1.5">
                      {sellProperties.filter((p) => p.status === 'under_offer' || p.status === 'sold').length}
                    </p>
                  </div>
                  <div className="border border-neutral-200 bg-white p-5">
                    <p className="text-xs text-neutral-500">Buyer Inquiries</p>
                    <p className="font-mono text-2xl font-semibold tabular-nums mt-1.5">
                      {sellInquiries.length}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <h2 className="font-serif text-xl font-medium">Sale Inventory</h2>
                  {renderListingsTable(sellProperties, isAdmin, 'sell')}
                </div>

                <LeadTrackerPanel
                  inquiries={sellInquiries}
                  canManage={true}
                  canDelete={isAdmin}
                  title="Buyer Inquiries"
                  subtitle="Leads specifically inquiring about properties for sale."
                />
              </div>
            )}

            {/* ─── SPECIALIZED RENT MODULE DASHBOARD ──────────────────────────── */}
            {activeModule === 'rent' && (
              <div className="space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-neutral-200">
                  <div>
                    <p className="text-xs font-mono text-neutral-500">
                      Dashboards / Rent Module
                    </p>
                    <h1 className="font-serif text-3xl font-medium tracking-tight text-neutral-950 mt-1">
                      Rent &amp; Landlord Dashboard
                    </h1>
                    <p className="text-xs text-neutral-600 mt-1">
                      Track monthly rent rolls, security deposits, occupancy, and tenant site visits.
                    </p>
                  </div>
                  {isAuthorizedBroker && (
                    <button
                      type="button"
                      onClick={() => openCreateModal('rent')}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-neutral-950 text-white text-xs font-medium hover:bg-neutral-800 cursor-pointer whitespace-nowrap min-h-[42px]"
                    >
                      <Plus className="w-3.5 h-3.5" /> List Property for Rent
                    </button>
                  )}
                </div>

                {!isAuthorizedBroker && (
                  <div className="border border-neutral-300 bg-white p-5 text-xs text-neutral-700 leading-relaxed">
                    Property publishing is restricted to the 3 authorized Unique Enterprises
                    brokers. To list a property for rent, please contact our advisory desk by phone.
                  </div>
                )}

                {/* Specialized Rental KPIs */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="border border-neutral-200 bg-white p-5">
                    <p className="text-xs text-neutral-500">Monthly Rent Roll</p>
                    <p className="font-mono text-2xl font-semibold tabular-nums mt-1.5">
                      {formatCompactINR(rentProperties.reduce((s, p) => s + p.price, 0))}
                    </p>
                  </div>
                  <div className="border border-neutral-200 bg-white p-5">
                    <p className="text-xs text-neutral-500">Total Deposits</p>
                    <p className="font-mono text-2xl font-semibold tabular-nums mt-1.5">
                      {formatCompactINR(rentProperties.reduce((s, p) => s + (p.deposit || 0), 0))}
                    </p>
                  </div>
                  <div className="border border-neutral-200 bg-white p-5">
                    <p className="text-xs text-neutral-500">Ready to Lease</p>
                    <p className="font-mono text-2xl font-semibold tabular-nums mt-1.5">
                      {rentProperties.filter((p) => p.status === 'available').length} / {rentProperties.length}
                    </p>
                  </div>
                  <div className="border border-neutral-200 bg-white p-5">
                    <p className="text-xs text-neutral-500">Tenant Inquiries</p>
                    <p className="font-mono text-2xl font-semibold tabular-nums mt-1.5">
                      {rentInquiries.length}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <h2 className="font-serif text-xl font-medium">Rental Inventory</h2>
                  {renderListingsTable(rentProperties, isAdmin, 'rent')}
                </div>

                <LeadTrackerPanel
                  inquiries={rentInquiries}
                  canManage={true}
                  canDelete={isAdmin}
                  title="Tenant Inquiries"
                  subtitle="Prospective tenants inquiring about active leases."
                />
              </div>
            )}

            {/* ─── BUYER / TENANT CLIENT PORTAL ───────────────────────────────── */}
            {activeModule === 'client' && (
              <div className="space-y-10">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-neutral-200">
                  <div>
                    <p className="text-xs font-mono text-neutral-500">
                      Dashboards / Client Portal
                    </p>
                    <h1 className="font-serif text-3xl font-medium tracking-tight text-neutral-950 mt-1">
                      Saved Homes &amp; Inquiries
                    </h1>
                  </div>
                  {userProfile && (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-neutral-500">Primary profile:</span>
                      <select
                        value={userProfile.userType}
                        onChange={(e) => {
                          const next = e.target.value as UserRoleType;
                          void updateUserRole(user.uid, next).then(() =>
                            showToast(`Profile updated to ${next}.`)
                          );
                        }}
                        className="px-3 py-2 border border-neutral-300 bg-white font-medium capitalize"
                      >
                        <option value="buyer">Buyer / Tenant</option>
                        <option value="seller">Property Seller</option>
                        <option value="landlord">Landlord</option>
                      </select>
                    </div>
                  )}
                </div>

                {/* Saved Shortlist */}
                <div className="space-y-4">
                  <h2 className="font-serif text-xl font-medium">
                    Saved Shortlist ({savedProperties.length})
                  </h2>
                  {savedProperties.length === 0 ? (
                    <div className="border border-neutral-200 bg-white p-8 text-center text-sm text-neutral-600">
                      Bookmark any property while browsing to compare and track it here.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {savedProperties.map((p) => (
                        <PropertyCard
                          key={p.id}
                          property={p}
                          isSaved={true}
                          onToggleSave={onToggleSave}
                          onSelect={onSelectProperty}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Submitted Inquiries */}
                <div className="space-y-4">
                  <h2 className="font-serif text-xl font-medium">
                    Your Inquiries ({mySubmittedInquiries.length})
                  </h2>
                  {mySubmittedInquiries.length === 0 ? (
                    <div className="border border-neutral-200 bg-white p-8 text-center text-sm text-neutral-600">
                      Inquiries you submit will show live broker status updates here.
                    </div>
                  ) : (
                    <div className="border border-neutral-200 bg-white divide-y divide-neutral-200">
                      {mySubmittedInquiries.map((inq) => (
                        <div
                          key={inq.id}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                        >
                          <div>
                            <p className="font-medium text-neutral-950">{inq.propertyTitle}</p>
                            <p className="text-xs text-neutral-500">
                              Submitted {formatTimestamp(inq.createdAt)} · {inq.unitType}
                            </p>
                          </div>
                          <span className="text-xs font-mono font-medium text-neutral-950">
                            {INQUIRY_STATUS_LABELS[inq.status]}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Client Email Alerts */}
                <div className="flex items-center justify-between border border-neutral-200 bg-white p-5">
                  <div>
                    <p className="text-sm font-medium text-neutral-950">
                      Automated Match Alerts ({alerts.length})
                    </p>
                    <p className="text-xs text-neutral-500">
                      Manage email notifications for new 1BHK–4BHK listings.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenAlertsPage}
                    className="px-4 py-2 text-xs font-medium bg-neutral-950 text-white hover:bg-neutral-800 cursor-pointer"
                  >
                    Manage Alerts
                  </button>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      <PropertyEditorModal
        open={editorOpen}
        editingProperty={editingProperty}
        defaultListingType={editorDefaultType}
        onClose={() => {
          setEditorOpen(false);
          setEditingProperty(null);
        }}
      />
    </div>
  );
}
