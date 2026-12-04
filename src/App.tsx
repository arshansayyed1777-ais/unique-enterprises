import { useState } from 'react';
import type { AppView, DashboardModule, ListingType, Property, UnitType } from './types';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomeView } from './components/HomeView';
import { CatalogSection } from './components/CatalogSection';
import { AlertsView } from './components/AlertsView';
import { ContactView } from './components/ContactView';
import { DashboardWorkspace } from './components/DashboardWorkspace';
import { PropertyDetailModal } from './components/PropertyDetailModal';
import { toggleSavedProperty } from './lib/firestoreService';

function UniqueEnterprisesApp() {
  const { user, userProfile, properties, isAdmin, authError, toast, showToast, loginWithGoogle } =
    useApp();

  const [activeView, setActiveView] = useState<AppView>('home');
  const [browseUnit, setBrowseUnit] = useState<UnitType | 'ALL'>('ALL');
  const [browseQuery, setBrowseQuery] = useState('');
  const [dashboardModule, setDashboardModule] = useState<DashboardModule | undefined>(undefined);
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);

  const savedIds = userProfile?.savedPropertyIds || [];

  const handleToggleSave = async (property: Property) => {
    if (!user) {
      showToast('Sign in with Google to save properties to your shortlist.');
      void loginWithGoogle();
      return;
    }
    const currentlySaved = savedIds.includes(property.id);
    await toggleSavedProperty(user.uid, property.id, currentlySaved, property);
    showToast(currentlySaved ? 'Removed from shortlist.' : 'Saved to your shortlist.');
  };

  const handleBrowse = (mode: ListingType, unit: UnitType | 'ALL' = 'ALL', query = '') => {
    setBrowseUnit(unit);
    setBrowseQuery(query);
    setActiveView(mode === 'sell' ? 'buy' : 'rent');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenDashboard = (module: DashboardModule) => {
    setDashboardModule(module);
    setActiveView('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (view: AppView) => {
    if (view === 'buy' || view === 'rent') {
      setBrowseUnit('ALL');
      setBrowseQuery('');
    }
    if (view === 'dashboard') {
      setDashboardModule(isAdmin ? 'admin' : undefined);
    }
    setActiveView(view);
  };

  // Sync open modal with live Firestore property updates (e.g. price/views)
  const liveSelectedProperty = selectedProperty
    ? properties.find((p) => p.id === selectedProperty.id) || selectedProperty
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-white text-neutral-950">
      <Navbar activeView={activeView} onNavigate={handleNavigate} />

      {authError && (
        <div className="bg-neutral-950 text-white text-xs px-4 py-2.5 text-center border-b border-neutral-800">
          Authentication notice: {authError}
        </div>
      )}

      <div className="flex-1">
        {activeView === 'home' && (
          <HomeView
            properties={properties}
            savedIds={savedIds}
            onToggleSave={(p) => void handleToggleSave(p)}
            onSelectProperty={setSelectedProperty}
            onBrowse={handleBrowse}
            onOpenDashboard={handleOpenDashboard}
            onNavigate={handleNavigate}
          />
        )}

        {activeView === 'buy' && (
          <CatalogSection
            key={`sell-${browseUnit}-${browseQuery}`}
            mode="sell"
            properties={properties}
            initialUnit={browseUnit}
            initialQuery={browseQuery}
            savedIds={savedIds}
            onToggleSave={(p) => void handleToggleSave(p)}
            onSelectProperty={setSelectedProperty}
            onSwitchMode={(m) => handleBrowse(m, 'ALL', '')}
            onOpenAlerts={() => handleNavigate('alerts')}
          />
        )}

        {activeView === 'rent' && (
          <CatalogSection
            key={`rent-${browseUnit}-${browseQuery}`}
            mode="rent"
            properties={properties}
            initialUnit={browseUnit}
            initialQuery={browseQuery}
            savedIds={savedIds}
            onToggleSave={(p) => void handleToggleSave(p)}
            onSelectProperty={setSelectedProperty}
            onSwitchMode={(m) => handleBrowse(m, 'ALL', '')}
            onOpenAlerts={() => handleNavigate('alerts')}
          />
        )}

        {activeView === 'alerts' && (
          <AlertsView
            properties={properties}
            savedIds={savedIds}
            onToggleSave={(p) => void handleToggleSave(p)}
            onSelectProperty={setSelectedProperty}
          />
        )}

        {activeView === 'dashboard' && (
          <DashboardWorkspace
            key={dashboardModule || (isAdmin ? 'admin' : 'sell')}
            initialModule={dashboardModule}
            savedIds={savedIds}
            onToggleSave={(p) => void handleToggleSave(p)}
            onSelectProperty={setSelectedProperty}
            onOpenAlertsPage={() => handleNavigate('alerts')}
          />
        )}

        {activeView === 'contact' && <ContactView />}
      </div>

      <Footer onNavigate={handleNavigate} />

      <PropertyDetailModal
        property={liveSelectedProperty}
        onClose={() => setSelectedProperty(null)}
        isSaved={liveSelectedProperty ? savedIds.includes(liveSelectedProperty.id) : false}
        onToggleSave={(p) => void handleToggleSave(p)}
      />

      {/* Subtle bottom-right toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-neutral-950 text-white text-xs font-medium px-4 py-3 border border-neutral-800 shadow-lg max-w-sm"
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <UniqueEnterprisesApp />
      </AppProvider>
    </ErrorBoundary>
  );
}
