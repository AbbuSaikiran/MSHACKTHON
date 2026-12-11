import React, { useState } from 'react';
import { Check, Copy, Loader2, Star, Volume2, X } from 'lucide-react';
import { VoiceInput } from './VoiceInput';
import { getLangMeta } from '../../services/translateAPI';
import { speakMultilingualText } from '../../utils/liveAudio';

const MAX_CHARS = 5000;

export function TranslationBox({
  sourceText,
  translatedText,
  sourceLang,
  targetLang,
  detectedSourceLang,
  isTranslating,
  engine,
  onChangeSourceText,
  onClear,
  onSaveToHistory,
}) {
  const [copied, setCopied] = useState(false);
  const [speakingSide, setSpeakingSide] = useState(null); // 'source' | 'target' | null
  const [isListeningVoice, setIsListeningVoice] = useState(false);

  const effectiveSourceCode =
    sourceLang === 'auto' ? detectedSourceLang || 'en' : sourceLang;
  const sourceMeta = getLangMeta(effectiveSourceCode);
  const targetMeta = getLangMeta(targetLang);

  const handleCopy = async () => {
    if (!translatedText) return;
    try {
      await navigator.clipboard.writeText(translatedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSpeak = (side) => {
    const txt = side === 'source' ? sourceText : translatedText;
    const bcp47 = side === 'source' ? sourceMeta.bcp47 : targetMeta.bcp47;
    if (!txt) return;
    speakMultilingualText(txt, bcp47, {
      onStart: () => setSpeakingSide(side),
      onEnd: () => setSpeakingSide(null),
    });
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 rounded-b-3xl border border-[#DADCE0] bg-white shadow-sm overflow-hidden">
      {/* LEFT PANEL: SOURCE INPUT */}
      <div className="p-4 sm:p-5 flex flex-col justify-between min-h-[230px] border-b md:border-b-0 md:border-r border-[#DADCE0]">
        <div className="flex items-start gap-2 flex-1">
          <textarea
            value={sourceText}
            maxLength={MAX_CHARS}
            onChange={(e) => onChangeSourceText(e.target.value)}
            placeholder={
              isListeningVoice
                ? 'Listening to your voice...'
                : 'Enter text or tap microphone to speak...'
            }
            className="w-full flex-1 min-h-[150px] resize-none bg-transparent text-lg sm:text-xl font-medium text-[#202124] placeholder:text-[#80868B] outline-none leading-relaxed"
          />
          {sourceText && (
            <button
              onClick={onClear}
              title="Clear text"
              className="w-8 h-8 rounded-full hover:bg-[#F1F3F4] flex items-center justify-center text-[#5F6368] shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="pt-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <VoiceInput
              bcp47={sourceMeta.bcp47}
              onListeningChange={setIsListeningVoice}
              onTranscript={(txt) => onChangeSourceText(txt)}
            />
            <button
              onClick={() => handleSpeak('source')}
              disabled={!sourceText}
              title="Listen to source text"
              className={`w-10 h-10 rounded-full flex items-center justify-center transition cursor-pointer disabled:opacity-35 ${
                speakingSide === 'source'
                  ? 'bg-[#E8F0FE] text-[#4285F4]'
                  : 'hover:bg-[#F1F3F4] text-[#5F6368] hover:text-[#4285F4]'
              }`}
            >
              <Volume2 className="w-5 h-5" />
            </button>
          </div>

          <span className="text-xs font-medium text-[#5F6368]">
            {sourceText.length.toLocaleString()} / {MAX_CHARS.toLocaleString()} characters
          </span>
        </div>
      </div>

      {/* RIGHT PANEL: TRANSLATION RESULT */}
      <div className="p-4 sm:p-5 flex flex-col justify-between min-h-[230px] bg-[#F8F9FA]">
        <div className="space-y-2 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#5F6368]">
              Translation Result ({targetMeta.name})
            </span>
            {isTranslating && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#4285F4]">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Translating...
              </span>
            )}
          </div>

          <div className="min-h-[130px] text-lg sm:text-xl font-medium text-[#202124] leading-relaxed whitespace-pre-wrap break-words">
            {translatedText ? (
              translatedText
            ) : (
              <span className="text-[#80868B]">Translation will appear here</span>
            )}
          </div>
        </div>

        <div className="pt-3 flex items-center justify-between gap-2 border-t border-[#E8EAED]">
          <div className="flex items-center gap-1">
            <button
              onClick={() => handleSpeak('target')}
              disabled={!translatedText}
              title={`Listen in ${targetMeta.name}`}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition cursor-pointer disabled:opacity-35 ${
                speakingSide === 'target'
                  ? 'bg-[#E8F0FE] text-[#4285F4]'
                  : 'hover:bg-white text-[#5F6368] hover:text-[#4285F4]'
              }`}
            >
              <Volume2 className="w-5 h-5" />
            </button>

            <button
              onClick={handleCopy}
              disabled={!translatedText}
              title="Copy translation"
              className="px-3 py-2 rounded-xl hover:bg-white text-xs font-semibold text-[#5F6368] hover:text-[#4285F4] flex items-center gap-1.5 transition cursor-pointer disabled:opacity-35"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-[#167A43]" />
                  <span className="text-[#167A43]">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy</span>
                </>
              )}
            </button>

            <button
              onClick={onSaveToHistory}
              disabled={!translatedText}
              title="Save translation to history"
              className="w-10 h-10 rounded-full hover:bg-white text-[#5F6368] hover:text-[#F4B942] flex items-center justify-center transition cursor-pointer disabled:opacity-35"
            >
              <Star className="w-4 h-4" />
            </button>
          </div>

          <span className="text-[11px] font-semibold text-[#5F6368]">
            {targetMeta.native} • {engine || 'Live'}
          </span>
        </div>
      </div>
    </div>
  );
}
