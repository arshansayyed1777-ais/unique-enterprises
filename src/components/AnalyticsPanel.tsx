import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AnalyticsEvent, Inquiry, Property } from '../types';
import { PROPERTY_STATUS_LABELS, UNIT_TYPES } from '../types';
import { formatCompactINR, formatINR, formatPricePerSqFt, getLastNDaysKeys } from '../lib/format';

interface AnalyticsPanelProps {
  properties: Property[];
  inquiries: Inquiry[];
  events: AnalyticsEvent[];
  scopeLabel?: string;
}

export function AnalyticsPanel({
  properties,
  inquiries,
  events,
  scopeLabel = 'Portfolio Analytics',
}: AnalyticsPanelProps) {
  const totalViews = useMemo(
    () => properties.reduce((acc, p) => acc + (p.viewsCount || 0), 0),
    [properties]
  );

  const totalListingInquiries = useMemo(
    () =>
      Math.max(
        inquiries.length,
        properties.reduce((acc, p) => acc + (p.inquiriesCount || 0), 0)
      ),
    [properties, inquiries]
  );

  const conversionRate = useMemo(() => {
    if (totalViews <= 0) return '0.0%';
    return `${((totalListingInquiries / totalViews) * 100).toFixed(1)}%`;
  }, [totalViews, totalListingInquiries]);

  const saleValue = useMemo(
    () =>
      properties
        .filter((p) => p.listingType === 'sell')
        .reduce((acc, p) => acc + p.price, 0),
    [properties]
  );

  const monthlyRentVolume = useMemo(
    () =>
      properties
        .filter((p) => p.listingType === 'rent')
        .reduce((acc, p) => acc + p.price, 0),
    [properties]
  );

  // Views & Inquiries grouped by BHK unit type
  const bhkPerformance = useMemo(() => {
    return UNIT_TYPES.map((unit) => {
      const subset = properties.filter((p) => p.unitType === unit);
      return {
        unit,
        listings: subset.length,
        views: subset.reduce((s, p) => s + (p.viewsCount || 0), 0),
        inquiries: subset.reduce((s, p) => s + (p.inquiriesCount || 0), 0),
      };
    });
  }, [properties]);

  // 7-day real-time event trend
  const dailyTrend = useMemo(() => {
    const keys = getLastNDaysKeys(7);
    return keys.map((key) => {
      const dayEvents = events.filter((e) => e.dateKey === key);
      const views = dayEvents.filter((e) => e.eventType === 'view').length;
      const leads = dayEvents.filter((e) => e.eventType === 'inquiry').length;
      const calls = dayEvents.filter((e) => e.eventType === 'call').length;
      return {
        day: key.slice(5), // MM-DD
        views,
        leads,
        calls,
      };
    });
  }, [events]);

  const topListings = useMemo(
    () => [...properties].sort((a, b) => b.viewsCount - a.viewsCount).slice(0, 8),
    [properties]
  );

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-serif text-2xl font-medium text-neutral-950">{scopeLabel}</h2>
        <p className="text-xs text-neutral-500 mt-1">
          Live metrics synchronized from Firestore listing views, client inquiries, and call clicks.
        </p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="border border-neutral-200 bg-white p-5">
          <p className="text-xs text-neutral-500">Total Listing Views</p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-neutral-950 mt-2">
            {totalViews.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-neutral-500 mt-1 font-mono tabular-nums">
            Across {properties.length} listings
          </p>
        </div>

        <div className="border border-neutral-200 bg-white p-5">
          <p className="text-xs text-neutral-500">Total Inquiries</p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-neutral-950 mt-2">
            {totalListingInquiries.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-neutral-500 mt-1 font-mono tabular-nums">
            {inquiries.filter((i) => i.status === 'new').length} new in queue
          </p>
        </div>

        <div className="border border-neutral-200 bg-white p-5">
          <p className="text-xs text-neutral-500">Inquiry Conversion</p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-neutral-950 mt-2">
            {conversionRate}
          </p>
          <p className="text-xs text-neutral-500 mt-1">Inquiries per listing view</p>
        </div>

        <div className="border border-neutral-200 bg-neutral-950 text-white p-5">
          <p className="text-xs text-neutral-400">Active Inventory Value</p>
          <p className="font-mono text-xl sm:text-2xl font-semibold tabular-nums mt-2">
            {saleValue > 0 ? formatCompactINR(saleValue) : formatCompactINR(monthlyRentVolume)}
          </p>
          <p className="text-xs text-neutral-400 mt-1 font-mono tabular-nums">
            {monthlyRentVolume > 0 && saleValue > 0
              ? `+ ${formatCompactINR(monthlyRentVolume)}/mo rent`
              : saleValue > 0
                ? 'Sale portfolio total'
                : 'Monthly rental roll'}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 border border-neutral-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-neutral-950">
                Views &amp; Inquiries by BHK Unit
              </h3>
              <p className="text-xs text-neutral-500">
                Performance comparison across 1BHK, 2BHK, 3BHK, and 4BHK inventory
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-neutral-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-neutral-950 inline-block" /> Views
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-neutral-400 inline-block" /> Inquiries
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bhkPerformance} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" vertical={false} />
                <XAxis
                  dataKey="unit"
                  tick={{ fill: '#525252', fontSize: 12, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: '#d4d4d4' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#737373', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0a0a0a',
                    border: 'none',
                    color: '#ffffff',
                    fontSize: '12px',
                    fontFamily: 'JetBrains Mono',
                  }}
                  cursor={{ fill: '#f5f5f5' }}
                />
                <Bar dataKey="views" name="Views" fill="#0a0a0a" radius={[0, 0, 0, 0]} />
                <Bar dataKey="inquiries" name="Inquiries" fill="#a3a3a3" radius={[0, 0, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 border border-neutral-200 bg-white p-6 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-neutral-950">7-Day Live Event Stream</h3>
            <p className="text-xs text-neutral-500">
              Recorded views and inquiries ({events.length} tracked events)
            </p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyTrend} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" vertical={false} />
                <XAxis
                  dataKey="day"
                  tick={{ fill: '#525252', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: '#d4d4d4' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#737373', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0a0a0a',
                    border: 'none',
                    color: '#ffffff',
                    fontSize: '12px',
                    fontFamily: 'JetBrains Mono',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="views"
                  name="Views"
                  stroke="#0a0a0a"
                  fill="#0a0a0a"
                  fillOpacity={0.12}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="leads"
                  name="Inquiries"
                  stroke="#525252"
                  fill="#525252"
                  fillOpacity={0.18}
                  strokeWidth={1.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Performing Listings Table */}
      <div className="border border-neutral-200 bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-neutral-950">Listing Performance Leaderboard</h3>
          <span className="text-xs font-mono text-neutral-500 tabular-nums">
            Top {topListings.length}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-neutral-200 bg-neutral-50 text-xs text-neutral-500">
                <th className="py-3 px-4 font-medium">Property</th>
                <th className="py-3 px-4 font-medium">Type</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Price</th>
                <th className="py-3 px-4 font-medium text-right">Views</th>
                <th className="py-3 px-4 font-medium text-right">Leads</th>
                <th className="py-3 px-4 font-medium text-right">CTR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {topListings.map((p) => {
                const ctr =
                  p.viewsCount > 0 ? `${((p.inquiriesCount / p.viewsCount) * 100).toFixed(1)}%` : '—';
                return (
                  <tr key={p.id} className="hover:bg-neutral-50 transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-medium text-neutral-950">{p.title}</p>
                      <p className="text-xs text-neutral-500">
                        {p.location} · {formatPricePerSqFt(p.price, p.areaSqFt)}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono whitespace-nowrap">
                      {p.listingType === 'sell' ? 'Sale' : 'Rent'} · {p.unitType}
                    </td>
                    <td className="py-3 px-4 text-xs text-neutral-700 whitespace-nowrap">
                      {PROPERTY_STATUS_LABELS[p.status]}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      {formatINR(p.price, p.listingType)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {p.viewsCount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {p.inquiriesCount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-neutral-600">
                      {ctr}
                    </td>
                  </tr>
                );
              })}
              {topListings.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-neutral-500">
                    No listings yet to analyze.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
