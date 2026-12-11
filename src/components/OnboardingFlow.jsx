import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Globe,
  Mic,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sprout,
  Tractor,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from './BrandLogo';
import { SUPPORTED_LANGUAGES } from './GoogleTranslateWidget';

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
    sendLoginOtp,
    verifyLoginOtp,
    role,
    setRole,
    switchRoleQuick,
    viewMode,
    setViewMode,
    showToast,
  } = useApp();

  const [otp, setOtp] = useState(['2', '8', '4', '7', '1', '6']);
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
            <div className="flex items-center gap-2">
              <button
                onClick={() => setStage('language')}
                className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur border border-white/20 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5 text-[#F4B942]" />
                Google Translate
              </button>
            </div>
          </div>

          {/* Center Responsive Hero (Mobile stacked vs Desktop 2-col) */}
          <div
            className={`my-6 grid gap-6 items-center ${
              isFrame ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12 lg:gap-10'
            }`}
          >
            {/* Left Copy & Features */}
            <div className={isFrame ? '' : 'lg:col-span-6 space-y-5'}>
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
                  ? 'Empowering farmers with Telugu + English AI voice crop listing, instant buyer matching, collection centre transparency, and fair direct prices.'
                  : 'తెలుగు + ఇంగ్లీష్ AI వాయిస్‌తో పంటల నమోదు, కొనుగోలుదారుల తక్షణ అనుసంధానం, మరియు రైతులకు న్యాయమైన ధరలు.'}
              </p>

              {/* Feature Pills */}
              <div className="flex flex-wrap gap-2 mt-4">
                {[
                  { icon: Mic, label: lang === 'en' ? 'AI Voice (Telugu)' : 'AI వాయిస్ (తెలుగు)' },
                  { icon: Sprout, label: lang === 'en' ? 'Direct Farm-to-Buyer' : 'నేరుగా కొనుగోలు' },
                  { icon: TrendingUp, label: lang === 'en' ? 'Live Fair Pricing' : 'న్యాయమైన ధర' },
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
                  onClick={() => setStage('language')}
                  className="px-6 py-3.5 rounded-2xl bg-[#F4B942] hover:bg-[#e5aa32] text-[#172817] font-extrabold text-sm sm:text-base shadow-lg shadow-black/20 flex items-center justify-center gap-2 transition active:scale-[0.98] cursor-pointer"
                >
                  {t.getStarted}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setStage('role')}
                  className="px-5 py-3.5 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur border border-white/25 text-white font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  {t.exploreApp}
                </button>
                <button
                  onClick={() => setViewMode('screens')}
                  className="px-5 py-3.5 rounded-2xl bg-[#083B1C]/80 hover:bg-[#083B1C] border border-[#F4B942]/45 text-[#F4B942] font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  All 24 UI/UX Screens
                </button>
              </div>
            </div>

            {/* Right Showcase Photo (User's Uploaded First-Page Photo) */}
            <div className={isFrame ? '' : 'lg:col-span-6'}>
              <div className="relative rounded-3xl overflow-hidden border-2 border-[#F4B942]/60 shadow-2xl bg-[#083B1C]">
                <img
                  src="/images/hero-farm.jpg"
                  alt="Panta Setu Mobile & Field Experience"
                  className={`w-full object-cover ${
                    isFrame ? 'h-48' : 'h-60 sm:h-72 lg:h-[360px]'
                  }`}
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <img
                      src="/images/panta-setu-logo.jpg"
                      alt="Logo"
                      className="w-9 h-9 rounded-full ring-2 ring-[#F4B942] object-cover"
                    />
                    <div>
                      <p className="text-xs font-bold text-white">Panta Setu Mobile & Web</p>
                      <p className="text-[11px] text-emerald-200">Farmer • Buyer • Hub • Admin</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#39A96B] text-[10px] font-bold uppercase tracking-wider text-white">
                    Live Demo
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Role Preview Bar */}
          <div className="pt-4 border-t border-white/15">
            <p className="text-[11px] uppercase tracking-wider text-emerald-200/80 font-semibold mb-2.5">
              Quick Portal Preview (No Login Needed)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'farmer', label: 'Farmer App', icon: Tractor },
                { id: 'buyer', label: 'Buyer App', icon: ShoppingBag },
                { id: 'centre', label: 'Collection Hub', icon: Building2 },
                { id: 'admin', label: 'Admin Web', icon: ShieldCheck },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => switchRoleQuick(item.id)}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition cursor-pointer"
                >
                  <item.icon className="w-4 h-4 text-[#F4B942] shrink-0" />
                  <span className="truncate">{item.label}</span>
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

        {/* 3. MOBILE LOGIN */}
        {stage === 'login' && (
          <div className="p-6 space-y-6">
            <div className="text-center space-y-2">
              <div className="flex justify-center">
                <BrandLogo size="lg" />
              </div>
              <h2 className="text-xl font-extrabold text-[#202820] pt-2">{t.loginTitle}</h2>
              <p className="text-xs text-[#5C6B5C]">
                {lang === 'en' ? 'Enter your mobile number for quick OTP login' : 'కొనసాగడానికి మీ మొబైల్ నంబర్ నమోదు చేయండి'}
              </p>
            </div>

            <div className="space-y-2">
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
              onClick={async () => {
                await sendLoginOtp(phone);
                setStage('otp');
              }}
              className="w-full py-3.5 rounded-2xl bg-[#167A43] hover:bg-[#0B4D25] text-white font-bold text-base shadow-md shadow-[#167A43]/25 transition cursor-pointer"
            >
              {t.sendOtp}
            </button>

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

            <div className="text-xs text-[#5C6B5C]">
              {countdown > 0 ? (
                <span>
                  {t.resendOtp} <strong className="text-[#167A43]">00:{String(countdown).padStart(2, '0')}</strong>
                </span>
              ) : (
                <button
                  onClick={() => {
                    setCountdown(24);
                    showToast('Demo OTP resent: 284716');
                  }}
                  className="text-[#167A43] font-bold underline cursor-pointer"
                >
                  Resend OTP Now
                </button>
              )}
            </div>

            <button
              onClick={async () => {
                const ok = await verifyLoginOtp(phone, otp.join(''));
                if (ok) setStage('role');
              }}
              className="w-full py-3.5 rounded-2xl bg-[#167A43] hover:bg-[#0B4D25] text-white font-bold text-base shadow-md shadow-[#167A43]/25 transition cursor-pointer"
            >
              {t.verifyContinue}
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
                    onClick={() => {
                      setRole(item.id);
                      setStage('app');
                      showToast(`Welcome to ${item.title}!`);
                    }}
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
