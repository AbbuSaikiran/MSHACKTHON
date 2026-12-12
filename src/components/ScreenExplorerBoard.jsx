import React from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Layers,
  Mic,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Tractor,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from './BrandLogo';

const DESIGN_SWATCHES = [
  { hex: '#167A43', name: 'Primary Green' },
  { hex: '#39A96B', name: 'Fresh Green' },
  { hex: '#F4B942', name: 'Golden Yellow' },
  { hex: '#F7F9F5', name: 'Agri Surface', border: true },
  { hex: '#202820', name: 'Dark Text' },
  { hex: '#FFFFFF', name: 'Pure White', border: true },
];

export function ScreenExplorerBoard() {
  const {
    setStage,
    setRole,
    setFarmerTab,
    setBuyerTab,
    setBuyerFlowStep,
    setCentreTab,
    setAdminTab,
    setViewMode,
    showToast,
  } = useApp();

  const openScreen = ({ targetStage = 'app', targetRole, tab, flowStep, label }) => {
    if (targetRole) setRole(targetRole);
    setStage(targetStage);
    if (targetRole === 'farmer' && tab) setFarmerTab(tab);
    if (targetRole === 'buyer') {
      if (tab) setBuyerTab(tab);
      if (flowStep) setBuyerFlowStep(flowStep);
    }
    if (targetRole === 'centre' && tab) setCentreTab(tab);
    if (targetRole === 'admin' && tab) setAdminTab(tab);
    setViewMode('mobile-frame');
    showToast(`Opened Screen: ${label}`);
  };

  const sections = [
    {
      badge: 'A. Onboarding & Common Pages',
      color: 'bg-[#167A43]',
      icon: Smartphone,
      screens: [
        {
          num: 1,
          title: 'Splash Screen',
          te: 'మొదటి పేజీ',
          preview: 'Hero farm photo + Panta Setu logo + Get Started',
          action: { targetStage: 'splash', label: '1. Splash Screen' },
        },
        {
          num: 2,
          title: 'Language Selection',
          te: 'భాష ఎంపిక',
          preview: 'Telugu (తెలుగు) & English toggle cards',
          action: { targetStage: 'language', label: '2. Language Selection' },
        },
        {
          num: 3,
          title: 'Mobile Login',
          te: 'మొబైల్ లాగిన్',
          preview: '+91 phone input & Send OTP CTA',
          action: { targetStage: 'login', label: '3. Mobile Login' },
        },
        {
          num: 4,
          title: 'OTP Verification',
          te: 'OTP నిర్ధారణ',
          preview: '6-digit auto-focus boxes & resend timer',
          action: { targetStage: 'otp', label: '4. OTP Verification' },
        },
        {
          num: 5,
          title: 'Select Role',
          te: 'పాత్ర ఎంపిక',
          preview: 'Farmer, Buyer, Collection Hub & Admin',
          action: { targetStage: 'role', label: '5. Select Role' },
        },
      ],
    },
    {
      badge: 'B. Farmer Pages (Sell Crops)',
      color: 'bg-[#39A96B]',
      icon: Tractor,
      screens: [
        {
          num: 6,
          title: 'Farmer Dashboard',
          te: 'రైతు డాష్‌బోర్డ్',
          preview: 'Ramesh Garu • Crops, Orders, Earnings & Demand',
          action: { targetRole: 'farmer', tab: 'home', label: '6. Farmer Dashboard' },
        },
        {
          num: 7,
          title: 'AI Voice Input (Farmer)',
          te: 'వాయిస్ ద్వారా పంట',
          preview: 'Pulsing mic + Telugu/English speech capture',
          action: { targetRole: 'farmer', tab: 'voice', label: '7. AI Voice Input' },
        },
        {
          num: 8,
          title: 'Extracted Crop Details',
          te: 'AI గుర్తించిన వివరాలు',
          preview: 'Tomato 500 kg @ ₹18/kg — Edit or Confirm',
          action: { targetRole: 'farmer', tab: 'voice', label: '8. Extracted Details' },
        },
        {
          num: 9,
          title: 'My Crops (Manage)',
          te: 'నా పంటలు',
          preview: 'Active & In Review crop cards with Edit/Pause',
          action: { targetRole: 'farmer', tab: 'crops', label: '9. My Crops' },
        },
        {
          num: 10,
          title: 'Farmer Orders',
          te: 'రైతు ఆర్డర్లు',
          preview: 'Pending, Confirmed & Completed buyer orders',
          action: { targetRole: 'farmer', tab: 'orders', label: '10. Farmer Orders' },
        },
      ],
    },
    {
      badge: 'C. Buyer Pages (Purchase Crops)',
      color: 'bg-[#0E7490]',
      icon: ShoppingBag,
      screens: [
        {
          num: 11,
          title: 'Buyer Dashboard',
          te: 'కొనుగోలు డాష్‌బోర్డ్',
          preview: 'Srinivas Garu • Categories & Voice banner',
          action: { targetRole: 'buyer', tab: 'home', label: '11. Buyer Dashboard' },
        },
        {
          num: 12,
          title: 'Search & Browse',
          te: 'పంటలను చూడండి',
          preview: 'Tomato, Onion, Potato, Chilli live price cards',
          action: { targetRole: 'buyer', tab: 'search', flowStep: 'browse', label: '12. Search & Browse' },
        },
        {
          num: 13,
          title: 'Voice Requirement',
          te: 'వాయిస్ అవసరం',
          preview: 'Speak "2 tonnes of tomatoes near Vijayawada"',
          action: { targetRole: 'buyer', tab: 'voice', label: '13. Buyer Voice' },
        },
        {
          num: 14,
          title: 'Confirm Requirement',
          te: 'అవసరం నిర్ధారించండి',
          preview: 'Editable crop, tonnes, location & buyer type',
          action: { targetRole: 'buyer', tab: 'search', flowStep: 'confirm-req', label: '14. Confirm Requirement' },
        },
        {
          num: 15,
          title: 'AI Crop Matching',
          te: 'సరిపోయే రైతులు',
          preview: '3 matched farmers + Quantity Sufficient badge',
          action: { targetRole: 'buyer', tab: 'search', flowStep: 'matching', label: '15. AI Crop Matching' },
        },
        {
          num: 16,
          title: 'Place Order',
          te: 'ఆర్డర్ చేయండి',
          preview: 'Aggregated price, total payable & Confirm Order',
          action: { targetRole: 'buyer', tab: 'search', flowStep: 'place-order', label: '16. Place Order' },
        },
        {
          num: 17,
          title: 'Order Tracking',
          te: 'ఆర్డర్ స్థితి',
          preview: '8-stage live timeline from Farm to Buyer',
          action: { targetRole: 'buyer', tab: 'orders', label: '17. Order Tracking' },
        },
        {
          num: 18,
          title: 'Receive & Rate',
          te: 'అందుకోండి & రేట్',
          preview: '5-star farmer rating & completion receipt',
          action: { targetRole: 'buyer', tab: 'orders', label: '18. Receive & Rate' },
        },
      ],
    },
    {
      badge: 'D. Collection Centre Pages',
      color: 'bg-[#BE185D]',
      icon: Building2,
      screens: [
        {
          num: 19,
          title: 'Centre Dashboard',
          te: 'కేంద్రం డాష్‌బోర్డ్',
          preview: 'CC001 Vijayawada • Receipts, Stock & Dispatches',
          action: { targetRole: 'centre', tab: 'home', label: '19. Centre Dashboard' },
        },
        {
          num: 20,
          title: 'Receiving Crops',
          te: 'పంటల స్వీకరణ',
          preview: 'Verify incoming farmer lots & quality grade',
          action: { targetRole: 'centre', tab: 'receiving', label: '20. Receiving Crops' },
        },
        {
          num: 21,
          title: 'Inventory Management',
          te: 'నిల్వ నిర్వహణ',
          preview: 'Live stock levels & 250 kg outbound dispatch',
          action: { targetRole: 'centre', tab: 'inventory', label: '21. Inventory Management' },
        },
      ],
    },
    {
      badge: 'E. Admin Pages & Value Chain',
      color: 'bg-[#6D28D9]',
      icon: ShieldCheck,
      screens: [
        {
          num: 22,
          title: 'Admin Dashboard',
          te: 'అడ్మిన్ డాష్‌బోర్డ్',
          preview: '4,862 Users, 126.5 Tons, ₹24.8 Lakh KPIs',
          action: { targetRole: 'admin', tab: 'overview', label: '22. Admin Dashboard' },
        },
        {
          num: 23,
          title: 'Analytics & Reports',
          te: 'విశ్లేషణ & నివేదికలు',
          preview: '7-Day Supply vs Demand chart & value chain',
          action: { targetRole: 'admin', tab: 'reports', label: '23. Value Chain Analytics' },
        },
        {
          num: 24,
          title: 'User Management',
          te: 'యూజర్ నిర్వహణ',
          preview: 'Verify Farmers, Buyers & Collection Centres',
          action: { targetRole: 'admin', tab: 'users', label: '24. User Management' },
        },
      ],
    },
  ];

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header Blueprint Banner */}
      <div className="bg-white rounded-3xl border border-[#E2EBE0] p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <BrandLogo size="md" showText={false} />
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EAF6EE] text-[#167A43] text-[11px] font-extrabold uppercase">
              <Layers className="w-3.5 h-3.5" /> Interactive UI/UX System • 24 Screens
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#202820] mt-1">
              Panta Setu — Complete App & Web UI/UX Explorer
            </h1>
            <p className="text-xs sm:text-sm text-[#5C6B5C]">
              Tap any screen card below to launch it live inside the interactive Mobile App preview.
            </p>
          </div>
        </div>

        {/* Design System Palette Swatches */}
        <div className="flex flex-wrap items-center gap-2">
          {DESIGN_SWATCHES.map((sw) => (
            <div
              key={sw.hex}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#F7F9F5] border border-[#E2EBE0]"
            >
              <span
                className={`w-4 h-4 rounded-md ${sw.border ? 'border border-[#CBD8CB]' : ''}`}
                style={{ backgroundColor: sw.hex }}
              />
              <div className="leading-none">
                <div className="text-[10px] font-bold text-[#202820]">{sw.name}</div>
                <div className="text-[9px] text-[#5C6B5C] font-mono">{sw.hex}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* All 5 Sections (A - E) */}
      <div className="space-y-6">
        {sections.map((sec) => (
          <div
            key={sec.badge}
            className="bg-white rounded-3xl border border-[#E2EBE0] p-4 sm:p-5 shadow-xs space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-white text-xs font-extrabold ${sec.color}`}
              >
                <sec.icon className="w-3.5 h-3.5" />
                {sec.badge}
              </span>
              <span className="text-xs font-bold text-[#5C6B5C]">
                {sec.screens.length} Interactive Screens
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
              {sec.screens.map((scr) => (
                <button
                  key={scr.num}
                  onClick={() => openScreen(scr.action)}
                  className="group text-left rounded-2xl border-2 border-[#E2EBE0] hover:border-[#167A43] bg-[#F7F9F5] hover:bg-white p-3.5 flex flex-col justify-between gap-3 transition shadow-2xs hover:shadow-md cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="w-6 h-6 rounded-full bg-[#167A43] text-white text-[11px] font-extrabold flex items-center justify-center">
                        {scr.num}
                      </span>
                      <span className="text-[10px] font-bold text-[#39A96B] flex items-center gap-0.5 opacity-80 group-hover:opacity-100">
                        Open <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                    <div className="font-extrabold text-sm text-[#202820] group-hover:text-[#167A43]">
                      {scr.title}
                    </div>
                    <div className="text-[11px] font-semibold text-[#5C6B5C]">{scr.te}</div>
                  </div>
                  <p className="text-[11px] text-[#5C6B5C] leading-snug pt-2 border-t border-[#E2EBE0]">
                    {scr.preview}
                  </p>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Key Features Footer Strip */}
      <div className="bg-[#0B4D25] text-white rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 text-sm font-extrabold">
          <Sparkles className="w-5 h-5 text-[#F4B942]" />
          Key UX Pillars:
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          {[
            { icon: Mic, text: 'AI Voice (Telugu + English)' },
            { icon: CheckCircle2, text: 'Supply-Demand Matching' },
            { icon: Building2, text: 'Collection Centre Traceability' },
            { icon: ShieldCheck, text: 'MongoDB + YOLO11 + Gemini Stack' },
          ].map((f) => (
            <span
              key={f.text}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/15"
            >
              <f.icon className="w-3.5 h-3.5 text-[#F4B942]" />
              {f.text}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
