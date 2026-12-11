import React, { useState } from 'react';
import { ArrowLeftRight, ChevronDown, Sparkles } from 'lucide-react';
import { getLangMeta, TRANSLATE_LANGUAGES } from '../../services/translateAPI';

const QUICK_SOURCE = ['auto', 'en', 'te', 'hi'];
const QUICK_TARGET = ['te', 'hi', 'ta', 'en'];

export function LanguageSelector({
  sourceLang,
  targetLang,
  detectedSourceLang,
  onChangeSource,
  onChangeTarget,
  onSwap,
}) {
  const [swapping, setSwapping] = useState(false);

  const handleSwap = () => {
    setSwapping(true);
    onSwap();
    setTimeout(() => setSwapping(false), 260);
  };

  const detectedMeta = detectedSourceLang ? getLangMeta(detectedSourceLang) : null;

  return (
    <div className="bg-white rounded-t-3xl border border-[#DADCE0] border-b-0 px-3 sm:px-5 py-2.5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2">
      {/* SOURCE LANGUAGES */}
      <div className="flex-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {QUICK_SOURCE.map((code) => {
          const meta = getLangMeta(code);
          const active = sourceLang === code;
          const label =
            code === 'auto' && active && detectedMeta && detectedMeta.code !== 'auto'
              ? `${detectedMeta.name} — Detected`
              : meta.name;
          return (
            <button
              key={code}
              onClick={() => onChangeSource(code)}
              className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition cursor-pointer flex items-center gap-1 ${
                active
                  ? 'text-[#1A73E8] bg-[#E8F0FE] border-b-2 border-[#4285F4]'
                  : 'text-[#5F6368] hover:bg-[#F1F3F4]'
              }`}
            >
              {code === 'auto' && <Sparkles className="w-3.5 h-3.5" />}
              {label}
            </button>
          );
        })}

        <div className="relative shrink-0">
          <select
            value={sourceLang}
            onChange={(e) => onChangeSource(e.target.value)}
            aria-label="More source languages"
            className="appearance-none pl-2.5 pr-7 py-2 rounded-xl bg-[#F8F9FA] hover:bg-[#F1F3F4] border border-[#DADCE0] text-xs font-semibold text-[#3C4043] outline-none cursor-pointer"
          >
            <option value="auto">Detect language</option>
            {TRANSLATE_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.name} ({l.native})
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-[#5F6368] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      {/* SWAP BUTTON */}
      <div className="flex items-center justify-center shrink-0">
        <button
          onClick={handleSwap}
          disabled={sourceLang === 'auto' && !detectedSourceLang}
          title="Swap languages"
          className={`w-10 h-10 rounded-full hover:bg-[#F1F3F4] active:bg-[#E8F0FE] flex items-center justify-center text-[#5F6368] hover:text-[#4285F4] transition-transform duration-300 cursor-pointer disabled:opacity-40 ${
            swapping ? 'rotate-180' : ''
          }`}
        >
          <ArrowLeftRight className="w-4 h-4" />
        </button>
      </div>

      {/* TARGET LANGUAGES */}
      <div className="flex-1 flex items-center md:justify-end gap-1.5 overflow-x-auto no-scrollbar">
        {QUICK_TARGET.map((code) => {
          const meta = getLangMeta(code);
          const active = targetLang === code;
          return (
            <button
              key={code}
              onClick={() => onChangeTarget(code)}
              className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition cursor-pointer ${
                active
                  ? 'text-[#1A73E8] bg-[#E8F0FE] border-b-2 border-[#4285F4]'
                  : 'text-[#5F6368] hover:bg-[#F1F3F4]'
              }`}
            >
              {meta.name}
            </button>
          );
        })}

        <div className="relative shrink-0">
          <select
            value={targetLang}
            onChange={(e) => onChangeTarget(e.target.value)}
            aria-label="More target languages"
            className="appearance-none pl-2.5 pr-7 py-2 rounded-xl bg-[#F8F9FA] hover:bg-[#F1F3F4] border border-[#DADCE0] text-xs font-semibold text-[#3C4043] outline-none cursor-pointer"
          >
            {TRANSLATE_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.name} ({l.native})
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-[#5F6368] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>
    </div>
  );
}
