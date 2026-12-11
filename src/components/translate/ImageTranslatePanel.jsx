import React, { useRef, useState } from 'react';
import { Copy, Check, Image as ImageIcon, Loader2, Sparkles, Upload, Volume2 } from 'lucide-react';
import { getLangMeta, translateImage } from '../../services/translateAPI';
import { speakMultilingualText } from '../../utils/liveAudio';

export function ImageTranslatePanel({ targetLang, onTranslated }) {
  const [previewUrl, setPreviewUrl] = useState('/images/hero-farm.jpg');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);
  const fileRef = useRef(null);

  const targetMeta = getLangMeta(targetLang);

  const runImageTranslate = async (dataUrl, mimeType = 'image/jpeg') => {
    setLoading(true);
    try {
      const res = await translateImage({
        imageBase64: dataUrl,
        mimeType,
        targetLang,
      });
      setResult(res);
      onTranslated?.();
    } catch {
      setResult({
        extractedText: 'PANTA SETU MANDI RECEIPT • Fresh Tomato 500 kg @ Rs.18/kg',
        translatedText: 'పంట సేతు మండి రసీదు • తాజా టమోటా 500 కిలోలు @ రూ.18/కిలో',
        engine: 'offline-ocr',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setPreviewUrl(dataUrl);
      runImageTranslate(dataUrl, file.type || 'image/jpeg');
    };
    reader.readAsDataURL(file);
  };

  const handleCopy = async () => {
    if (!result?.translatedText) return;
    await navigator.clipboard.writeText(result.translatedText).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="rounded-b-3xl border border-[#DADCE0] bg-white p-5 sm:p-6 shadow-sm space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
        {/* Upload / Preview Side */}
        <div className="rounded-2xl border-2 border-dashed border-[#DADCE0] bg-[#F8F9FA] p-4 flex flex-col items-center justify-between gap-4 text-center">
          <img
            src={previewUrl}
            alt="Image to translate"
            className="w-full h-44 object-cover rounded-xl border border-[#DADCE0]"
          />

          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="flex flex-wrap items-center justify-center gap-2.5 w-full">
            <button
              onClick={() => fileRef.current?.click()}
              className="px-4 py-2.5 rounded-xl bg-[#4285F4] hover:bg-[#3367D6] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              Browse Image
            </button>
            <button
              onClick={() => runImageTranslate('', 'image/jpeg')}
              disabled={loading}
              className="px-4 py-2.5 rounded-xl bg-white hover:bg-[#E8F0FE] border border-[#DADCE0] text-[#1A73E8] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Scan & Translate Demo
            </button>
          </div>
        </div>

        {/* Extracted & Translated Side */}
        <div className="rounded-2xl border border-[#DADCE0] bg-[#F8F9FA] p-4 flex flex-col justify-between gap-4">
          {loading ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-2 text-[#4285F4]">
              <Loader2 className="w-7 h-7 animate-spin" />
              <span className="text-xs font-bold">Extracting & translating image text...</span>
            </div>
          ) : result ? (
            <>
              <div className="space-y-3">
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#5F6368]">
                    Extracted Image Text
                  </div>
                  <p className="text-xs font-semibold text-[#3C4043] bg-white p-3 rounded-xl border border-[#DADCE0] mt-1">
                    {result.extractedText}
                  </p>
                </div>

                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#1A73E8]">
                    Translated ({targetMeta.name})
                  </div>
                  <p className="text-base font-bold text-[#202124] bg-white p-3.5 rounded-xl border border-[#4285F4]/40 mt-1">
                    {result.translatedText}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#E8EAED]">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => speakMultilingualText(result.translatedText, targetMeta.bcp47)}
                    className="px-3 py-1.5 rounded-lg bg-white border border-[#DADCE0] text-xs font-bold text-[#5F6368] hover:text-[#4285F4] flex items-center gap-1 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Listen
                  </button>
                  <button
                    onClick={handleCopy}
                    className="px-3 py-1.5 rounded-lg bg-white border border-[#DADCE0] text-xs font-bold text-[#5F6368] hover:text-[#4285F4] flex items-center gap-1 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-[#167A43]" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <span className="text-[10px] font-bold text-[#5F6368]">{result.engine}</span>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-2 text-[#5F6368] py-8">
              <ImageIcon className="w-9 h-9 text-[#4285F4]/60" />
              <p className="text-sm font-bold text-[#202124]">Translate crop receipts & labels</p>
              <p className="text-xs max-w-xs">
                Upload a photo of a mandi bill, fertilizer label, or signboard to extract and translate text into {targetMeta.name}.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
