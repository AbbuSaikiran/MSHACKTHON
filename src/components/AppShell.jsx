import React, { useState } from 'react';
import {
  Building2,
  Check,
  ChevronDown,
  ClipboardList,
  Home,
  Languages,
  Layers,
  LayoutDashboard,
  Mic,
  Monitor,
  Package,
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

export function AppShell() {
  const {
    apiStatus,
    syncFromBackend,
    stage,
    setStage,
    role,
    switchRoleQuick,
    googleLang,
    changeLanguage,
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
    toast,
  } = useApp();

  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const currentLangObj =
    SUPPORTED_LANGUAGES.find((l) => l.code === googleLang) || SUPPORTED_LANGUAGES[0];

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

  const renderMainPortal = () => {
    if (isScreensBoard) return <ScreenExplorerBoard />;
    if (stage !== 'app') return <OnboardingFlow />;
    if (role === 'farmer') return <FarmerPortal />;
    if (role === 'buyer') return <BuyerPortal />;
    if (role === 'centre') return <CollectionCentrePortal />;
    return <AdminPortal />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9F5]">
      {/* GLOBAL RESPONSIVE TOP UTILITY BAR (Website Header + Mode Switcher) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#E2EBE0] shadow-2xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
          {/* Logo -> returns to First Landing Page */}
          <button
            onClick={() => {
              if (viewMode === 'screens') setViewMode('responsive');
              setStage('splash');
            }}
            className="text-left cursor-pointer hover:opacity-90 transition"
            title="Go to First Page"
          >
            <BrandLogo size="sm" />
          </button>

          {/* Desktop Role Switcher Pills */}
          <div className="hidden lg:flex items-center gap-1 bg-[#F7F9F5] p-1 rounded-2xl border border-[#E2EBE0]">
            {[
              { id: 'farmer', label: 'Farmer', icon: Tractor },
              { id: 'buyer', label: 'Buyer', icon: ShoppingBag },
              { id: 'centre', label: 'Hub CC001', icon: Building2 },
              { id: 'admin', label: 'Admin', icon: ShieldCheck },
            ].map((item) => {
              const active = stage === 'app' && role === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => switchRoleQuick(item.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                    active
                      ? 'bg-[#167A43] text-white shadow-xs'
                      : 'text-[#5C6B5C] hover:text-[#202820]'
                  }`}
                >
                  <item.icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Right Controls: API Status + Language + Desktop View Switcher */}
          <div className="flex items-center gap-2">
            <button
              onClick={syncFromBackend}
              className={`hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                apiStatus === 'connected'
                  ? 'bg-[#EAF6EE] border-[#39A96B]/40 text-[#167A43]'
                  : 'bg-amber-50 border-amber-300 text-amber-800'
              }`}
              title="Click to re-sync with Express Backend API"
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  apiStatus === 'connected' ? 'bg-[#39A96B]' : 'bg-amber-500'
                }`}
              />
              {apiStatus === 'connected' ? 'API Live' : 'Local Cache'}
            </button>

            <button
              onClick={() => {
                if (viewMode === 'screens') setViewMode('responsive');
                setStage('splash');
              }}
              className={`hidden sm:inline-flex px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                stage !== 'app' && !isScreensBoard
                  ? 'bg-[#EAF6EE] border-[#39A96B] text-[#167A43]'
                  : 'bg-white border-[#E2EBE0] text-[#5C6B5C] hover:text-[#167A43]'
              }`}
            >
              First Page
            </button>

            {/* Google Translate Selector */}
            <div className="relative">
              <button
                onClick={() => setLangMenuOpen((v) => !v)}
                className="px-3 py-1.5 rounded-xl bg-[#F7F9F5] hover:bg-[#EAF6EE] border border-[#E2EBE0] text-xs font-bold text-[#167A43] flex items-center gap-1.5 transition cursor-pointer"
                title="Google Translate"
              >
                <Languages className="w-3.5 h-3.5" />
                <span>{currentLangObj.native}</span>
                <ChevronDown className="w-3 h-3 opacity-70" />
              </button>

              {langMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-[#E2EBE0] p-3 z-50 space-y-2.5 animate-fade-up">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#167A43]">
                      Google Translate
                    </span>
                    <button
                      onClick={() => setLangMenuOpen(false)}
                      className="text-[11px] font-bold text-[#5C6B5C] hover:text-[#202820] cursor-pointer"
                    >
                      Close
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 max-h-52 overflow-y-auto no-scrollbar">
                    {SUPPORTED_LANGUAGES.map((item) => {
                      const active = googleLang === item.code;
                      return (
                        <button
                          key={item.code}
                          onClick={() => {
                            changeLanguage(item.code);
                            setLangMenuOpen(false);
                          }}
                          className={`px-2.5 py-2 rounded-xl border text-left flex items-center justify-between gap-1 text-xs font-bold transition cursor-pointer ${
                            active
                              ? 'bg-[#EAF6EE] border-[#167A43] text-[#167A43]'
                              : 'bg-[#F7F9F5] border-[#E2EBE0] text-[#202820] hover:border-[#39A96B]'
                          }`}
                        >
                          <div className="truncate">
                            <div className="text-[11px] leading-tight">{item.native}</div>
                            <div className="text-[9px] text-[#5C6B5C] font-medium">{item.name}</div>
                          </div>
                          {active && <Check className="w-3 h-3 text-[#167A43] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-2 border-t border-[#F0F4EE]">
                    <p className="text-[10px] font-bold text-[#5C6B5C]">
                      Powered by Google Translate (10+ Indian languages)
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Web vs Mobile App Frame vs 24-Screen UI/UX Switcher */}
            <div className="inline-flex bg-[#F7F9F5] p-1 rounded-xl border border-[#E2EBE0]">
              <button
                onClick={() => setViewMode('responsive')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition ${
                  viewMode === 'responsive' ? 'bg-[#167A43] text-white' : 'text-[#5C6B5C]'
                }`}
                title="Responsive Website View"
              >
                <Monitor className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Web</span>
              </button>
              <button
                onClick={() => setViewMode('mobile-frame')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition ${
                  viewMode === 'mobile-frame' ? 'bg-[#167A43] text-white' : 'text-[#5C6B5C]'
                }`}
                title="Mobile App Phone Preview"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Mobile App</span>
              </button>
              <button
                onClick={() => setViewMode('screens')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition ${
                  viewMode === 'screens' ? 'bg-[#167A43] text-white' : 'text-[#5C6B5C]'
                }`}
                title="All 24 UI/UX Screens Blueprint"
              >
                <Layers className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">24 Screens</span>
              </button>
            </div>
          </div>
        </div>

        {/* Tablet/Mobile Quick Role Strip when inside App */}
        {stage === 'app' && (
          <div className="lg:hidden border-t border-[#F0F4EE] bg-white px-3 py-1.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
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

            {/* Phone Scrollable Viewport */}
            <div className="flex-1 overflow-y-auto no-scrollbar">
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
          {stage === 'app' && !isScreensBoard && (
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
              stage === 'splash' && !isScreensBoard
                ? 'flex-1 flex flex-col'
                : 'flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-5 pb-24 md:pb-10'
            }
          >
            {renderMainPortal()}
          </div>

          {/* Mobile Viewport Fixed Bottom App Bar (< 768px) */}
          {stage === 'app' && !isScreensBoard && (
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

      {/* Cross-Device Voice Navigator */}
      <FloatingVoiceNav />

      {/* Persistent Google Translate DOM Mount */}
      <div className="fixed -bottom-24 left-0 opacity-0 pointer-events-none" aria-hidden="true">
        <GoogleTranslateWidget />
      </div>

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
