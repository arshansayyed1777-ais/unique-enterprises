import { useState } from 'react';
import { Check, Mail, Send, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  deletePropertyAlert,
  dispatchMatchingAlertsForProperty,
  markNotificationSent,
  toggleAlertActive,
} from '../lib/firestoreService';
import { formatINR, formatTimestampWithTime } from '../lib/format';

export function EmailAlertsAdminPanel() {
  const { alerts, notificationLogs, properties, siteSettings, showToast } = useApp();
  const [selectedPropertyId, setSelectedPropertyId] = useState(
    properties.find((p) => !p.id.startsWith('seed_'))?.id || ''
  );
  const [scanning, setScanning] = useState(false);
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  const liveProperties = properties.filter((p) => !p.id.startsWith('seed_'));

  const handleRunManualScan = async () => {
    const prop = liveProperties.find((p) => p.id === selectedPropertyId);
    if (!prop) {
      showToast('Select a saved live property to scan for matches.');
      return;
    }
    setScanning(true);
    try {
      const count = await dispatchMatchingAlertsForProperty(prop, alerts, siteSettings);
      showToast(
        count > 0
          ? `Matched & queued ${count} email notification${count === 1 ? '' : 's'}.`
          : 'No active subscriber alerts match this listing yet.'
      );
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-medium text-neutral-950">
            Automated Email Match Notifications
          </h2>
          <p className="text-xs text-neutral-500 mt-1">
            New listings automatically evaluate all active client alert rules and log formatted
            match emails ready for dispatch.
          </p>
        </div>
      </div>

      {/* Run Match Scan Toolbar */}
      <div className="border border-neutral-200 bg-neutral-50 p-5 flex flex-col md:flex-row items-stretch md:items-end gap-3">
        <div className="flex-1">
          <label className="block text-xs font-medium text-neutral-700 mb-1">
            Run Automated Match Scan on Existing Listing
          </label>
          <select
            value={selectedPropertyId}
            onChange={(e) => setSelectedPropertyId(e.target.value)}
            className="w-full px-3 py-2.5 text-sm border border-neutral-300 bg-white min-h-[42px]"
          >
            <option value="">Select a live property…</option>
            {liveProperties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} ({p.unitType} · {p.listingType === 'sell' ? 'Sale' : 'Rent'} ·{' '}
                {formatINR(p.price, p.listingType)})
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          disabled={scanning || !selectedPropertyId}
          onClick={() => void handleRunManualScan()}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-neutral-950 text-white text-xs font-medium hover:bg-neutral-800 disabled:opacity-40 cursor-pointer whitespace-nowrap min-h-[42px]"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{scanning ? 'Scanning Alerts…' : 'Match & Queue Emails'}</span>
        </button>
      </div>

      {/* Subscriber Rules Table */}
      <div className="border border-neutral-200 bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-neutral-950">
            Active Alert Subscriptions ({alerts.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50 text-xs text-neutral-500">
                <th className="py-3 px-4 font-medium">Subscriber</th>
                <th className="py-3 px-4 font-medium">Type</th>
                <th className="py-3 px-4 font-medium">Units</th>
                <th className="py-3 px-4 font-medium text-right">Max Budget</th>
                <th className="py-3 px-4 font-medium">Locality</th>
                <th className="py-3 px-4 font-medium text-right">Matched</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {alerts.map((alert) => (
                <tr key={alert.id} className="hover:bg-neutral-50">
                  <td className="py-3 px-4">
                    <p className="font-medium text-neutral-950">{alert.name}</p>
                    <p className="text-xs font-mono text-neutral-500">{alert.email}</p>
                  </td>
                  <td className="py-3 px-4 text-xs capitalize whitespace-nowrap">
                    {alert.listingType === 'both' ? 'Buy & Rent' : alert.listingType}
                  </td>
                  <td className="py-3 px-4 text-xs font-mono whitespace-nowrap">
                    {alert.unitTypes.join(', ')}
                  </td>
                  <td className="py-3 px-4 text-right text-xs font-mono tabular-nums whitespace-nowrap">
                    {alert.maxBudget > 0 ? formatINR(alert.maxBudget) : 'Any'}
                  </td>
                  <td className="py-3 px-4 text-xs text-neutral-700">
                    {alert.preferredLocation || 'Any'}
                  </td>
                  <td className="py-3 px-4 text-right text-xs font-mono tabular-nums">
                    {alert.matchesSent}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void toggleAlertActive(alert.id, !alert.active)}
                        className="px-2.5 py-1 text-xs border border-neutral-300 hover:border-neutral-950 cursor-pointer"
                      >
                        {alert.active ? 'Active' : 'Paused'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void deletePropertyAlert(alert.id)}
                        aria-label="Delete alert"
                        className="p-1.5 border border-neutral-300 hover:bg-neutral-950 hover:text-white cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {alerts.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-neutral-500">
                    No client alert subscriptions yet. Visitors can subscribe via the Alerts page.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Email Dispatch Log */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-neutral-950">
          Notification Dispatch Log ({notificationLogs.length})
        </h3>
        {notificationLogs.length === 0 ? (
          <div className="border border-neutral-200 bg-neutral-50 p-10 text-center text-xs text-neutral-600">
            Triggered match emails appear here whenever a newly published listing matches a
            client&apos;s criteria.
          </div>
        ) : (
          <div className="space-y-3">
            {notificationLogs.map((log) => {
              const expanded = expandedLogId === log.id;
              return (
                <div key={log.id} className="border border-neutral-200 bg-white p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-mono text-neutral-500">
                        {log.deliveryStatus === 'sent' ? 'Sent' : 'Queued'} ·{' '}
                        {formatTimestampWithTime(log.createdAt)} · To {log.recipientEmail}
                      </p>
                      <p className="text-sm font-medium text-neutral-950 truncate">{log.subject}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setExpandedLogId(expanded ? null : log.id)}
                        className="px-3 py-1.5 text-xs border border-neutral-300 hover:border-neutral-950 cursor-pointer"
                      >
                        {expanded ? 'Hide Email' : 'Preview'}
                      </button>
                      <a
                        href={`mailto:${log.recipientEmail}?subject=${encodeURIComponent(
                          log.subject
                        )}&body=${encodeURIComponent(log.bodyPreview)}`}
                        onClick={() => {
                          if (log.deliveryStatus !== 'sent') {
                            void markNotificationSent(log.id);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs bg-neutral-950 text-white hover:bg-neutral-800"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        Send via Mail
                      </a>
                      {log.deliveryStatus !== 'sent' && (
                        <button
                          type="button"
                          onClick={() => void markNotificationSent(log.id)}
                          aria-label="Mark as sent"
                          className="p-1.5 border border-neutral-300 hover:border-neutral-950 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  {expanded && (
                    <pre className="text-xs font-mono whitespace-pre-wrap bg-neutral-50 border border-neutral-200 p-4 text-neutral-800 leading-relaxed">
                      {log.bodyPreview}
                    </pre>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
