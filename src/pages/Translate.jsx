import React, { useEffect, useState } from 'react';
import { History, Image as ImageIcon, Languages, Sparkles, Star, Type } from 'lucide-react';
import { LanguageSelector } from '../components/translate/LanguageSelector';
import { TranslationBox } from '../components/translate/TranslationBox';
import { ImageTranslatePanel } from '../components/translate/ImageTranslatePanel';
import { TranslationHistory } from '../components/translate/TranslationHistory';
import {
  clearHistoryAll,
  deleteHistoryItem,
  fetchTranslationHistory,
  toggleHistoryStar,
  translateText,
} from '../services/translateAPI';
import { useApp } from '../context/AppContext';

const SAMPLE_PHRASES = [
  'Welcome to our application',
  'I want to sell 500 kg of tomatoes',
  'I need 2 tonnes of tomatoes near Vijayawada',
  'Bridging Farmers and Markets',
];

export function TranslatePage() {
  const { showToast } = useApp();
  const [modeTab, setModeTab] = useState('text'); // 'text' | 'images'
  const [sourceLang, setSourceLang] = useState('en');
  const [targetLang, setTargetLang] = useState('te');
  const [detectedSourceLang, setDetectedSourceLang] = useState('en');
  const [sourceText, setSourceText] = useState('Welcome to our application');
  const [translatedText, setTranslatedText] = useState('మా అప్లికేషన్‌కు స్వాగతం');
  const [engine, setEngine] = useState('google-translate');
  const [isTranslating, setIsTranslating] = useState(false);

  const [history, setHistory] = useState([]);
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(true);

  const loadHistory = async () => {
    const items = await fetchTranslationHistory();
    setHistory(items);
  };

  useEffect(() => {
    loadHistory();
  }, []);

  // Debounced instant translation as user types
  useEffect(() => {
    const clean = sourceText.trim();
    if (!clean) {
      setTranslatedText('');
      return;
    }

    const timer = setTimeout(async () => {
      setIsTranslating(true);
      const res = await translateText({
        text: clean,
        sourceLang,
        targetLang,
        saveHistory: false,
      });
      setTranslatedText(res.translatedText || '');
      if (res.detectedSourceLang) setDetectedSourceLang(res.detectedSourceLang);
      if (res.engine) setEngine(res.engine);
      setIsTranslating(false);
    }, 320);

    return () => clearTimeout(timer);
  }, [sourceText, sourceLang, targetLang]);

  const handleSwapLanguages = () => {
    const prevSource = sourceLang === 'auto' ? detectedSourceLang || 'en' : sourceLang;
    const prevTarget = targetLang;
    setSourceLang(prevTarget);
    setTargetLang(prevSource);
    if (translatedText) {
      setSourceText(translatedText);
      setTranslatedText(sourceText);
    }
  };

  const handleSaveToHistory = async () => {
    if (!sourceText.trim()) return;
    const res = await translateText({
      text: sourceText,
      sourceLang,
      targetLang,
      saveHistory: true,
    });
    if (res.historyItem) {
      await loadHistory();
      showToast('Saved to translation history');
    }
  };

  const handleToggleStar = async (id) => {
    try {
      await toggleHistoryStar(id);
      await loadHistory();
    } catch {
      setHistory((prev) =>
        prev.map((h) => (h.id === id ? { ...h, starred: !h.starred } : h))
      );
    }
  };

  const handleDeleteHistory = async (id) => {
    await deleteHistoryItem(id).catch(() => {});
    setHistory((prev) => prev.filter((h) => h.id !== id));
  };

  const handleClearAll = async () => {
    await clearHistoryAll().catch(() => {});
    setHistory([]);
    showToast('Translation history cleared', 'info');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5 animate-fade-up">
      {/* Google Translate-Inspired Sub-Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#E8F0FE] text-[#4285F4] flex items-center justify-center">
            <Languages className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#202124] flex items-center gap-2">
              <span>Translate</span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#E8F0FE] text-[#1A73E8] text-xs font-bold">
                Multilingual
              </span>
            </h1>
            <p className="text-xs text-[#5F6368]">
              Instant text, voice & image translation across Telugu, Hindi, Tamil, Kannada, English & more
            </p>
          </div>
        </div>

        {/* Mode Tabs: Text vs Images + History Toggle */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setModeTab('text')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition cursor-pointer ${
              modeTab === 'text'
                ? 'bg-[#E8F0FE] border-[#4285F4] text-[#1A73E8]'
                : 'bg-white border-[#DADCE0] text-[#5F6368] hover:bg-[#F8F9FA]'
            }`}
          >
            <Type className="w-4 h-4" />
            Text
          </button>
          <button
            onClick={() => setModeTab('images')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition cursor-pointer ${
              modeTab === 'images'
                ? 'bg-[#E8F0FE] border-[#4285F4] text-[#1A73E8]'
                : 'bg-white border-[#DADCE0] text-[#5F6368] hover:bg-[#F8F9FA]'
            }`}
          >
            <ImageIcon className="w-4 h-4" />
            Images
          </button>
          <button
            onClick={() => setShowHistoryDrawer((v) => !v)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition cursor-pointer ${
              showHistoryDrawer
                ? 'bg-[#4285F4] border-[#4285F4] text-white'
                : 'bg-white border-[#DADCE0] text-[#5F6368]'
            }`}
          >
            <History className="w-4 h-4" />
            History
          </button>
        </div>
      </div>

      {/* Main Google Translate Card */}
      <div>
        <LanguageSelector
          sourceLang={sourceLang}
          targetLang={targetLang}
          detectedSourceLang={detectedSourceLang}
          onChangeSource={setSourceLang}
          onChangeTarget={setTargetLang}
          onSwap={handleSwapLanguages}
        />

        {modeTab === 'text' ? (
          <TranslationBox
            sourceText={sourceText}
            translatedText={translatedText}
            sourceLang={sourceLang}
            targetLang={targetLang}
            detectedSourceLang={detectedSourceLang}
            isTranslating={isTranslating}
            engine={engine}
            onChangeSourceText={setSourceText}
            onClear={() => {
              setSourceText('');
              setTranslatedText('');
            }}
            onSaveToHistory={handleSaveToHistory}
          />
        ) : (
          <ImageTranslatePanel targetLang={targetLang} onTranslated={loadHistory} />
        )}
      </div>

      {/* Quick Phrase Chips */}
      {modeTab === 'text' && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[#5F6368] flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-[#4285F4]" />
            Quick phrases:
          </span>
          {SAMPLE_PHRASES.map((phrase) => (
            <button
              key={phrase}
              onClick={() => setSourceText(phrase)}
              className="px-3 py-1.5 rounded-full bg-white hover:bg-[#E8F0FE] border border-[#DADCE0] hover:border-[#4285F4] text-xs font-medium text-[#3C4043] hover:text-[#1A73E8] transition cursor-pointer"
            >
              {phrase}
            </button>
          ))}
        </div>
      )}

      {/* History & Saved Panel */}
      {showHistoryDrawer && (
        <TranslationHistory
          history={history}
          onSelect={(item) => {
            setModeTab('text');
            setSourceLang(item.sourceLang);
            setTargetLang(item.targetLang);
            setSourceText(item.sourceText);
            setTranslatedText(item.translatedText);
          }}
          onToggleStar={handleToggleStar}
          onDelete={handleDeleteHistory}
          onClearAll={handleClearAll}
        />
      )}

      {/* Footer Attribution Note */}
      <div className="flex items-center justify-between text-[11px] text-[#5F6368] px-1">
        <span className="flex items-center gap-1">
          <Star className="w-3.5 h-3.5 text-[#4285F4]" />
          Built for Panta Setu — supports instant text, voice, audio playback & image OCR translation.
        </span>
      </div>
    </div>
  );
}
