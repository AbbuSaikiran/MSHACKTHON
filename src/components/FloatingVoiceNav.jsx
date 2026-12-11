import React, { useState } from 'react';
import {
  Compass,
  Mic,
  Send,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { speakMultilingualText, startDeviceSpeechRecognition } from '../utils/liveAudio';

const QUICK_NAV_COMMANDS = [
  { label: '← Previous Step', cmd: 'Previous step' },
  { label: 'Next Step →', cmd: 'Next step' },
  { label: 'Translate Page', cmd: 'Open translate page' },
  { label: 'Farmer Crops', cmd: 'Open my crops' },
  { label: 'Buyer AI Match', cmd: 'Open buyer matching' },
  { label: 'Place Order Step', cmd: 'Open place order' },
  { label: 'Orders Tracking', cmd: 'Open orders' },
  { label: 'Collection Hub', cmd: 'Open collection centre' },
];

export function FloatingVoiceNav() {
  const {
    stage,
    role,
    farmerTab,
    buyerTab,
    buyerFlowStep,
    centreTab,
    adminTab,
    viewMode,
    navigateByVoice,
    resetDemoData,
    showToast,
  } = useApp();
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [cmdText, setCmdText] = useState('');
  const [lastReply, setLastReply] = useState(null);
  const [pendingSensitive, setPendingSensitive] = useState(null);

  const executeVoiceCommand = async (spoken) => {
    const clean = spoken.trim();
    if (!clean) return;
    setPendingSensitive(null);

    let res = null;
    try {
      res = await api.liveTurn(clean, role === 'buyer' ? 'buyer' : 'farmer', {
        stage,
        role,
        farmerTab,
        buyerTab,
        buyerFlowStep,
        centreTab,
        adminTab,
        viewMode,
      });
    } catch {
      res = null;
    }

    if (res?.requiresConfirmation && res?.intent === 'sensitive_action') {
      setPendingSensitive(res);
      speakMultilingualText(res.regeneratedReply, res.detectedLanguage?.bcp47 || 'en-IN');
      return;
    }

    if (res?.navigationTarget) {
      setLastReply({
        lang: res.detectedLanguage?.native || 'English',
        reply: res.regeneratedReply,
      });
      speakMultilingualText(res.regeneratedReply, res.detectedLanguage?.bcp47 || 'en-IN');
      navigateByVoice(res.navigationTarget);
      setTimeout(() => setOpen(false), 900);
      return;
    }

    // Fallback keyword navigation if user spoke a generic portal name
    const lower = clean.toLowerCase();
    if (lower.includes('farmer')) navigateByVoice({ role: 'farmer', tab: 'home', label: 'Farmer Dashboard' });
    else if (lower.includes('buyer')) navigateByVoice({ role: 'buyer', tab: 'home', label: 'Buyer Dashboard' });
    else if (lower.includes('hub') || lower.includes('centre')) navigateByVoice({ role: 'centre', tab: 'home', label: 'Collection Hub' });
    else if (lower.includes('admin')) navigateByVoice({ role: 'admin', tab: 'overview', label: 'Admin Portal' });
    else if (lower.includes('order')) navigateByVoice({ tab: 'orders', label: 'Orders' });
    else if (lower.includes('first') || lower.includes('home')) navigateByVoice({ stage: 'splash', label: 'First Page' });
    else {
      showToast('Try: "Open Buyer Matching" or "Open Collection Hub"', 'info');
      return;
    }
    setOpen(false);
  };

  const handleMicTap = () => {
    setListening(true);
    const rec = startDeviceSpeechRecognition('en-IN', {
      onInterim: (t) => setCmdText(t),
      onFinal: (t) => {
        setCmdText(t);
        setListening(false);
        executeVoiceCommand(t);
      },
      onError: () => setListening(false),
      onEnd: () => setListening(false),
    });
    if (!rec) setListening(false);
  };

  // Position cleanly inside phone frame or responsive screen without colliding with mobile bottom nav
  const btnPosition =
    viewMode === 'mobile-frame'
      ? 'fixed bottom-6 right-6'
      : 'fixed bottom-20 right-4 md:bottom-6 md:right-6';

  return (
    <>
      <button
        onClick={() => setOpen((v) => !v)}
        className={`${btnPosition} z-40 px-3.5 py-2.5 rounded-full bg-[#0B4D25] hover:bg-[#167A43] text-white shadow-xl border-2 border-[#F4B942] flex items-center gap-2 text-xs font-extrabold transition hover:scale-105 cursor-pointer`}
        title="Voice Navigator across devices"
      >
        <Compass className="w-4 h-4 text-[#F4B942]" />
        <span className="hidden sm:inline">Voice Nav</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-md bg-white rounded-3xl border border-[#E2EBE0] shadow-2xl p-5 space-y-4 animate-fade-up">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-[#EAF6EE] text-[#167A43] flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="font-extrabold text-sm text-[#202820]">
                    Cross-Device Voice Navigator
                  </h3>
                  <p className="text-[11px] text-[#5C6B5C]">
                    Speak or tap to jump anywhere on Mobile or Web
                  </p>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F7F9F5] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleMicTap}
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 cursor-pointer transition ${
                  listening
                    ? 'bg-[#39A96B] text-white animate-pulse-ring'
                    : 'bg-[#167A43] text-white'
                }`}
                title="Speak navigation command"
              >
                <Mic className="w-5 h-5" />
              </button>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  executeVoiceCommand(cmdText);
                }}
                className="flex-1 flex items-center gap-1.5 p-1.5 rounded-2xl bg-[#F7F9F5] border border-[#E2EBE0]"
              >
                <input
                  type="text"
                  value={cmdText}
                  onChange={(e) => setCmdText(e.target.value)}
                  placeholder='Say "Open Orders" or "నా పంటలు"...'
                  className="flex-1 bg-transparent px-2.5 py-1.5 text-xs font-semibold outline-none"
                />
                <button
                  type="submit"
                  className="p-2 rounded-xl bg-[#167A43] text-white cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>

            {pendingSensitive && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 space-y-2">
                <div className="text-[11px] font-extrabold text-amber-900 uppercase">
                  Security Gate: {pendingSensitive.sensitiveAction}
                </div>
                <p className="text-xs text-[#202820] font-semibold">
                  {pendingSensitive.regeneratedReply}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPendingSensitive(null)}
                    className="flex-1 py-1.5 rounded-xl bg-white border border-amber-300 text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      if (pendingSensitive.sensitiveAction === 'reset_demo_data') resetDemoData();
                      setPendingSensitive(null);
                      setOpen(false);
                    }}
                    className="flex-1 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Approve
                  </button>
                </div>
              </div>
            )}

            {lastReply && !pendingSensitive && (
              <div className="p-3 rounded-2xl bg-[#EAF6EE] text-[#167A43] text-xs font-bold flex items-center gap-2">
                <Volume2 className="w-4 h-4 shrink-0" />
                <span>
                  [{lastReply.lang}] {lastReply.reply}
                </span>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#5C6B5C]">
                Quick Voice Jump Commands
              </div>
              <div className="grid grid-cols-2 gap-2">
                {QUICK_NAV_COMMANDS.map((item) => (
                  <button
                    key={item.label}
                    onClick={() => executeVoiceCommand(item.cmd)}
                    className="px-3 py-2 rounded-xl bg-[#F7F9F5] hover:bg-[#EAF6EE] border border-[#E2EBE0] text-left text-xs font-bold text-[#202820] hover:text-[#167A43] transition cursor-pointer"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
