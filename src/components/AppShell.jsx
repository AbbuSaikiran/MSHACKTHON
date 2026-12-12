import React, { useEffect, useState } from 'react';
import {
  Building2,
  ChevronDown,
  ClipboardList,
  Download,
  Home,
  Languages,
  Layers,
  LayoutDashboard,
  LogIn,
  LogOut,
  Mic,
  Monitor,
  Package,
  ScanSearch,
  Search,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sprout,
  Tractor,
  User,
  Warehouse,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from './BrandLogo';
import { OnboardingFlow } from './OnboardingFlow';
import { FarmerPortal } from './FarmerPortal';
import { BuyerPortal } from './BuyerPortal';
import { CollectionCentrePortal } from './CollectionCentrePortal';
import { AdminPortal } from './AdminPortal';
import { ScreenExplorerBoard } from './ScreenExplorerBoard';
import { GoogleTranslateWidget, SUPPORTED_LANGUAGES } from './GoogleTranslateWidget';
import { FloatingVoiceNav } from './FloatingVoiceNav';
import { PersistentLiveBar } from './PersistentLiveBar';
import { TranslatePage } from '../pages/Translate';

export function AppShell() {
  const {
    apiStatus,
    syncFromBackend,
    googleLang,
    changeLanguage,
    stage,
    setStage,
    role,
    switchRoleQuick,
    t,
    viewMode,
    setViewMode,
    farmerTab,
    setFarmerTab,
    buyerTab,
    setBuyerTab,
    centreTab,
    setCentreTab,
    adminTab,
    setAdminTab,
    showToast,
    toast,
    authUser,
    logout,
    cart,
  } = useApp();

  const [installPrompt, setInstallPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
    setIsInstalled(standalone);

    const handleInstallPrompt = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    const handleInstalled = () => {
      setInstallPrompt(null);
      setIsInstalled(true);
    };

    window.addEventListener('beforeinstallprompt', handleInstallPrompt);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    if (!installPrompt) {
      showToast('In Chrome, open the menu ⋮ and choose “Install Panta Setu”.', 'info');
      return;
    }

    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      setInstallPrompt(null);
      if (choice.outcome === 'accepted') setIsInstalled(true);
    } catch (error) {
      console.error('App installation prompt failed:', error);
      showToast('Could not open the install prompt. Try installing from the Chrome menu.', 'error');
    }
  };
  // Bottom navigation items based on active role
  const getBottomNav = () => {
    if (role === 'farmer') {
      return {
        current: farmerTab,
        onSelect: setFarmerTab,
        items: [
          { id: 'home', label: t.home, icon: Home },
          { id: 'crops', label: t.myCrops, icon: Sprout },
          { id: 'voice', label: t.voice, icon: Mic, fab: true },
          { id: 'quality', label: 'YOLO Test', icon: ScanSearch },
          { id: 'orders', label: t.orders, icon: ClipboardList },
          { id: 'profile', label: t.profile, icon: User },
        ],
      };
    }
    if (role === 'buyer') {
      return {
        current: buyerTab,
        onSelect: setBuyerTab,
        items: [
          { id: 'home', label: t.home, icon: Home },
          { id: 'search', label: t.search, icon: Search },
          { id: 'voice', label: t.voice, icon: Mic, fab: true },
          { id: 'orders', label: t.orders, icon: Package },
          { id: 'profile', label: t.profile, icon: User },
        ],
      };
    }
    if (role === 'centre') {
      return {
        current: centreTab,
        onSelect: setCentreTab,
        items: [
          { id: 'home', label: t.home, icon: Home },
          { id: 'receiving', label: t.receiving, icon: ClipboardList },
          { id: 'inventory', label: t.inventory, icon: Warehouse },
          { id: 'quality', label: 'YOLO QC', icon: ScanSearch },
          { id: 'orders', label: 'Dispatch', icon: Package },
        ],
      };
    }
    return {
      current: adminTab,
      onSelect: setAdminTab,
      items: [
        { id: 'overview', label: t.dashboard, icon: LayoutDashboard },
        { id: 'users', label: t.users, icon: User },
        { id: 'crops', label: 'Crops', icon: Sprout },
        { id: 'orders', label: t.orders, icon: ClipboardList },
        { id: 'reports', label: 'Chain', icon: ShieldCheck },
      ],
    };
  };

  const navConfig = getBottomNav();
  const isPhoneFrame = viewMode === 'mobile-frame';
  const isScreensBoard = viewMode === 'screens';
  const isTranslatePage = viewMode === 'translate';

  const renderMainPortal = () => {
    if (isTranslatePage) return <TranslatePage />;
    if (isScreensBoard) return <ScreenExplorerBoard />;
    if (stage !== 'app') return <OnboardingFlow />;
    if (role === 'farmer') return <FarmerPortal />;
    if (role === 'buyer') return <BuyerPortal />;
    if (role === 'centre') return <CollectionCentrePortal />;
    return <AdminPortal />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F5] overflow-x-hidden">
      {/* GLOBAL RESPONSIVE TOP UTILITY BAR (Website Header + Mode Switcher) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#E2EBE0] shadow-2xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 h-16 flex items-center justify-between gap-2">
          {/* Logo -> returns to First Landing Page */}
          <button
            onClick={() => {
              if (viewMode === 'screens' || viewMode === 'translate') setViewMode('responsive');
              setStage('splash');
            }}
            className="text-left cursor-pointer hover:opacity-90 transition shrink-0"
            title="Go to First Page"
          >
            <BrandLogo size="sm" />
          </button>

          {/* Navigation Role Switcher Pills (cleanly visible on tablet & desktop) */}
          <nav className="hidden md:flex items-center gap-0.5 bg-[#F7F9F5] p-1 rounded-2xl border border-[#E2EBE0] shrink-0">
            {[
              { id: 'buyer', label: 'Market', icon: ShoppingBag },
              { id: 'farmer', label: 'Farmer', icon: Tractor },
              { id: 'centre', label: 'Hub', icon: Building2 },
              { id: 'admin', label: 'Admin', icon: ShieldCheck },
            ].map((item) => {
              const active = stage === 'app' && role === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => switchRoleQuick(item.id)}
                  className={`px-2 lg:px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 whitespace-nowrap transition cursor-pointer ${
                    active
                      ? 'bg-[#167A43] text-white shadow-xs'
                      : 'text-[#5C6B5C] hover:text-[#202820]'
                  }`}
                >
                  <item.icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Hidden Google Translate engine + Clean Language Select + Auth + View Switcher */}
          <div className="flex items-center gap-1.5 lg:gap-2 shrink-0">
            <div className="sr-only" aria-hidden="true">
              <GoogleTranslateWidget />
            </div>

            {!isPhoneFrame && (
              <div
                className="relative inline-flex items-center bg-[#F7F9F5] hover:bg-[#EAF6EE] border border-[#E2EBE0] rounded-xl px-2.5 py-1.5 transition"
                title="Change language (Google Translate)"
              >
                <Languages className="w-3.5 h-3.5 text-[#167A43] shrink-0 mr-1.5" />
                <select
                  aria-label="Language"
                  value={googleLang}
                  onChange={(e) => changeLanguage(e.target.value)}
                  className="appearance-none bg-transparent text-xs font-bold text-[#167A43] pr-4 outline-none cursor-pointer"
                >
                  {SUPPORTED_LANGUAGES.map((langOpt) => (
                    <option key={langOpt.code} value={langOpt.code}>
                      {langOpt.native}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#167A43] pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
              </div>
            )}

            <button
              onClick={syncFromBackend}
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer whitespace-nowrap ${
                apiStatus === 'connected'
                  ? 'bg-[#EAF6EE] border-[#39A96B]/40 text-[#167A43]'
                  : 'bg-amber-50 border-amber-300 text-amber-800'
              }`}
              title={
                apiStatus === 'connected'
                  ? 'Express API Connected — click to re-sync'
                  : 'Offline cache mode — click to reconnect'
              }
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  apiStatus === 'connected' ? 'bg-[#39A96B]' : 'bg-amber-500'
                }`}
              />
              <span className="hidden xl:inline">
                {apiStatus === 'connected' ? 'API Live' : 'Offline'}
              </span>
            </button>

            {authUser ? (
              <div className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-xl bg-[#EAF6EE] border border-[#39A96B]/40 text-xs">
                <User className="w-3.5 h-3.5 text-[#167A43] shrink-0" />
                <span className="font-extrabold text-[#167A43] max-w-[96px] truncate hidden sm:inline">
                  {authUser.name}
                </span>
                <button
                  onClick={logout}
                  className="p-1 rounded-lg hover:bg-white text-[#5C6B5C] hover:text-red-600 transition cursor-pointer"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  if (viewMode === 'screens' || viewMode === 'translate') setViewMode('responsive');
                  setStage('login');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#167A43] hover:bg-[#0B4D25] text-white text-xs font-extrabold transition cursor-pointer whitespace-nowrap shadow-xs"
                title="Sign in with portal credentials"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            )}

            {!isInstalled && (
              <button
                onClick={handleInstallApp}
                className="hidden xl:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white hover:bg-[#EAF6EE] border border-[#E2EBE0] text-[#167A43] text-xs font-bold transition cursor-pointer whitespace-nowrap"
                title="Install Panta Setu App"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Install</span>
              </button>
            )}

            {/* Clean Web vs Mobile Preview Toggle */}
            <div className="inline-flex bg-[#F7F9F5] p-0.5 rounded-xl border border-[#E2EBE0]">
              <button
                onClick={() => setViewMode('responsive')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition whitespace-nowrap ${
                  viewMode === 'responsive' ? 'bg-[#167A43] text-white' : 'text-[#5C6B5C]'
                }`}
                title="Website View"
              >
                <Monitor className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Web</span>
              </button>
              <button
                onClick={() => setViewMode('mobile-frame')}
                className={`px-2 lg:px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition whitespace-nowrap ${
                  viewMode === 'mobile-frame' ? 'bg-[#167A43] text-white' : 'text-[#5C6B5C]'
                }`}
                title="Mobile App Preview"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Mobile</span>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Quick Role Strip when inside App (< 768px) */}
        {stage === 'app' && (
          <div className="md:hidden border-t border-[#F0F4EE] bg-white px-3 py-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: 'farmer', label: 'Farmer' },
              { id: 'buyer', label: 'Buyer' },
              { id: 'centre', label: 'Hub CC001' },
              { id: 'admin', label: 'Admin' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => switchRoleQuick(item.id)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap border cursor-pointer ${
                  role === item.id
                    ? 'bg-[#167A43] text-white border-[#167A43]'
                    : 'bg-[#F7F9F5] text-[#5C6B5C] border-[#E2EBE0]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* BODY: EITHER FULL RESPONSIVE WEBSITE OR MOBILE APP PHONE FRAME */}
      {isPhoneFrame ? (
        <main className="flex-1 flex flex-col items-center justify-center py-6 px-4 bg-gradient-to-br from-[#EAF6EE] via-[#F7F9F5] to-[#FEF7E6]">
          <div className="w-full max-w-[400px] h-[780px] bg-[#F7F9F5] rounded-[44px] border-[10px] border-[#1A241A] shadow-2xl overflow-hidden flex flex-col relative">
            {/* Phone Notch & Status Bar */}
            <div className="bg-[#167A43] text-white px-6 pt-2.5 pb-2 flex items-center justify-between text-[11px] font-bold shrink-0">
              <span>9:41</span>
              <div className="w-20 h-4 rounded-full bg-[#082412]" />
              <span>5G • 100%</span>
            </div>

            <div className="flex items-center justify-center gap-2 px-3 py-2 bg-white border-b border-[#E2EBE0] shrink-0">
              <Languages className="w-4 h-4 text-[#167A43] shrink-0" />
              <div className="relative w-full max-w-[272px]">
                <select
                  aria-label="Select language"
                  value={googleLang === 'en' ? '' : googleLang}
                  onChange={(event) => {
                    changeLanguage(event.target.value);
                  }}
                  className="w-full appearance-none rounded-full border border-[#DDE9DD] bg-[#F7F9F5] py-2.5 pl-4 pr-10 text-sm font-bold text-[#167A43] outline-none focus:border-[#167A43]"
                >
                  <option value="" disabled>Select Language</option>
                  {SUPPORTED_LANGUAGES.map((language) => (
                    <option key={language.code} value={language.code}>
                      {language.native}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#167A43]" />
              </div>
            </div>

            {/* Phone Scrollable Viewport */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar phone-preview-scope">
              <div className={stage === 'app' ? 'p-3.5 pb-24' : 'h-full'}>
                {renderMainPortal()}
              </div>
            </div>

            {/* Phone Bottom App Nav */}
            {stage === 'app' && (
              <nav className="absolute bottom-0 inset-x-0 bg-white border-t border-[#E2EBE0] px-2 py-2 flex items-center justify-around">
                {navConfig.items.map((item) => {
                  const active = navConfig.current === item.id;
                  if (item.fab) {
                    return (
                      <button
                        key={item.id}
                        onClick={() => navConfig.onSelect(item.id)}
                        className="-mt-6 w-12 h-12 rounded-full bg-[#167A43] text-white shadow-lg shadow-[#167A43]/35 flex items-center justify-center border-4 border-white cursor-pointer"
                      >
                        <item.icon className="w-5 h-5" />
                      </button>
                    );
                  }
                  return (
                    <button
                      key={item.id}
                      onClick={() => navConfig.onSelect(item.id)}
                      className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-xl text-[10px] font-bold cursor-pointer ${
                        active ? 'text-[#167A43]' : 'text-[#5C6B5C]'
                      }`}
                    >
                      <item.icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            )}
          </div>
        </main>
      ) : (
        <main className="flex-1 flex flex-col">
          {/* Desktop Sub-Nav Bar inside Website Mode */}
          {stage === 'app' && !isScreensBoard && !isTranslatePage && (
            <div className="hidden md:block bg-white border-b border-[#E2EBE0]">
              <div className="max-w-7xl mx-auto px-6 py-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar">
                {navConfig.items.map((item) => {
                  const active = navConfig.current === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => navConfig.onSelect(item.id)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                        active
                          ? 'bg-[#EAF6EE] text-[#167A43] border border-[#39A96B]/40'
                          : 'text-[#5C6B5C] hover:bg-[#F7F9F5]'
                      }`}
                    >
                      <item.icon className="w-4 h-4" />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Main Responsive Container */}
          <div
            className={
              stage === 'splash' && !isScreensBoard && !isTranslatePage
                ? 'flex-1 flex flex-col'
                : 'flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-5 pb-24 md:pb-10'
            }
          >
            {renderMainPortal()}
          </div>

          {/* Clean Website Footer (Responsive Web mode) */}
          {stage !== 'splash' && !isScreensBoard && (
            <footer className="hidden md:block border-t border-[#E2EBE0] bg-white mt-auto">
              <div className="max-w-7xl mx-auto px-6 py-4 md:pr-48 flex flex-wrap items-center justify-between gap-3 text-xs text-[#5C6B5C]">
                <div className="flex items-center gap-2 font-semibold text-[#202820]">
                  <span className="w-2 h-2 rounded-full bg-[#39A96B]" />
                  <span>Panta Setu — Direct Farm-to-Market Agriculture Platform</span>
                </div>
                <div className="flex flex-wrap items-center gap-4 font-bold">
                  <button
                    onClick={() => switchRoleQuick('buyer')}
                    className="hover:text-[#167A43] cursor-pointer"
                  >
                    Marketplace
                  </button>
                  <button
                    onClick={() => switchRoleQuick('farmer')}
                    className="hover:text-[#167A43] cursor-pointer"
                  >
                    Farmer Portal
                  </button>
                  <button
                    onClick={() => setViewMode('translate')}
                    className="hover:text-[#167A43] cursor-pointer"
                  >
                    Translate
                  </button>
                  <button
                    onClick={() => setViewMode('screens')}
                    className="hover:text-[#167A43] cursor-pointer"
                  >
                    24 UI/UX Screens
                  </button>
                </div>
              </div>
            </footer>
          )}

          {/* Mobile Viewport Fixed Bottom App Bar (< 768px) */}
          {stage === 'app' && !isScreensBoard && !isTranslatePage && (
            <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-[#E2EBE0] px-2 py-2 flex items-center justify-around shadow-lg">
              {navConfig.items.map((item) => {
                const active = navConfig.current === item.id;
                if (item.fab) {
                  return (
                    <button
                      key={item.id}
                      onClick={() => navConfig.onSelect(item.id)}
                      className="-mt-7 w-13 h-13 rounded-full bg-[#167A43] text-white shadow-lg shadow-[#167A43]/35 flex items-center justify-center border-4 border-white cursor-pointer"
                    >
                      <item.icon className="w-5 h-5" />
                    </button>
                  );
                }
                return (
                  <button
                    key={item.id}
                    onClick={() => navConfig.onSelect(item.id)}
                    className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-xl text-[10px] font-bold cursor-pointer ${
                      active ? 'text-[#167A43]' : 'text-[#5C6B5C]'
                    }`}
                  >
                    <item.icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          )}
        </main>
      )}

      {/* Persistent Cross-Page Live Speaking Session Bar */}
      <PersistentLiveBar />

      {/* Cross-Device Voice Navigator */}
      <FloatingVoiceNav />

      {/* TOAST NOTIFICATION */}
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 max-w-sm bg-[#0B4D25] text-white px-4 py-3 rounded-2xl shadow-xl border border-[#F4B942]/60 text-xs font-bold flex items-center gap-2.5 animate-fade-up">
          <span className="w-2 h-2 rounded-full bg-[#F4B942] shrink-0" />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
