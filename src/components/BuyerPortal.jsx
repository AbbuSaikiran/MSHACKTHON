import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Circle,
  CreditCard,
  Globe,
  MapPin,
  Mic,
  Package,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CROP_CATALOG, TRACKING_STEPS } from '../data/mockData';
import { VoiceAssistantView } from './VoiceAssistantView';
import { SUPPORTED_LANGUAGES } from './GoogleTranslateWidget';
import { api } from '../services/api';

export function BuyerPortal() {
  const {
    t,
    lang,
    googleLang,
    changeLanguage,
    buyerTab,
    setBuyerTab,
    buyerRequirement,
    setBuyerRequirement,
    buyerFlowStep,
    setBuyerFlowStep,
    allMarketplaceSupply,
    selectedSupplyIds,
    setSelectedSupplyIds,
    createBuyerOrder,
    orders,
    activeOrderId,
    setActiveOrderId,
    advanceTrackingStep,
    submitOrderRating,
    switchRoleQuick,
    resetDemoData,
    phone,
    showToast,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Crops');
  const [ratingVal, setRatingVal] = useState(5);
  const [feedbackText, setFeedbackText] = useState('');
  const [payingRzp, setPayingRzp] = useState(false);

  const handleRazorpayCheckout = async () => {
    const totalInr = Math.round(buyerRequirement.quantityKg * avgMatchedPrice);
    setPayingRzp(true);
    try {
      const rzpOrder = await api.createRazorpayOrder(totalInr, `ps_${Date.now()}`);
      if (rzpOrder.demo || typeof window === 'undefined') {
        await api.verifyRazorpayPayment({
          razorpay_order_id: rzpOrder.razorpayOrderId,
          razorpay_payment_id: `pay_demo_${Date.now()}`,
          razorpay_signature: 'demo_sig',
        });
        await createBuyerOrder({
          crop: buyerRequirement,
          quantityKg: buyerRequirement.quantityKg,
          avgPrice: avgMatchedPrice,
          farmersCount: selectedFarmers.length,
          farmerNames: selectedFarmers.map((f) => f.farmerName).join(', '),
        });
        showToast(`Razorpay Demo Payment ₹${totalInr.toLocaleString()} verified!`);
        setPayingRzp(false);
        return;
      }

      // Dynamically load Razorpay Checkout script when live/test keys are configured in .env
      if (!window.Razorpay) {
        await new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = 'https://checkout.razorpay.com/v1/checkout.js';
          s.onload = resolve;
          s.onerror = reject;
          document.body.appendChild(s);
        });
      }

      const rzp = new window.Razorpay({
        key: rzpOrder.keyId,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        name: 'Panta Setu',
        description: `${buyerRequirement.name} (${buyerRequirement.quantityKg} kg)`,
        order_id: rzpOrder.razorpayOrderId,
        handler: async (resp) => {
          await api.verifyRazorpayPayment(resp);
          await createBuyerOrder({
            crop: buyerRequirement,
            quantityKg: buyerRequirement.quantityKg,
            avgPrice: avgMatchedPrice,
            farmersCount: selectedFarmers.length,
            farmerNames: selectedFarmers.map((f) => f.farmerName).join(', '),
          });
          showToast(`Payment ₹${totalInr.toLocaleString()} verified via Razorpay!`);
        },
        prefill: {
          name: 'Srinivas Garu',
          contact: phone,
        },
        theme: { color: '#167A43' },
      });
      rzp.open();
    } catch (err) {
      showToast(err?.message || 'Razorpay checkout unavailable — order created directly', 'info');
      await createBuyerOrder({
        crop: buyerRequirement,
        quantityKg: buyerRequirement.quantityKg,
        avgPrice: avgMatchedPrice,
        farmersCount: selectedFarmers.length,
        farmerNames: selectedFarmers.map((f) => f.farmerName).join(', '),
      });
    } finally {
      setPayingRzp(false);
    }
  };

  const categories = [
    { key: 'Vegetables', label: t.vegetables, emoji: '🥬' },
    { key: 'Fruits', label: t.fruits, emoji: '🥭' },
    { key: 'Grains', label: t.grains, emoji: '🌾' },
    { key: 'Pulses', label: t.pulses, emoji: '🫘' },
    { key: 'Commercial', label: t.commercialCrops, emoji: '🌶️' },
    { key: 'All Crops', label: t.allCrops, emoji: '🛒' },
  ];

  const filteredCatalog = CROP_CATALOG.filter((c) => {
    const matchesCat = selectedCategory === 'All Crops' || c.category === selectedCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesQ =
      !q || c.name.toLowerCase().includes(q) || c.teName.toLowerCase().includes(q);
    return matchesCat && matchesQ;
  });

  const matchedFarmers = useMemo(() => {
    return allMarketplaceSupply.filter((s) => s.cropId === buyerRequirement.cropId);
  }, [allMarketplaceSupply, buyerRequirement.cropId]);

  const selectedFarmers = useMemo(() => {
    const active = matchedFarmers.filter((f) => selectedSupplyIds.includes(f.id));
    return active.length > 0 ? active : matchedFarmers;
  }, [matchedFarmers, selectedSupplyIds]);

  const totalAvailableKg = selectedFarmers.reduce((sum, f) => sum + f.quantity, 0);
  const avgMatchedPrice =
    selectedFarmers.length > 0
      ? selectedFarmers.reduce((sum, f) => sum + f.price, 0) / selectedFarmers.length
      : 18;
  const isSufficient = totalAvailableKg >= buyerRequirement.quantityKg;

  const activeOrder = orders.find((o) => o.id === activeOrderId) || orders[0];

  const startRequirementForCrop = (crop) => {
    setBuyerRequirement({
      cropId: crop.id,
      name: crop.name,
      teName: crop.teName,
      emoji: crop.emoji,
      quantityKg: 2000,
      displayQty: '2 Tonnes (2,000 kg)',
      location: 'Vijayawada',
      buyerType: 'Wholesale',
    });
    const matches = allMarketplaceSupply.filter((s) => s.cropId === crop.id);
    setSelectedSupplyIds(matches.map((m) => m.id));
    setBuyerFlowStep('confirm-req');
    setBuyerTab('search');
  };

  return (
    <div className="space-y-5 animate-fade-up">
      {/* BUYER HOME DASHBOARD */}
      {buyerTab === 'home' && (
        <>
          <div className="bg-white rounded-3xl border border-[#E2EBE0] p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#167A43] to-[#F4B942] text-white flex items-center justify-center font-extrabold text-lg">
                  SG
                </div>
                <div>
                  <p className="text-xs text-[#5C6B5C]">{t.goodMorning}</p>
                  <h2 className="text-xl font-extrabold text-[#202820]">Srinivas Garu 👋</h2>
                  <p className="text-xs text-[#167A43] font-semibold">Buyer • Vijayawada</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setBuyerFlowStep('matching');
                  setBuyerTab('search');
                }}
                className="px-3.5 py-2 rounded-xl bg-[#EAF6EE] text-[#167A43] font-bold text-xs cursor-pointer"
              >
                AI Match Demo →
              </button>
            </div>

            {/* Search bar + Voice */}
            <div className="flex items-center gap-2 p-2 rounded-2xl bg-[#F7F9F5] border border-[#E2EBE0] focus-within:border-[#167A43]">
              <Search className="w-4 h-4 text-[#5C6B5C] ml-2 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setBuyerFlowStep('browse');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setBuyerFlowStep('browse');
                    setBuyerTab('search');
                  }
                }}
                placeholder={t.searchCropsPlaceholder}
                className="w-full bg-transparent py-1.5 text-sm outline-none text-[#202820]"
              />
              <button
                onClick={() => setBuyerTab('voice')}
                className="w-9 h-9 rounded-xl bg-[#167A43] text-white flex items-center justify-center shrink-0 cursor-pointer"
                title="Voice Requirement"
              >
                <Mic className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 6 Category Tiles */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {categories.map((cat) => (
              <button
                key={cat.key}
                onClick={() => {
                  setSelectedCategory(cat.key);
                  setBuyerFlowStep('browse');
                  setBuyerTab('search');
                }}
                className="bg-white hover:border-[#39A96B] rounded-2xl border border-[#E2EBE0] p-3 text-center transition cursor-pointer shadow-xs"
              >
                <div className="text-2xl mb-1">{cat.emoji}</div>
                <div className="text-xs font-bold text-[#202820] truncate">{cat.label}</div>
              </button>
            ))}
          </div>

          {/* Voice Promo Banner + Direct From Farmers Card */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-3xl bg-gradient-to-br from-[#167A43] to-[#0B4D25] text-white p-5 flex items-center justify-between gap-4 shadow-md">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#F4B942] text-[#172817] text-[10px] font-extrabold uppercase">
                  <Sparkles className="w-3 h-3" /> Voice AI
                </span>
                <h3 className="font-extrabold text-lg leading-snug">{t.tellUsWithVoice}</h3>
                <p className="text-xs text-emerald-100">{t.tellUsDesc}</p>
                <button
                  onClick={() => setBuyerTab('voice')}
                  className="mt-1 px-4 py-2 rounded-xl bg-white text-[#167A43] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5" />
                  Speak Requirement
                </button>
              </div>
              <div className="w-16 h-16 rounded-full bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                <Mic className="w-8 h-8 text-[#F4B942]" />
              </div>
            </div>

            <div className="rounded-3xl bg-white border border-[#E2EBE0] p-5 flex items-center justify-between gap-4 shadow-xs">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1 text-xs font-bold text-[#167A43]">
                  <ShieldCheck className="w-4 h-4" /> Verified Farm Supply
                </div>
                <h3 className="font-extrabold text-lg text-[#202820]">{t.buyDirectTitle}</h3>
                <p className="text-xs text-[#5C6B5C]">{t.buyDirectSub}</p>
                <button
                  onClick={() => {
                    setBuyerFlowStep('browse');
                    setBuyerTab('search');
                  }}
                  className="mt-1 px-4 py-2 rounded-xl bg-[#EAF6EE] text-[#167A43] font-bold text-xs cursor-pointer"
                >
                  Browse Fresh Harvest →
                </button>
              </div>
              <div className="text-5xl shrink-0">🧺</div>
            </div>
          </div>
        </>
      )}

      {/* SEARCH, REQUIREMENT CONFIRM, AI MATCHING & PLACE ORDER */}
      {buyerTab === 'search' && (
        <div className="space-y-4">
          {/* Buyer Journey Stepper */}
          <div className="bg-white rounded-2xl border border-[#E2EBE0] px-4 py-3 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
            {[
              { id: 'browse', num: '1', label: 'Browse' },
              { id: 'confirm-req', num: '2', label: 'Requirement' },
              { id: 'matching', num: '3', label: 'AI Match' },
              { id: 'place-order', num: '4', label: 'Confirm' },
            ].map((step, i) => {
              const active = buyerFlowStep === step.id;
              return (
                <button
                  key={step.id}
                  onClick={() => setBuyerFlowStep(step.id)}
                  className={`flex items-center gap-1.5 text-xs font-bold whitespace-nowrap cursor-pointer ${
                    active ? 'text-[#167A43]' : 'text-[#5C6B5C]'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full text-[10px] flex items-center justify-center font-extrabold ${
                      active ? 'bg-[#167A43] text-white' : 'bg-[#F0F4EE] text-[#5C6B5C]'
                    }`}
                  >
                    {step.num}
                  </span>
                  <span>{step.label}</span>
                  {i < 3 && <span className="text-[#CBD8CB] ml-1">›</span>}
                </button>
              );
            })}
          </div>

          {buyerFlowStep === 'browse' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-[#202820]">
                    Browse Crops <span className="text-sm font-medium text-[#5C6B5C]">(పంటలను చూడండి)</span>
                  </h2>
                  <p className="text-xs text-[#5C6B5C]">Tap any crop to find AI-matched farmers near you</p>
                </div>
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  {categories.map((c) => (
                    <button
                      key={c.key}
                      onClick={() => setSelectedCategory(c.key)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition cursor-pointer ${
                        selectedCategory === c.key
                          ? 'bg-[#167A43] text-white border-[#167A43]'
                          : 'bg-white text-[#5C6B5C] border-[#E2EBE0]'
                      }`}
                    >
                      {c.emoji} {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 p-2 rounded-2xl bg-white border border-[#E2EBE0]">
                <Search className="w-4 h-4 text-[#5C6B5C] ml-2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchCropsPlaceholder}
                  className="w-full bg-transparent py-1.5 text-sm outline-none"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
                {filteredCatalog.map((crop) => (
                  <button
                    key={crop.id}
                    onClick={() => startRequirementForCrop(crop)}
                    className="bg-white hover:border-[#167A43] rounded-3xl border border-[#E2EBE0] p-4 text-left transition shadow-xs flex flex-col justify-between gap-3 cursor-pointer"
                  >
                    <div
                      className="w-full h-24 rounded-2xl flex items-center justify-center text-5xl"
                      style={{ backgroundColor: crop.color }}
                    >
                      {crop.emoji}
                    </div>
                    <div>
                      <div className="font-extrabold text-sm text-[#202820]">{crop.name}</div>
                      <div className="text-xs text-[#5C6B5C]">{crop.teName}</div>
                      <div className="text-xs font-extrabold text-[#167A43] mt-1">{crop.priceRange}</div>
                    </div>
                    <span className="w-full py-1.5 rounded-xl bg-[#EAF6EE] text-[#167A43] text-[11px] font-bold text-center">
                      Find Supply →
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}

          {/* CONFIRM REQUIREMENT SCREEN (#11 / #14) */}
          {buyerFlowStep === 'confirm-req' && (
            <div className="max-w-lg mx-auto bg-white rounded-3xl border border-[#E2EBE0] p-6 space-y-5 shadow-xs">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setBuyerFlowStep('browse')}
                  className="w-9 h-9 rounded-full bg-[#F7F9F5] flex items-center justify-center cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <h3 className="font-extrabold text-lg text-[#202820]">{t.yourRequirement}</h3>
                  <p className="text-xs text-[#5C6B5C]">Confirm quantity & location for AI matching</p>
                </div>
              </div>

              <div className="flex items-center gap-4 p-4 rounded-2xl bg-[#F7F9F5] border border-[#E2EBE0]">
                <div className="w-14 h-14 rounded-2xl bg-white border border-[#E2EBE0] flex items-center justify-center text-3xl">
                  {buyerRequirement.emoji}
                </div>
                <div>
                  <div className="font-extrabold text-lg text-[#202820]">{buyerRequirement.name}</div>
                  <div className="text-xs text-[#5C6B5C]">{buyerRequirement.teName}</div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-[#5C6B5C]">Quantity (kg)</label>
                    <input
                      type="number"
                      value={buyerRequirement.quantityKg}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        setBuyerRequirement({
                          ...buyerRequirement,
                          quantityKg: val,
                          displayQty: `${val.toLocaleString()} kg`,
                        });
                      }}
                      className="w-full mt-1 px-3 py-2.5 rounded-xl bg-[#F7F9F5] border border-[#E2EBE0] text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#5C6B5C]">Buyer Type</label>
                    <select
                      value={buyerRequirement.buyerType}
                      onChange={(e) =>
                        setBuyerRequirement({ ...buyerRequirement, buyerType: e.target.value })
                      }
                      className="w-full mt-1 px-3 py-2.5 rounded-xl bg-[#F7F9F5] border border-[#E2EBE0] text-sm font-bold"
                    >
                      <option>Wholesale</option>
                      <option>Retail Chain</option>
                      <option>Processor</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-[#5C6B5C]">Delivery Location</label>
                  <input
                    type="text"
                    value={buyerRequirement.location}
                    onChange={(e) =>
                      setBuyerRequirement({ ...buyerRequirement, location: e.target.value })
                    }
                    className="w-full mt-1 px-3 py-2.5 rounded-xl bg-[#F7F9F5] border border-[#E2EBE0] text-sm font-bold"
                  />
                </div>
              </div>

              <button
                onClick={() => setBuyerFlowStep('matching')}
                className="w-full py-3.5 rounded-2xl bg-[#167A43] hover:bg-[#0B4D25] text-white font-bold text-sm shadow-md cursor-pointer"
              >
                {t.findMatchingSupply}
              </button>
            </div>
          )}

          {/* AI CROP MATCHING SCREEN (#12 / #15) */}
          {buyerFlowStep === 'matching' && (
            <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-[#E2EBE0] p-5 sm:p-6 space-y-5 shadow-xs">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setBuyerFlowStep('confirm-req')}
                    className="w-9 h-9 rounded-full bg-[#F7F9F5] flex items-center justify-center cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div>
                    <h3 className="font-extrabold text-lg text-[#202820]">{t.matchingResults}</h3>
                    <p className="text-xs text-[#5C6B5C]">AI aggregated supply near {buyerRequirement.location}</p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#EAF6EE] text-[#167A43] text-xs font-bold flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" /> AI Matched
                </span>
              </div>

              {/* Requirement Summary Box */}
              <div className="p-4 rounded-2xl bg-[#F7F9F5] border border-[#E2EBE0] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{buyerRequirement.emoji}</span>
                  <div>
                    <div className="text-xs font-bold text-[#5C6B5C]">Buyer Requirement</div>
                    <div className="font-extrabold text-base text-[#202820]">
                      {buyerRequirement.name} — {buyerRequirement.quantityKg.toLocaleString()} kg
                    </div>
                  </div>
                </div>
                <div className="text-xs font-bold text-[#167A43] flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> {buyerRequirement.location}
                </div>
              </div>

              {/* Matched Farmers List */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold text-[#5C6B5C] uppercase tracking-wider">
                  {t.matchedSupply} ({matchedFarmers.length} Farmers)
                </div>
                {matchedFarmers.map((sup) => {
                  const checked = selectedSupplyIds.includes(sup.id);
                  return (
                    <button
                      key={sup.id}
                      onClick={() => {
                        setSelectedSupplyIds((prev) =>
                          prev.includes(sup.id) ? prev.filter((id) => id !== sup.id) : [...prev, sup.id]
                        );
                      }}
                      className={`w-full p-3.5 rounded-2xl border-2 flex items-center justify-between gap-3 text-left transition cursor-pointer ${
                        checked ? 'border-[#167A43] bg-[#EAF6EE]/50' : 'border-[#E2EBE0] bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#167A43] text-white font-bold flex items-center justify-center text-sm shrink-0">
                          {sup.farmerName.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-extrabold text-sm text-[#202820]">
                            {sup.farmerFull}{' '}
                            <span className="text-xs font-semibold text-[#5C6B5C]">
                              ({sup.distanceKm} km away)
                            </span>
                          </div>
                          <div className="text-xs font-bold text-[#167A43]">
                            {sup.quantity.toLocaleString()} kg • ₹{sup.price}/kg • {sup.grade}
                          </div>
                        </div>
                      </div>
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                          checked ? 'bg-[#167A43] text-white' : 'border border-[#C9D8C9]'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
                      </div>
                    </button>
                  );
                })}
                {matchedFarmers.length === 0 && (
                  <div className="p-6 rounded-2xl bg-[#F7F9F5] text-center text-sm text-[#5C6B5C]">
                    No direct lots found for {buyerRequirement.name} yet. Try Tomato, Onion, Potato, or Red Chilli!
                  </div>
                )}
              </div>

              {/* Totals + Sufficiency Pill */}
              {matchedFarmers.length > 0 && (
                <>
                  <div className="p-4 rounded-2xl bg-[#F7F9F5] border border-[#E2EBE0] space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-[#5C6B5C]">Total Available:</span>
                      <strong className="text-[#202820]">{totalAvailableKg.toLocaleString()} kg</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#5C6B5C]">Your Required:</span>
                      <strong className="text-[#202820]">
                        {buyerRequirement.quantityKg.toLocaleString()} kg
                      </strong>
                    </div>
                    <div
                      className={`mt-2 px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
                        isSufficient
                          ? 'bg-[#EAF6EE] text-[#167A43]'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {isSufficient
                        ? t.quantitySufficient
                        : `Partial Match (${totalAvailableKg.toLocaleString()} kg available)`}
                    </div>
                  </div>

                  <button
                    onClick={() => setBuyerFlowStep('place-order')}
                    className="w-full py-3.5 rounded-2xl bg-[#167A43] hover:bg-[#0B4D25] text-white font-bold text-sm shadow-md cursor-pointer"
                  >
                    {t.selectCreateOrder}
                  </button>
                </>
              )}
            </div>
          )}

          {/* PLACE ORDER SCREEN (#16) */}
          {buyerFlowStep === 'place-order' && (
            <div className="max-w-lg mx-auto bg-white rounded-3xl border border-[#E2EBE0] p-6 space-y-5 shadow-xs">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setBuyerFlowStep('matching')}
                  className="w-9 h-9 rounded-full bg-[#F7F9F5] flex items-center justify-center cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <h3 className="font-extrabold text-lg text-[#202820]">{t.placeOrder}</h3>
                  <p className="text-xs text-[#5C6B5C]">Review aggregated farm order</p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#F7F9F5] border border-[#E2EBE0] flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-white border border-[#E2EBE0] flex items-center justify-center text-3xl">
                  {buyerRequirement.emoji}
                </div>
                <div>
                  <div className="font-extrabold text-base text-[#202820]">
                    {selectedFarmers.map((f) => f.farmerName).join(', ')}
                  </div>
                  <div className="text-xs text-[#5C6B5C]">
                    Via Collection Centre CC001 ({buyerRequirement.location})
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E2EBE0] divide-y divide-[#F0F4EE] text-sm">
                <div className="flex justify-between px-4 py-3">
                  <span className="text-[#5C6B5C]">Crop</span>
                  <strong>{buyerRequirement.name}</strong>
                </div>
                <div className="flex justify-between px-4 py-3">
                  <span className="text-[#5C6B5C]">Order Quantity</span>
                  <strong>{buyerRequirement.quantityKg.toLocaleString()} kg</strong>
                </div>
                <div className="flex justify-between px-4 py-3">
                  <span className="text-[#5C6B5C]">Matched Price (avg)</span>
                  <strong className="text-[#167A43]">₹{avgMatchedPrice.toFixed(1)} / kg</strong>
                </div>
                <div className="flex justify-between px-4 py-3 bg-[#EAF6EE]/50">
                  <span className="font-bold text-[#202820]">Total Payable</span>
                  <strong className="text-lg text-[#167A43]">
                    ₹{Math.round(buyerRequirement.quantityKg * avgMatchedPrice).toLocaleString()}
                  </strong>
                </div>
              </div>

              <div className="space-y-2.5">
                <button
                  onClick={handleRazorpayCheckout}
                  disabled={payingRzp}
                  className="w-full py-3.5 rounded-2xl bg-[#0B4D25] hover:bg-[#167A43] text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <CreditCard className="w-4 h-4 text-[#F4B942]" />
                  {payingRzp
                    ? 'Processing Razorpay...'
                    : `Pay ₹${Math.round(buyerRequirement.quantityKg * avgMatchedPrice).toLocaleString()} with Razorpay`}
                </button>

                <button
                  onClick={() =>
                    createBuyerOrder({
                      crop: buyerRequirement,
                      quantityKg: buyerRequirement.quantityKg,
                      avgPrice: avgMatchedPrice,
                      farmersCount: selectedFarmers.length,
                      farmerNames: selectedFarmers.map((f) => f.farmerName).join(', '),
                    })
                  }
                  className="w-full py-3 rounded-2xl bg-[#EAF6EE] hover:bg-[#d8efe0] text-[#167A43] font-bold text-xs cursor-pointer"
                >
                  {t.confirmOrder} (Pay at Hub CC001)
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* BUYER VOICE REQUIREMENT */}
      {buyerTab === 'voice' && <VoiceAssistantView mode="buyer" />}

      {/* BUYER ORDERS + 8-STEP TRACKING + RECEIVE & RATE */}
      {buyerTab === 'orders' && activeOrder && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Order List */}
          <div className="lg:col-span-5 space-y-3">
            <h2 className="text-xl font-extrabold text-[#202820]">My {t.orders}</h2>
            {orders.map((ord) => {
              const selected = ord.id === activeOrder.id;
              return (
                <button
                  key={ord.id}
                  onClick={() => setActiveOrderId(ord.id)}
                  className={`w-full p-4 rounded-3xl border-2 text-left flex items-center justify-between gap-3 transition cursor-pointer ${
                    selected ? 'border-[#167A43] bg-white shadow-sm' : 'border-[#E2EBE0] bg-white/70'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{ord.emoji}</span>
                    <div>
                      <div className="text-xs font-bold text-[#167A43]">#{ord.id}</div>
                      <div className="font-extrabold text-sm text-[#202820]">
                        {ord.cropName} — {ord.quantity.toLocaleString()} kg
                      </div>
                      <div className="text-xs text-[#5C6B5C]">
                        ₹{ord.totalAmount.toLocaleString()} • {ord.createdAt}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 ${
                      ord.trackingStepIndex === 7
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#EAF6EE] text-[#167A43]'
                    }`}
                  >
                    {ord.trackingStepIndex === 7 ? 'Completed' : 'In Progress'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right: 8-Stage Order Tracking & Rating (#13 / #17 / #18) */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-[#E2EBE0] p-5 sm:p-6 space-y-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#F0F4EE]">
              <div>
                <div className="text-xs font-bold text-[#167A43] uppercase">{t.orderTracking}</div>
                <h3 className="text-lg font-extrabold text-[#202820]">
                  Order #{activeOrder.id} • {activeOrder.cropName} ({activeOrder.quantity.toLocaleString()} kg)
                </h3>
                <p className="text-xs text-[#5C6B5C]">
                  From {activeOrder.farmerName} • Hub {activeOrder.centreId}
                </p>
              </div>
              {activeOrder.trackingStepIndex < 7 && (
                <button
                  onClick={() => advanceTrackingStep(activeOrder.id)}
                  className="px-3.5 py-2 rounded-xl bg-[#EAF6EE] hover:bg-[#d8efe0] text-[#167A43] font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Truck className="w-3.5 h-3.5" />
                  Simulate Next Stage
                </button>
              )}
            </div>

            {/* Vertical Stepper */}
            <div className="space-y-3">
              {TRACKING_STEPS.map((step, idx) => {
                const done = idx <= activeOrder.trackingStepIndex;
                const current = idx === activeOrder.trackingStepIndex;
                return (
                  <div key={step.key} className="flex items-start gap-3">
                    <div className="flex flex-col items-center">
                      {done ? (
                        <CheckCircle2
                          className={`w-5 h-5 ${current ? 'text-[#39A96B]' : 'text-[#167A43]'}`}
                        />
                      ) : (
                        <Circle className="w-5 h-5 text-[#CBD8CB]" />
                      )}
                      {idx < TRACKING_STEPS.length - 1 && (
                        <div
                          className={`w-0.5 h-5 mt-1 ${
                            idx < activeOrder.trackingStepIndex ? 'bg-[#167A43]' : 'bg-[#E2EBE0]'
                          }`}
                        />
                      )}
                    </div>
                    <div className="flex-1 -mt-0.5">
                      <div
                        className={`text-sm font-bold ${
                          done ? 'text-[#202820]' : 'text-[#96A596]'
                        }`}
                      >
                        {lang === 'te' ? step.teLabel : step.label}
                      </div>
                      {current && (
                        <div className="text-[11px] font-semibold text-[#39A96B]">
                          Active Stage • Updated live
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* RECEIVE & RATE (#18) when Order Completed */}
            {activeOrder.trackingStepIndex === 7 && (
              <div className="p-5 rounded-3xl bg-gradient-to-b from-[#EAF6EE] to-white border-2 border-[#39A96B]/50 space-y-4 text-center">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-white border border-[#E2EBE0] shadow-xs flex items-center justify-center text-4xl">
                  {activeOrder.emoji}
                </div>
                <div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#167A43] text-white text-xs font-extrabold mb-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {t.orderReceived}
                  </div>
                  <p className="text-sm font-bold text-[#202820]">
                    You received {activeOrder.quantity.toLocaleString()} kg of {activeOrder.cropName}
                  </p>
                </div>

                {activeOrder.rated ? (
                  <div className="p-3 rounded-2xl bg-white border border-[#E2EBE0] text-xs font-bold text-[#167A43] flex items-center justify-center gap-1.5">
                    <Star className="w-4 h-4 fill-[#F4B942] text-[#F4B942]" />
                    Rated {activeOrder.rating}/5 — “{activeOrder.feedback || 'Great quality harvest!'}”
                  </div>
                ) : (
                  <div className="space-y-3 bg-white p-4 rounded-2xl border border-[#E2EBE0] text-left">
                    <div className="text-xs font-extrabold text-[#202820] text-center">{t.rateExperience}</div>
                    <div className="flex items-center justify-center gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          onClick={() => setRatingVal(star)}
                          className="cursor-pointer transition hover:scale-110"
                        >
                          <Star
                            className={`w-7 h-7 ${
                              star <= ratingVal
                                ? 'fill-[#F4B942] text-[#F4B942]'
                                : 'text-slate-300'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={feedbackText}
                      onChange={(e) => setFeedbackText(e.target.value)}
                      placeholder="Write quick feedback for the farmer..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F7F9F5] border border-[#E2EBE0] text-xs outline-none focus:border-[#167A43]"
                    />
                    <button
                      onClick={() => {
                        submitOrderRating(activeOrder.id, ratingVal, feedbackText);
                        setFeedbackText('');
                      }}
                      className="w-full py-3 rounded-xl bg-[#167A43] hover:bg-[#0B4D25] text-white font-bold text-xs shadow-sm cursor-pointer"
                    >
                      {t.submitFeedback}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* BUYER PROFILE */}
      {buyerTab === 'profile' && (
        <div className="max-w-lg mx-auto bg-white rounded-3xl border border-[#E2EBE0] p-6 space-y-5 shadow-xs">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-[#F4B942] text-[#172817] flex items-center justify-center">
              <User className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-[#202820]">Srinivas Garu</h3>
              <p className="text-xs text-[#5C6B5C]">Wholesale Buyer • +91 {phone}</p>
              <p className="text-xs text-[#167A43] font-semibold mt-0.5">Vijayawada Market Yard</p>
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[#F0F4EE]">
            <div className="w-full p-3.5 rounded-2xl bg-[#F7F9F5] border border-[#E2EBE0] flex items-center justify-between gap-3 text-sm font-bold">
              <span className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#167A43]" />
                Google Translate
              </span>
              <select
                value={googleLang}
                onChange={(e) => changeLanguage(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-white border border-[#E2EBE0] text-xs font-bold text-[#167A43] outline-none cursor-pointer"
              >
                {SUPPORTED_LANGUAGES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.native} ({item.name})
                  </option>
                ))}
              </select>
            </div>
            <button
              onClick={() => switchRoleQuick('farmer')}
              className="w-full p-3.5 rounded-2xl bg-[#F7F9F5] border border-[#E2EBE0] flex items-center justify-between text-sm font-bold cursor-pointer"
            >
              <span>Switch to Farmer Portal</span>
              <span className="text-[#167A43]">Open →</span>
            </button>
            <button
              onClick={resetDemoData}
              className="w-full p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-center gap-2 text-sm font-bold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Demo Data
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
