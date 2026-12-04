import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AppView } from '../types';
import { useApp } from '../context/AppContext';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'buy', label: 'Buy' },
  { id: 'rent', label: 'Rent' },
  { id: 'alerts', label: 'Alerts' },
  { id: 'dashboard', label: 'Dashboards' },
  { id: 'contact', label: 'Contact' },
];

export function Navbar({ activeView, onNavigate }: NavbarProps) {
  const { user, isAdmin, siteSettings, loginWithGoogle } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLink = (view: AppView) => {
    setMobileOpen(false);
    onNavigate(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrimaryAction = () => {
    setMobileOpen(false);
    if (user) {
      onNavigate('dashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      void loginWithGoogle();
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-neutral-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleLink('home')}
          className="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-neutral-950 whitespace-nowrap shrink-0 cursor-pointer text-left"
        >
          {siteSettings.companyName}
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-neutral-600"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLink(item.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b ${
                  isActive
                    ? 'text-neutral-950 border-neutral-950'
                    : 'border-transparent hover:text-neutral-950 hover:border-neutral-400'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handlePrimaryAction}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-xs font-medium bg-neutral-950 text-white hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            {user ? (isAdmin ? 'Admin Panel' : 'My Portal') : 'Sign In'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 text-neutral-950 border border-neutral-200 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-neutral-200 bg-white px-4 py-4 space-y-1">
          <button
            type="button"
            onClick={() => handleLink('home')}
            className={`w-full text-left px-3 py-3 text-base font-medium min-h-[44px] cursor-pointer ${
              activeView === 'home' ? 'bg-neutral-100 text-neutral-950' : 'text-neutral-700'
            }`}
          >
            Home
          </button>
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleLink(item.id)}
              className={`w-full text-left px-3 py-3 text-base font-medium min-h-[44px] cursor-pointer ${
                activeView === item.id ? 'bg-neutral-100 text-neutral-950' : 'text-neutral-700'
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-3 border-t border-neutral-200">
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="w-full py-3 px-4 bg-neutral-950 text-white text-sm font-medium min-h-[44px] cursor-pointer"
            >
              {user ? (isAdmin ? 'Open Admin Panel' : 'Open My Portal') : 'Sign In with Google'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
