import type { AppView } from '../types';
import { useApp } from '../context/AppContext';
import { formatPhoneDisplay } from '../lib/format';

interface FooterProps {
  onNavigate: (view: AppView) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { siteSettings } = useApp();

  const go = (view: AppView) => {
    onNavigate(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-neutral-950 text-white border-t border-neutral-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-12 border-b border-neutral-800">
          <div className="md:col-span-5 space-y-4">
            <p className="font-serif text-2xl font-semibold tracking-tight text-white">
              {siteSettings.companyName}
            </p>
            <p className="text-sm text-neutral-400 leading-relaxed max-w-md">
              Direct residential brokerage for curated 1BHK, 2BHK, 3BHK, and 4BHK homes across
              verified sale and lease portfolios.
            </p>
            <div className="pt-2 text-sm text-neutral-300">
              <p>
                <span className="text-neutral-500">Founder:</span>{' '}
                <span className="font-medium text-white">{siteSettings.founderName}</span>
              </p>
            </div>
          </div>

          <div className="md:col-span-3 space-y-3">
            <p className="text-xs font-medium text-neutral-400">Navigation</p>
            <ul className="space-y-2.5 text-sm text-neutral-300">
              <li>
                <button
                  type="button"
                  onClick={() => go('buy')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Properties for Sale
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('rent')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Properties for Rent
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('alerts')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Automated Match Alerts
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('dashboard')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Broker & Client Dashboards
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go('contact')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Advisory & Contact
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <p className="text-xs font-medium text-neutral-400">
              Support & Professional Inquiries
            </p>
            <div className="space-y-2">
              {siteSettings.phoneNumbers.map((num) => (
                <a
                  key={num}
                  href={`tel:+91${num.replace(/\D/g, '')}`}
                  className="block font-mono text-sm tabular-nums text-white hover:text-neutral-300 transition-colors"
                >
                  {formatPhoneDisplay(num)}
                </a>
              ))}
            </div>
            <p className="text-xs text-neutral-500 leading-relaxed pt-2">
              {siteSettings.officeAddress}
            </p>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-neutral-500">
          <p>
            © {new Date().getFullYear()} {siteSettings.companyName}. All rights reserved.
          </p>
          <p>
            Founder: {siteSettings.founderName} · Created by {siteSettings.createdBy}
          </p>
        </div>
      </div>
    </footer>
  );
}
