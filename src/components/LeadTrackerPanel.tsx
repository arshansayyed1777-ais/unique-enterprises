import { useMemo, useState } from 'react';
import { Mail, Phone, Search, Trash2 } from 'lucide-react';
import type { Inquiry, InquiryStatus } from '../types';
import { INQUIRY_STATUS_LABELS } from '../types';
import { deleteInquiry, updateInquiryStatus } from '../lib/firestoreService';
import { formatPhoneDisplay, formatTimestampWithTime } from '../lib/format';
import { useApp } from '../context/AppContext';

interface LeadTrackerPanelProps {
  inquiries: Inquiry[];
  canManage: boolean;
  canDelete: boolean;
  title?: string;
  subtitle?: string;
}

const STATUS_KEYS: InquiryStatus[] = [
  'new',
  'contacted',
  'site_visit',
  'negotiation',
  'closed_won',
  'closed_lost',
];

export function LeadTrackerPanel({
  inquiries,
  canManage,
  canDelete,
  title = 'Client Inquiry Tracker',
  subtitle = 'Track incoming buyer, tenant, and consultation leads through every stage.',
}: LeadTrackerPanelProps) {
  const { showToast } = useApp();
  const [statusFilter, setStatusFilter] = useState<InquiryStatus | 'ALL'>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'sell' | 'rent' | 'general'>('ALL');
  const [search, setSearch] = useState('');
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const statusCounts = useMemo(() => {
    const map: Record<string, number> = { ALL: inquiries.length };
    for (const k of STATUS_KEYS) map[k] = 0;
    for (const inq of inquiries) {
      map[inq.status] = (map[inq.status] || 0) + 1;
    }
    return map;
  }, [inquiries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inquiries.filter((inq) => {
      if (statusFilter !== 'ALL' && inq.status !== statusFilter) return false;
      if (typeFilter !== 'ALL' && inq.listingType !== typeFilter) return false;
      if (q) {
        const hay = `${inq.clientName} ${inq.clientEmail} ${inq.clientPhone} ${inq.propertyTitle} ${inq.message}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [inquiries, statusFilter, typeFilter, search]);

  const handleStatusChange = async (inq: Inquiry, nextStatus: InquiryStatus) => {
    setSavingId(inq.id);
    try {
      const notes = draftNotes[inq.id] ?? inq.brokerNotes ?? '';
      await updateInquiryStatus(inq.id, nextStatus, notes);
      showToast(`Lead updated to ${INQUIRY_STATUS_LABELS[nextStatus]}.`);
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveNotes = async (inq: Inquiry) => {
    setSavingId(inq.id);
    try {
      const notes = draftNotes[inq.id] ?? inq.brokerNotes ?? '';
      await updateInquiryStatus(inq.id, inq.status, notes);
      showToast('Broker notes saved.');
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setSavingId(id);
    try {
      await deleteInquiry(id);
      showToast('Inquiry removed.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-medium text-neutral-950">{title}</h2>
        <p className="text-xs text-neutral-500 mt-1">{subtitle}</p>
      </div>

      {/* Stage summary filter strip */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setStatusFilter('ALL')}
          className={`px-3 py-2 text-xs font-medium border cursor-pointer min-h-[38px] ${
            statusFilter === 'ALL'
              ? 'bg-neutral-950 text-white border-neutral-950'
              : 'bg-white text-neutral-700 border-neutral-300 hover:border-neutral-950'
          }`}
        >
          All ({statusCounts.ALL})
        </button>
        {STATUS_KEYS.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setStatusFilter(key)}
            className={`px-3 py-2 text-xs font-medium border cursor-pointer min-h-[38px] font-mono tabular-nums ${
              statusFilter === key
                ? 'bg-neutral-950 text-white border-neutral-950'
                : 'bg-white text-neutral-700 border-neutral-300 hover:border-neutral-950'
            }`}
          >
            {INQUIRY_STATUS_LABELS[key]} ({statusCounts[key]})
          </button>
        ))}
      </div>

      {/* Search & type filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search client name, email, phone, or listing…"
            className="w-full pl-10 pr-3 py-2.5 text-sm border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[42px]"
          />
        </div>
        <select
          aria-label="Filter by module"
          value={typeFilter}
          onChange={(e) =>
            setTypeFilter(e.target.value as 'ALL' | 'sell' | 'rent' | 'general')
          }
          className="px-3.5 py-2.5 text-sm border border-neutral-300 bg-white min-h-[42px]"
        >
          <option value="ALL">All Modules</option>
          <option value="sell">Sale Inquiries</option>
          <option value="rent">Rental Inquiries</option>
          <option value="general">General Advisory</option>
        </select>
      </div>

      {/* Leads List */}
      {filtered.length === 0 ? (
        <div className="border border-neutral-200 bg-neutral-50 py-14 px-6 text-center space-y-2">
          <p className="font-serif text-xl text-neutral-950">No client inquiries found</p>
          <p className="text-xs text-neutral-600">
            New property inquiries submitted from the storefront or contact page will appear here
            in real time.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((inq) => {
            const noteVal = draftNotes[inq.id] ?? inq.brokerNotes ?? '';
            const isTerminal =
              inq.status === 'closed_won' || inq.status === 'closed_lost';
            const lockedForOwner = isTerminal && !canDelete;

            return (
              <div
                key={inq.id}
                className="border border-neutral-200 bg-white p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-neutral-500">
                      <span className="font-mono text-neutral-950 font-medium">
                        {INQUIRY_STATUS_LABELS[inq.status]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {inq.listingType === 'sell'
                          ? 'For Sale'
                          : inq.listingType === 'rent'
                            ? 'For Rent'
                            : 'General'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{inq.unitType}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatTimestampWithTime(inq.createdAt)}
                      </span>
                    </div>
                    <h3 className="font-serif text-xl font-medium text-neutral-950">
                      {inq.clientName}
                    </h3>
                    <p className="text-sm text-neutral-700">
                      Property: <span className="font-medium">{inq.propertyTitle}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={`tel:+91${inq.clientPhone.replace(/\D/g, '')}`}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono border border-neutral-300 hover:border-neutral-950 transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {formatPhoneDisplay(inq.clientPhone)}
                    </a>
                    <a
                      href={`mailto:${inq.clientEmail}?subject=${encodeURIComponent(
                        `Re: ${inq.propertyTitle} — Unique Enterprises`
                      )}`}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs border border-neutral-300 hover:border-neutral-950 transition-colors"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      Email
                    </a>
                    {canDelete && (
                      <button
                        type="button"
                        disabled={savingId === inq.id}
                        onClick={() => void handleDelete(inq.id)}
                        aria-label="Delete inquiry"
                        className="p-2 border border-neutral-300 text-neutral-600 hover:bg-neutral-950 hover:text-white cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-sm text-neutral-700 leading-relaxed bg-neutral-50 border border-neutral-200 p-3.5">
                  {inq.message}
                  {inq.preferredVisitDate && (
                    <span className="block text-xs font-mono text-neutral-500 mt-2">
                      Preferred site visit: {inq.preferredVisitDate}
                    </span>
                  )}
                </p>

                {canManage && (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-neutral-200 items-end">
                    <div className="md:col-span-3">
                      <label className="block text-xs text-neutral-500 mb-1">
                        Pipeline Stage
                      </label>
                      <select
                        disabled={savingId === inq.id || lockedForOwner}
                        value={inq.status}
                        onChange={(e) =>
                          void handleStatusChange(inq, e.target.value as InquiryStatus)
                        }
                        className="w-full px-3 py-2 text-xs font-medium border border-neutral-300 bg-white min-h-[38px]"
                      >
                        {STATUS_KEYS.map((st) => (
                          <option key={st} value={st}>
                            {INQUIRY_STATUS_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="md:col-span-7">
                      <label className="block text-xs text-neutral-500 mb-1">
                        Private Broker Notes
                      </label>
                      <input
                        type="text"
                        disabled={lockedForOwner}
                        value={noteVal}
                        onChange={(e) =>
                          setDraftNotes((prev) => ({ ...prev, [inq.id]: e.target.value }))
                        }
                        placeholder="Add follow-up date, budget feedback, or negotiation notes…"
                        className="w-full px-3 py-2 text-xs border border-neutral-300 focus:border-neutral-950 focus:outline-none min-h-[38px]"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <button
                        type="button"
                        disabled={savingId === inq.id || lockedForOwner}
                        onClick={() => void handleSaveNotes(inq)}
                        className="w-full py-2 px-3 text-xs font-medium bg-neutral-950 text-white hover:bg-neutral-800 disabled:opacity-40 cursor-pointer min-h-[38px]"
                      >
                        {savingId === inq.id ? 'Saving…' : 'Save Note'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
