import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Globe,
  KeyRound,
  Lock,
  Mail,
  Mic,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sprout,
  Tractor,
  TrendingUp,
  UserPlus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from './BrandLogo';
import { CropImage } from './CropImage';
import { SUPPORTED_LANGUAGES } from './GoogleTranslateWidget';

const DEMO_CREDENTIALS = [
  { role: 'farmer', label: 'Farmer', id: 'ramesh@pantasetu.in', pass: 'farmer123' },
  { role: 'buyer', label: 'Buyer', id: 'srinivas@pantasetu.in', pass: 'buyer123' },
  { role: 'centre', label: 'Hub CC001', id: 'hub@pantasetu.in', pass: 'hub123' },
  { role: 'admin', label: 'Admin', id: 'admin@pantasetu.in', pass: 'admin123' },
];

export function OnboardingFlow() {
  const {
    stage,
    setStage,
    lang,
    googleLang,
    changeLanguage,
    t,
    phone,
    setPhone,
    loginWithCredentials,
    registerAccount,
    sendLoginOtp,
    verifyLoginOtp,
    role,
    setRole,
    switchRoleQuick,
    viewMode,
    setViewMode,
    showToast,
  } = useApp();

  const [authMode, setAuthMode] = useState('credentials'); // 'credentials' | 'register' | 'otp'
  const [identifier, setIdentifier] = useState('ramesh@pantasetu.in');
  const [password, setPassword] = useState('farmer123');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [regForm, setRegForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'buyer',
    location: 'Vijayawada',
  });

  const [otp, setOtp] = useState(Array(6).fill(''));
  const [countdown, setCountdown] = useState(24);
  const otpRefs = useRef([]);

  useEffect(() => {
    if (stage !== 'otp') return;
    setCountdown(24);
    const timer = setInterval(() => {
      setCountdown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [stage]);

  const handleOtpChange = (index, val) => {
    const digit = val.replace(/\D/g, '').slice(-1);
    const next = [...otp];
    next[index] = digit;
    setOtp(next);
    if (digit && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  // 1. SPLASH / FIRST LANDING PAGE (Features user's hero-farm.jpg & panta-setu-logo.jpg)
  if (stage === 'splash') {
    const isFrame = viewMode === 'mobile-frame';
    return (
      <div className="min-h-full flex flex-col justify-between bg-[#0B4D25] text-white relative overflow-hidden animate-fade-up">
        {/* Background ambient photo + rich agri gradient */}
        <div className="absolute inset-0">
          <img
            src="/images/hero-farm.jpg"
            alt="Panta Setu Smart Farming Showcase"
            className="w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#083B1C]/85 via-[#167A43]/70 to-[#083B1C]/95" />
        </div>

        <div
          className={`relative z-10 w-full mx-auto px-5 py-6 md:px-10 md:py-10 flex-1 flex flex-col justify-between ${
            isFrame ? 'max-w-md' : 'max-w-6xl'
          }`}
        >
          {/* Top Brand Row */}
          <div className="flex items-center justify-between gap-3">
            <BrandLogo size="md" light />
            {!isFrame && (
              <button
                onClick={() => setStage('language')}
                className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur border border-white/20 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-[#F4B942]" />
                Google Translate
              </button>
            )}
          </div>

          {/* Center Responsive Hero (Mobile stacked vs Desktop 2-col) */}
          <div
            className={`my-6 grid gap-6 items-center ${
              isFrame ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12 lg:gap-10'
            }`}
          >
            {/* Left Copy & Features */}
            <div className={isFrame ? '' : 'lg:col-span-7 space-y-5'}>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F4B942]/20 border border-[#F4B942]/50 text-[#F4B942] text-xs font-bold mb-3">
                <Sparkles className="w-3.5 h-3.5" />
                {t.subTagline}
              </div>

              <h1
                className={`font-extrabold tracking-tight leading-tight ${
                  isFrame ? 'text-2xl' : 'text-3xl sm:text-4xl lg:text-5xl'
                }`}
              >
                {t.tagline}
              </h1>

              <p className="text-emerald-100/90 text-sm sm:text-base mt-3 leading-relaxed max-w-xl">
                {lang === 'en'
                  ? 'Shop farm-direct produce with transparent mandi pricing, or speak in 12 Indian languages to list crops, match nearby wholesale buyers, and track collection hub deliveries.'
                  : 'తెలుగు + ఇంగ్లీష్ AI వాయిస్‌తో పంటల నమోదు, కొనుగోలుదారుల తక్షణ అనుసంధానం, మరియు రైతులకు న్యాయమైన ధరలు.'}
              </p>

              {/* Feature Pills */}
              <div className="flex flex-wrap gap-2 mt-4">
                {[
                  { icon: Mic, label: lang === 'en' ? 'Multilingual Voice AI' : 'AI వాయిస్ (తెలుగు)' },
                  { icon: Sprout, label: lang === 'en' ? 'Direct Farm-to-Buyer' : 'నేరుగా కొనుగోలు' },
                  { icon: TrendingUp, label: lang === 'en' ? 'Live Mandi Pricing' : 'న్యాయమైన ధర' },
                ].map((pill) => (
                  <span
                    key={pill.label}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-white"
                  >
                    <pill.icon className="w-3.5 h-3.5 text-[#F4B942]" />
                    {pill.label}
                  </span>
                ))}
              </div>

              {/* Primary CTAs */}
              <div className="flex flex-col sm:flex-row flex-wrap gap-3 mt-6">
                <button
                  onClick={() => switchRoleQuick('buyer')}
                  className="px-6 py-3.5 rounded-2xl bg-[#F4B942] hover:bg-[#e5aa32] text-[#172817] font-extrabold text-sm sm:text-base shadow-lg shadow-black/20 flex items-center justify-center gap-2 transition active:scale-[0.98] cursor-pointer"
                >
                  Browse Fresh Harvest
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setStage('login')}
                  className="px-5 py-3.5 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur border border-white/25 text-white font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  Portal Sign In
                </button>
                <button
                  onClick={() => setStage('language')}
                  className="px-5 py-3.5 rounded-2xl bg-[#083B1C]/70 hover:bg-[#083B1C] border border-white/20 text-emerald-100 font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  {t.getStarted}
                </button>
              </div>
            </div>

            {/* Right Live Website Showcase Card (Desktop) */}
            {!isFrame && (
              <div className="lg:col-span-5">
                <div className="rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 p-5 shadow-2xl space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#4ADE80] animate-pulse" />
                      <span className="text-xs font-extrabold uppercase tracking-wider text-[#F4B942]">
                        Live Today • Hub CC001
                      </span>
                    </div>
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/15 text-white font-semibold">
                      Vijayawada & Guntur
                    </span>
                  </div>

                  {/* Mini Live Mandi Market Rates */}
                  <div className="space-y-2">
                    {[
                      { cropId: 'tomato', emoji: '🍅', name: 'Tomato Grade A', te: 'టమోటా', farm: 'Ramesh Garu • 10 km', price: '₹18/kg', stock: '1,000 kg' },
                      { cropId: 'onion', emoji: '🧅', name: 'Red Onion', te: 'ఉల్లిపాయ', farm: 'Lakshmi Devi • 12 km', price: '₹22/kg', stock: '1,500 kg' },
                      { cropId: 'chilli', emoji: '🌶️', name: 'Guntur Chilli', te: 'మిరప', farm: 'Teja Farms • 19 km', price: '₹58/kg', stock: '600 kg' },
                    ].map((lot) => (
                      <div
                        key={lot.name}
                        className="p-2.5 rounded-2xl bg-[#083B1C]/75 border border-white/15 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <CropImage
                            cropId={lot.cropId}
                            emoji={lot.emoji}
                            alt={lot.name}
                            className="w-11 h-11 rounded-xl ring-1 ring-white/25"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-white truncate">
                              {lot.name} <span className="text-emerald-200/80 text-xs">({lot.te})</span>
                            </div>
                            <div className="text-[11px] text-emerald-100/75 truncate">
                              {lot.farm} • {lot.stock}
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-sm font-extrabold text-[#F4B942]">{lot.price}</div>
                          <div className="text-[10px] text-emerald-200">Verified</div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Quick Stats + Blueprint Shortcut */}
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/15 text-center">
                    <div className="p-2 rounded-xl bg-white/5">
                      <div className="text-base font-extrabold text-white">2,840+</div>
                      <div className="text-[10px] text-emerald-100/80">Farmers</div>
                    </div>
                    <div className="p-2 rounded-xl bg-white/5">
                      <div className="text-base font-extrabold text-[#F4B942]">0%</div>
                      <div className="text-[10px] text-emerald-100/80">Middlemen</div>
                    </div>
                    <div className="p-2 rounded-xl bg-white/5">
                      <div className="text-base font-extrabold text-white">10+</div>
                      <div className="text-[10px] text-emerald-100/80">Languages</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Quick Role Preview Bar */}
          <div className="pt-4 border-t border-white/15">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <p className="text-[11px] uppercase tracking-wider text-emerald-200/80 font-semibold">
                Choose Your Portal • Buyer Marketplace is open; staff & farmer portals verify credentials
              </p>
              <button
                onClick={() => setViewMode('screens')}
                className="text-[11px] font-bold text-[#F4B942] hover:underline cursor-pointer"
              >
                Explore All 24 UI/UX Screens →
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { id: 'buyer', label: 'Buyer Marketplace', sub: 'Open Preview • Cart', icon: ShoppingBag },
                { id: 'farmer', label: 'Farmer Portal', sub: 'Voice List • Orders', icon: Tractor },
                { id: 'centre', label: 'Hub CC001', sub: 'Quality & Stock', icon: Building2 },
                { id: 'admin', label: 'Admin Control', sub: 'Analytics & KYC', icon: ShieldCheck },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => switchRoleQuick(item.id)}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-left text-white transition cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-xl bg-[#083B1C]/80 flex items-center justify-center shrink-0">
                    <item.icon className="w-4 h-4 text-[#F4B942]" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold truncate">{item.label}</div>
                    <div className="text-[10px] text-emerald-100/80 truncate">{item.sub}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Wrapper card for Steps 2-5
  return (
    <div className="min-h-full bg-[#F7F9F5] flex flex-col items-center justify-center p-4 sm:p-8 animate-fade-up">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-[#E2EBE0] overflow-hidden">
        {/* Top bar */}
        <div className="px-5 pt-5 pb-3 flex items-center justify-between border-b border-[#F0F4EE]">
          <button
            onClick={() => {
              if (stage === 'language') setStage('splash');
              else if (stage === 'login') setStage('language');
              else if (stage === 'otp') setStage('login');
              else if (stage === 'role') setStage('otp');
            }}
            className="w-9 h-9 rounded-full bg-[#F7F9F5] hover:bg-[#E8F3EB] flex items-center justify-center text-[#202820] transition cursor-pointer"
            aria-label="Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <BrandLogo size="sm" showText={false} />
          <div className="flex items-center gap-1">
            {['language', 'login', 'otp', 'role'].map((stepName) => (
              <span
                key={stepName}
                className={`h-1.5 rounded-full transition-all ${
                  stage === stepName ? 'w-5 bg-[#167A43]' : 'w-1.5 bg-[#D4E2D4]'
                }`}
              />
            ))}
          </div>
        </div>

        {/* 2. LANGUAGE SELECTION (Powered by Google Translate) */}
        {stage === 'language' && (
          <div className="p-6 text-center space-y-5">
            <div className="flex justify-center">
              <BrandLogo size="lg" showText={false} />
            </div>
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#EAF6EE] text-[#167A43] text-[10px] font-extrabold uppercase mb-1.5">
                <Globe className="w-3 h-3" /> Google Translate Enabled
              </span>
              <h2 className="text-xl font-extrabold text-[#202820]">Choose Your Language</h2>
              <p className="text-xs text-[#5C6B5C] mt-1">
                Translate the entire app instantly with Google Translate
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-left max-h-64 overflow-y-auto no-scrollbar pr-0.5">
              {SUPPORTED_LANGUAGES.map((option) => {
                const active = googleLang === option.code;
                return (
                  <button
                    key={option.code}
                    onClick={() => changeLanguage(option.code)}
                    className={`p-3 rounded-2xl border-2 flex items-center justify-between gap-2 transition cursor-pointer ${
                      active
                        ? 'border-[#167A43] bg-[#EAF6EE]'
                        : 'border-[#E2EBE0] bg-white hover:border-[#39A96B]/50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                          active ? 'bg-[#167A43] text-white' : 'bg-[#F0F4EE] text-[#167A43]'
                        }`}
                      >
                        {option.badge}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-[#202820] truncate">{option.native}</div>
                        <div className="text-[10px] text-[#5C6B5C] truncate">{option.name}</div>
                      </div>
                    </div>
                    {active && (
                      <div className="w-5 h-5 rounded-full bg-[#167A43] text-white flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => setStage('login')}
              className="w-full py-3.5 rounded-2xl bg-[#167A43] hover:bg-[#0B4D25] text-white font-bold text-base shadow-md shadow-[#167A43]/25 flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {t.continueBtn}
              <ArrowRight className="w-4 h-4" />
            </button>
            <p className="text-xs text-[#5C6B5C]">{t.changeLanguageLater}</p>
          </div>
        )}

        {/* 3. CREDENTIAL LOGIN / REGISTER / OTP */}
        {stage === 'login' && (
          <div className="p-5 sm:p-6 space-y-4">
            <div className="text-center space-y-1.5">
              <div className="flex justify-center">
                <BrandLogo size="md" />
              </div>
              <h2 className="text-xl font-extrabold text-[#202820] pt-1">{t.loginTitle}</h2>
              <p className="text-xs text-[#5C6B5C]">
                Sign in with your verified credentials, register, or use Mobile OTP
              </p>
            </div>

            {/* Auth Tabs */}
            <div className="grid grid-cols-3 gap-1 bg-[#F7F9F5] p-1 rounded-2xl border border-[#E2EBE0] text-xs font-bold">
              <button
                onClick={() => {
                  setAuthMode('credentials');
                  setAuthError('');
                }}
                className={`py-2 rounded-xl flex items-center justify-center gap-1 cursor-pointer transition ${
                  authMode === 'credentials' ? 'bg-[#167A43] text-white shadow-2xs' : 'text-[#5C6B5C]'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                Sign In
              </button>
              <button
                onClick={() => {
                  setAuthMode('register');
                  setAuthError('');
                }}
                className={`py-2 rounded-xl flex items-center justify-center gap-1 cursor-pointer transition ${
                  authMode === 'register' ? 'bg-[#167A43] text-white shadow-2xs' : 'text-[#5C6B5C]'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                Sign Up
              </button>
              <button
                onClick={() => {
                  setAuthMode('otp');
                  setAuthError('');
                }}
                className={`py-2 rounded-xl flex items-center justify-center gap-1 cursor-pointer transition ${
                  authMode === 'otp' ? 'bg-[#167A43] text-white shadow-2xs' : 'text-[#5C6B5C]'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                OTP
              </button>
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700">
                {authError}
              </div>
            )}

            {/* TAB 1: CREDENTIALS LOGIN */}
            {authMode === 'credentials' && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setAuthError('');
                  setAuthBusy(true);
                  const res = await loginWithCredentials(identifier, password);
                  setAuthBusy(false);
                  if (!res.ok) setAuthError(res.error);
                }}
                className="space-y-3"
              >
                <div>
                  <label className="text-[11px] font-bold text-[#5C6B5C] uppercase">
                    Email or 10-Digit Phone
                  </label>
                  <div className="mt-1 flex items-center gap-2 px-3 py-2.5 rounded-2xl border-2 border-[#E2EBE0] focus-within:border-[#167A43] bg-[#F7F9F5]">
                    <Mail className="w-4 h-4 text-[#5C6B5C] shrink-0" />
                    <input
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="ramesh@pantasetu.in or 9876543210"
                      className="w-full bg-transparent text-sm font-bold text-[#202820] outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-[#5C6B5C] uppercase">Password</label>
                  <div className="mt-1 flex items-center gap-2 px-3 py-2.5 rounded-2xl border-2 border-[#E2EBE0] focus-within:border-[#167A43] bg-[#F7F9F5]">
                    <Lock className="w-4 h-4 text-[#5C6B5C] shrink-0" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      className="w-full bg-transparent text-sm font-bold text-[#202820] outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full py-3 rounded-2xl bg-[#167A43] hover:bg-[#0B4D25] text-white font-bold text-sm shadow-md shadow-[#167A43]/25 transition cursor-pointer disabled:opacity-60"
                >
                  {authBusy ? 'Verifying Credentials...' : 'Sign In to Portal'}
                </button>

                {/* Created Demo Credentials Box */}
                <div className="p-3 rounded-2xl bg-[#F7F9F5] border border-[#E2EBE0] space-y-2">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#167A43]">
                    Created Portal Credentials (Tap to Autofill)
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {DEMO_CREDENTIALS.map((cred) => (
                      <button
                        key={cred.role}
                        type="button"
                        onClick={() => {
                          setIdentifier(cred.id);
                          setPassword(cred.pass);
                          setAuthError('');
                        }}
                        className="p-2 rounded-xl bg-white hover:bg-[#EAF6EE] border border-[#E2EBE0] text-left transition cursor-pointer"
                      >
                        <div className="text-[11px] font-extrabold text-[#202820]">{cred.label}</div>
                        <div className="text-[10px] text-[#5C6B5C] truncate">{cred.id}</div>
                        <div className="text-[10px] font-mono text-[#167A43]">pw: {cred.pass}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </form>
            )}

            {/* TAB 2: REGISTER NEW ACCOUNT */}
            {authMode === 'register' && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setAuthError('');
                  setAuthBusy(true);
                  const res = await registerAccount(regForm);
                  setAuthBusy(false);
                  if (!res.ok) setAuthError(res.error);
                }}
                className="space-y-2.5"
              >
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Full Name"
                    value={regForm.name}
                    onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                    className="px-3 py-2.5 rounded-xl bg-[#F7F9F5] border border-[#E2EBE0] text-xs font-bold outline-none focus:border-[#167A43]"
                  />
                  <select
                    value={regForm.role}
                    onChange={(e) => setRegForm({ ...regForm, role: e.target.value })}
                    className="px-3 py-2.5 rounded-xl bg-[#F7F9F5] border border-[#E2EBE0] text-xs font-bold outline-none focus:border-[#167A43]"
                  >
                    <option value="buyer">Buyer</option>
                    <option value="farmer">Farmer</option>
                    <option value="centre">Collection Hub</option>
                  </select>
                </div>
                <input
                  type="email"
                  required
                  placeholder="Email address"
                  value={regForm.email}
                  onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F7F9F5] border border-[#E2EBE0] text-xs font-bold outline-none focus:border-[#167A43]"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="tel"
                    required
                    placeholder="10-digit Phone"
                    value={regForm.phone}
                    onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                    className="px-3 py-2.5 rounded-xl bg-[#F7F9F5] border border-[#E2EBE0] text-xs font-bold outline-none focus:border-[#167A43]"
                  />
                  <input
                    type="text"
                    placeholder="City / Mandi"
                    value={regForm.location}
                    onChange={(e) => setRegForm({ ...regForm, location: e.target.value })}
                    className="px-3 py-2.5 rounded-xl bg-[#F7F9F5] border border-[#E2EBE0] text-xs font-bold outline-none focus:border-[#167A43]"
                  />
                </div>
                <input
                  type="password"
                  required
                  minLength={4}
                  placeholder="Create Password (min 4 chars)"
                  value={regForm.password}
                  onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#F7F9F5] border border-[#E2EBE0] text-xs font-bold outline-none focus:border-[#167A43]"
                />
                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full py-3 rounded-2xl bg-[#167A43] hover:bg-[#0B4D25] text-white font-bold text-sm cursor-pointer disabled:opacity-60"
                >
                  {authBusy ? 'Creating Account...' : 'Create Account & Sign In'}
                </button>
              </form>
            )}

            {/* TAB 3: MOBILE OTP */}
            {authMode === 'otp' && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#202820] uppercase tracking-wide">
                    {t.mobileNumber}
                  </label>
                  <div className="flex items-center gap-2 p-2 rounded-2xl border-2 border-[#E2EBE0] focus-within:border-[#167A43] bg-[#F7F9F5]">
                    <span className="px-3 py-2 rounded-xl bg-white border border-[#E2EBE0] text-sm font-bold text-[#202820]">
                      +91
                    </span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="98765 43210"
                      className="w-full bg-transparent px-2 py-2 text-base font-bold text-[#202820] outline-none"
                    />
                  </div>
                </div>

                <button
                  disabled={authBusy}
                  onClick={async () => {
                    setAuthError('');
                    setAuthBusy(true);
                    try {
                      const res = await sendLoginOtp(phone);
                      if (res?.ok) {
                        setOtp(Array(6).fill(''));
                        setStage('otp');
                      } else if (res?.error) {
                        setAuthError(`${res.error} Use Sign In with Email/Password tab above.`);
                      }
                    } finally {
                      setAuthBusy(false);
                    }
                  }}
                  className="w-full py-3 rounded-2xl bg-[#167A43] hover:bg-[#0B4D25] text-white font-bold text-sm shadow-md shadow-[#167A43]/25 transition cursor-pointer disabled:opacity-60"
                >
                  {authBusy ? 'Sending code...' : t.sendOtp}
                </button>
              </div>
            )}

            <p className="text-[11px] text-center text-[#5C6B5C] leading-relaxed">{t.termsNote}</p>
          </div>
        )}

        {/* 4. OTP VERIFICATION */}
        {stage === 'otp' && (
          <div className="p-6 space-y-6 text-center">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#EAF6EE] border border-[#39A96B]/30 flex items-center justify-center text-[#167A43]">
              <ShieldCheck className="w-8 h-8" />
            </div>

            <div>
              <h2 className="text-xl font-extrabold text-[#202820]">{t.verifyOtpTitle}</h2>
              <p className="text-xs text-[#5C6B5C] mt-1">
                {t.otpSubtitle} <span className="font-bold text-[#202820]">+91 {phone}</span>
              </p>
            </div>

            <div className="flex justify-center gap-2">
              {otp.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => (otpRefs.current[i] = el)}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(i, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(i, e)}
                  className="w-11 h-12 rounded-xl border-2 border-[#E2EBE0] focus:border-[#167A43] bg-[#F7F9F5] text-center text-lg font-extrabold text-[#202820] outline-none transition"
                />
              ))}
            </div>

            {authError && (
              <p className="text-xs font-bold text-red-700" role="alert">
                {authError}
              </p>
            )}

            <div className="text-xs text-[#5C6B5C]">
              {countdown > 0 ? (
                <span>
                  {t.resendOtp} <strong className="text-[#167A43]">00:{String(countdown).padStart(2, '0')}</strong>
                </span>
              ) : (
                <button
                  disabled={authBusy}
                  onClick={async () => {
                    setAuthError('');
                    setAuthBusy(true);
                    try {
                      const res = await sendLoginOtp(phone);
                      if (res?.ok) {
                        setOtp(Array(6).fill(''));
                        setCountdown(24);
                      } else if (res?.error) {
                        setAuthError(res.error);
                      }
                    } finally {
                      setAuthBusy(false);
                    }
                  }}
                  className="text-[#167A43] font-bold underline cursor-pointer disabled:opacity-60"
                >
                  {authBusy ? 'Sending...' : 'Resend code'}
                </button>
              )}
            </div>

            <button
              disabled={authBusy || otp.join('').length !== 6}
              onClick={async () => {
                setAuthError('');
                setAuthBusy(true);
                try {
                  const res = await verifyLoginOtp(phone, otp.join(''));
                  if (res?.ok) {
                    setStage('role');
                  } else if (res?.error) {
                    setAuthError(res.error);
                  }
                } finally {
                  setAuthBusy(false);
                }
              }}
              className="w-full py-3.5 rounded-2xl bg-[#167A43] hover:bg-[#0B4D25] text-white font-bold text-base shadow-md shadow-[#167A43]/25 transition cursor-pointer disabled:opacity-60"
            >
              {authBusy ? 'Verifying code...' : t.verifyContinue}
            </button>
          </div>
        )}

        {/* 5. SELECT USER ROLE */}
        {stage === 'role' && (
          <div className="p-6 space-y-5">
            <div className="text-center">
              <h2 className="text-lg font-extrabold text-[#202820]">{t.selectRoleTitle}</h2>
              <p className="text-xs text-[#5C6B5C] mt-1">
                {lang === 'en' ? 'Choose a role to enter its interactive portal' : 'మీ పాత్రను ఎంచుకోండి'}
              </p>
            </div>

            <div className="space-y-3">
              {[
                {
                  id: 'farmer',
                  title: t.farmerRole,
                  desc: t.farmerRoleDesc,
                  icon: Tractor,
                  badge: 'Sell Crops',
                  accent: 'bg-emerald-50 border-[#39A96B]/40 text-[#167A43]',
                },
                {
                  id: 'buyer',
                  title: t.buyerRole,
                  desc: t.buyerRoleDesc,
                  icon: ShoppingBag,
                  badge: 'Buy Fresh',
                  accent: 'bg-amber-50 border-[#F4B942]/60 text-amber-800',
                },
                {
                  id: 'centre',
                  title: t.centreRole,
                  desc: t.centreRoleDesc,
                  icon: Building2,
                  badge: 'Hub CC001',
                  accent: 'bg-teal-50 border-teal-300 text-teal-800',
                },
                {
                  id: 'admin',
                  title: t.adminRole,
                  desc: t.adminRoleDesc,
                  icon: ShieldCheck,
                  badge: 'Analytics',
                  accent: 'bg-slate-50 border-slate-300 text-slate-800',
                },
              ].map((item) => {
                const active = role === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => switchRoleQuick(item.id)}
                    className={`w-full p-4 rounded-2xl border-2 text-left flex items-center gap-3.5 transition cursor-pointer hover:shadow-md ${
                      active
                        ? 'border-[#167A43] bg-[#EAF6EE]'
                        : 'border-[#E2EBE0] bg-white hover:border-[#39A96B]'
                    }`}
                  >
                    <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${item.accent}`}>
                      <item.icon className="w-6 h-6" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-sm text-[#202820]">{item.title}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-[#E2EBE0] text-[#167A43]">
                          {item.badge}
                        </span>
                      </div>
                      <p className="text-xs text-[#5C6B5C] mt-0.5 line-clamp-2">{item.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
