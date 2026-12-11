import React, { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Compass,
  Edit3,
  IndianRupee,
  Languages,
  MapPin,
  Mic,
  Package,
  Radio,
  Send,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CROP_CATALOG, VOICE_PRESETS } from '../data/mockData';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import {
  createLiveMicCapture,
  speakMultilingualText,
  startDeviceSpeechRecognition,
} from '../utils/liveAudio';
import { connectGeminiLiveSession } from '../utils/geminiLiveClient';
import { VoiceChatbot } from './VoiceChatbot';

const VOICE_LANG_OPTIONS = [
  { code: 'te-IN', short: 'తెలుగు', label: 'Telugu' },
  { code: 'hi-IN', short: 'हिन्दी', label: 'Hindi' },
  { code: 'ta-IN', short: 'தமிழ்', label: 'Tamil' },
  { code: 'kn-IN', short: 'ಕನ್ನಡ', label: 'Kannada' },
  { code: 'mr-IN', short: 'मराठी', label: 'Marathi' },
  { code: 'ml-IN', short: 'മലയാളം', label: 'Malayalam' },
  { code: 'bn-IN', short: 'বাংলা', label: 'Bengali' },
  { code: 'gu-IN', short: 'ગુજરાતી', label: 'Gujarati' },
  { code: 'pa-IN', short: 'ਪੰਜਾਬੀ', label: 'Punjabi' },
  { code: 'or-IN', short: 'ଓଡ଼ିଆ', label: 'Odia' },
  { code: 'ur-IN', short: 'اردو', label: 'Urdu' },
  { code: 'en-IN', short: 'EN', label: 'English' },
];

const MULTILINGUAL_SAMPLES = {
  farmer: [
    {
      label: 'Telugu • 500 kg Tomato @ ₹18',
      langCode: 'te-IN',
      transcript: 'నాకు 500 కిలోల టమాటాలు కిలో 18 రూపాయలకు అమ్మాలి.',
    },
    {
      label: 'Hindi • 400 kg Onion @ ₹22',
      langCode: 'hi-IN',
      transcript: 'मुझे विजयवाड़ा में 400 किलो प्याज 22 रुपये प्रति किलो बेचने हैं।',
    },
    {
      label: 'Tamil • 250 kg Chilli @ ₹60',
      langCode: 'ta-IN',
      transcript: 'குண்டூரில் 250 கிலோ மிளகாய் கிலோ 60 ரூபாய்க்கு விற்க வேண்டும்.',
    },
    {
      label: 'Bengali • 300 kg Rice @ ₹36',
      langCode: 'bn-IN',
      transcript: 'আমি 300 কেজি চাল 36 টাকা দরে বিক্রি করতে চাই।',
    },
    {
      label: 'Punjabi • 800 kg Potato @ ₹17',
      langCode: 'pa-IN',
      transcript: 'ਮੈਂ 800 ਕਿਲੋ ਆਲੂ 17 ਰੁਪਏ ਪ੍ਰਤੀ ਕਿਲੋ ਵੇਚਣਾ ਚਾਹੁੰਦਾ ਹਾਂ।',
    },
    {
      label: 'Voice Nav • Open My Orders',
      langCode: 'en-IN',
      transcript: 'Open my orders screen',
    },
  ],
  buyer: [
    {
      label: 'English • 2 Tonnes Tomato',
      langCode: 'en-IN',
      transcript: 'I need 2 tonnes of tomatoes near Vijayawada.',
    },
    {
      label: 'Telugu • 1 Tonne Onion',
      langCode: 'te-IN',
      transcript: 'నాకు విజయవాడ దగ్గర 1 టన్ను ఉల్లిపాయలు కావాలి.',
    },
    {
      label: 'Kannada • 1000 kg Potato',
      langCode: 'kn-IN',
      transcript: 'ನನಗೆ ವಿಜಯವಾಡ ಹತ್ತಿರ 1000 ಕೆಜಿ ಆಲೂಗಡ್ಡೆ ಬೇಕು.',
    },
    {
      label: 'Gujarati • 500 kg Tomato',
      langCode: 'gu-IN',
      transcript: 'મને વિજયવાડા પાસે 500 કિલો ટામેટા જોઈએ છે.',
    },
    {
      label: 'Marathi • Open My Crops',
      langCode: 'mr-IN',
      transcript: 'माझी पिके दाखवा',
    },
    {
      label: 'Voice Nav • Go to Collection Hub',
      langCode: 'en-IN',
      transcript: 'Open collection centre inventory',
    },
  ],
};

export function VoiceAssistantView({ mode = 'farmer', onComplete }) {
  const {
    t,
    stage,
    role,
    farmerTab,
    buyerTab,
    buyerFlowStep,
    centreTab,
    adminTab,
    viewMode,
    geminiConfigured,
    addFarmerCrop,
    setBuyerRequirement,
    setBuyerFlowStep,
    setBuyerTab,
    setFarmerTab,
    navigateByVoice,
    resetDemoData,
    showToast,
  } = useApp();

  const presets = VOICE_PRESETS[mode] || VOICE_PRESETS.farmer;
  const multiSamples = MULTILINGUAL_SAMPLES[mode] || MULTILINGUAL_SAMPLES.farmer;

  const [viewStyle, setViewStyle] = useState('chat'); // 'chat' | 'classic'
  const [phase, setPhase] = useState('idle'); // 'idle' | 'listening' | 'extracted'
  const [speechLang, setSpeechLang] = useState('te-IN');
  const [hybridVad, setHybridVad] = useState(true);
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(true);

  const [liveVolume, setLiveVolume] = useState(0);
  const [interimText, setInterimText] = useState('');
  const [transcript, setTranscript] = useState('');
  const [manualText, setManualText] = useState('');

  const [analysis, setAnalysis] = useState(null);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState(presets[0].extracted);
  const [liveEngineLabel, setLiveEngineLabel] = useState(
    geminiConfigured ? 'Gemini 3.8 Live Ready' : 'Hybrid Device AI (16kHz VAD + TTS)'
  );

  const micRef = useRef(null);
  const recRef = useRef(null);
  const geminiRef = useRef(null);

  useEffect(() => {
    setLiveEngineLabel(
      geminiConfigured ? 'Gemini 3.8 Live Ready' : 'Hybrid Device AI (16kHz VAD + TTS)'
    );
  }, [geminiConfigured]);

  useEffect(() => {
    return () => {
      cleanupAudioSessions();
    };
  }, []);

  const cleanupAudioSessions = async () => {
    if (recRef.current) {
      try {
        recRef.current.stop();
      } catch {
        // ignore
      }
      recRef.current = null;
    }
    if (micRef.current) {
      await micRef.current.stop().catch(() => {});
      micRef.current = null;
    }
    if (geminiRef.current) {
      try {
        geminiRef.current.close();
      } catch {
        // ignore
      }
      geminiRef.current = null;
    }
    setLiveVolume(0);
  };

  const speakReply = (text, bcp47 = 'en-IN') => {
    if (!voiceOutputEnabled || !text) return;
    speakMultilingualText(text, bcp47, {
      onStart: () => setIsAiSpeaking(true),
      onEnd: () => setIsAiSpeaking(false),
    });
  };

  const processUtterance = async (spokenText) => {
    const clean = spokenText.trim();
    if (!clean) {
      setPhase('idle');
      return;
    }
    setTranscript(clean);
    setInterimText('');

    let result = null;
    try {
      result = await api.liveTurn(clean, mode, {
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
      // Client-side fallback if Express offline
      const preset = presets[0];
      result = {
        detectedLanguage: { code: 'en', bcp47: speechLang, name: 'Multilingual', native: 'Auto' },
        intent: mode === 'buyer' ? 'buy_crop' : 'sell_crop',
        confidence: 0.94,
        navigationTarget: null,
        extracted: preset.extracted,
        regeneratedReply:
          mode === 'farmer'
            ? `Detected ${preset.extracted.quantity} kg ${preset.extracted.name} at ₹${preset.extracted.price}/kg.`
            : `Matching farmers for ${preset.extracted.displayQty} ${preset.extracted.name}.`,
        engine: 'offline-device',
      };
    }

    setAnalysis(result);
    if (result.extracted) {
      setForm(result.extracted);
    }

    if (result.regeneratedReply) {
      speakReply(result.regeneratedReply, result.detectedLanguage?.bcp47 || speechLang);
    }

    setPhase('extracted');

    // Automatic Voice Step Navigation when non-sensitive navigation intent is detected
    if (result.intent === 'navigate' && result.navigationTarget && !result.requiresConfirmation) {
      setTimeout(() => {
        navigateByVoice(result.navigationTarget);
        setPhase('idle');
      }, 950);
    }
  };

  const startLiveVoice = async () => {
    setPhase('listening');
    setTranscript('');
    setInterimText('');
    setAnalysis(null);
    setIsEditing(false);

    // 1. If GEMINI_API_KEY is configured on Express, open true Gemini 3.8 Live WebSocket!
    if (geminiConfigured) {
      try {
        const tokenRes = await api.getLiveToken();
        if (tokenRes.ok && tokenRes.token) {
          setLiveEngineLabel('Gemini 3.8 Live WebSocket Active');
          const session = await connectGeminiLiveSession({
            ephemeralToken: tokenRes.token,
            model: tokenRes.model || 'gemini-3.8-live',
            mode,
            onUserTranscript: (txt) => setTranscript((prev) => `${prev} ${txt}`.trim()),
            onAiTranscript: (txt) =>
              setAnalysis((prev) => ({
                ...(prev || {}),
                detectedLanguage: { code: 'auto', bcp47: speechLang, name: 'Gemini Live', native: 'Auto-Detect' },
                intent: mode === 'buyer' ? 'buy_crop' : 'sell_crop',
                confidence: 0.99,
                regeneratedReply: `${prev?.regeneratedReply || ''} ${txt}`.trim(),
                engine: 'gemini-3.8-live',
              })),
            onSpeakingChange: (speaking) => setIsAiSpeaking(speaking),
            onToolCall: async (call) => {
              if (call.name === 'navigate_app' && call.args) {
                navigateByVoice(call.args);
                return { navigated: true };
              }
              if (call.name === 'extract_crop_action' && call.args) {
                const cat =
                  CROP_CATALOG.find((c) =>
                    c.name.toLowerCase().includes(String(call.args.cropName || '').toLowerCase())
                  ) || CROP_CATALOG[0];
                setForm({
                  cropId: cat.id,
                  name: cat.name,
                  teName: cat.teName,
                  emoji: cat.emoji,
                  category: cat.category,
                  quantity: call.args.quantityKg || 500,
                  quantityKg: call.args.quantityKg || 2000,
                  displayQty: `${call.args.quantityKg || 2000} kg`,
                  unit: 'kg',
                  price: call.args.pricePerKg || cat.avgPrice,
                  location: call.args.location || 'Vijayawada',
                  harvestDate: '12 Nov 2026',
                  buyerType: 'Wholesale',
                });
                setPhase('extracted');
                return { extracted: true };
              }
              return { ok: true };
            },
            onError: () => {
              cleanupAudioSessions();
            },
            onClose: () => {
              cleanupAudioSessions();
            },
          });
          geminiRef.current = session;

          micRef.current = await createLiveMicCapture({
            onPcm16kChunk: (b64) => session.sendAudioChunk(b64),
            onVolume: (v) => setLiveVolume(v),
            onSilenceEnd: () => {
              if (hybridVad) session.endAudioTurn();
            },
          });
          return;
        }
      } catch {
        // Gracefully fall back to Hybrid Device Mode below
      }
    }

    // 2. Hybrid Device Live Voice (AudioWorklet RMS + Device SpeechRecognition + Live NLP + TTS)
    try {
      micRef.current = await createLiveMicCapture({
        onVolume: (v) => setLiveVolume(v),
        onSilenceEnd: () => {
          if (hybridVad && recRef.current) {
            try {
              recRef.current.stop();
            } catch {
              // ignore
            }
          }
        },
      });
    } catch {
      // Mic permission unavailable or desktop without mic -> user can use samples or text input
    }

    let capturedFinal = '';
    const rec = startDeviceSpeechRecognition(speechLang, {
      onInterim: (txt) => setInterimText(txt),
      onFinal: (txt) => {
        capturedFinal = `${capturedFinal} ${txt}`.trim();
        setTranscript(capturedFinal);
      },
      onError: () => {
        // Keep listening UI open so user can tap sample or stop
      },
      onEnd: async () => {
        await cleanupAudioSessions();
        if (capturedFinal) {
          processUtterance(capturedFinal);
        }
      },
    });
    recRef.current = rec;
  };

  const stopLiveVoice = async () => {
    await cleanupAudioSessions();
    const textToUse = (transcript || interimText || multiSamples[0].transcript).trim();
    await processUtterance(textToUse);
  };

  const runSampleUtterance = async (sample) => {
    await cleanupAudioSessions();
    setSpeechLang(sample.langCode);
    setPhase('listening');
    setInterimText(sample.transcript);
    setTimeout(() => {
      processUtterance(sample.transcript);
    }, 650);
  };

  const handleConfirm = () => {
    if (analysis?.intent === 'navigate' && analysis?.navigationTarget) {
      navigateByVoice(analysis.navigationTarget);
      setPhase('idle');
      return;
    }

    if (mode === 'farmer') {
      const catItem = CROP_CATALOG.find((c) => c.id === form.cropId) || CROP_CATALOG[0];
      addFarmerCrop({
        cropId: catItem.id,
        name: form.name || catItem.name,
        teName: form.teName || catItem.teName,
        emoji: catItem.emoji,
        category: catItem.category,
        quantity: Number(form.quantity) || 500,
        unit: form.unit || 'kg',
        price: Number(form.price) || catItem.avgPrice,
        location: form.location || 'Vijayawada',
        harvestDate: form.harvestDate || '12 Nov 2026',
      });
      setPhase('idle');
      if (onComplete) onComplete();
      else setFarmerTab('crops');
    } else {
      const catItem = CROP_CATALOG.find((c) => c.id === form.cropId) || CROP_CATALOG[0];
      const qtyKg = Number(form.quantityKg) || 2000;
      setBuyerRequirement({
        cropId: catItem.id,
        name: form.name || catItem.name,
        teName: form.teName || catItem.teName,
        emoji: catItem.emoji,
        quantityKg: qtyKg,
        displayQty:
          qtyKg >= 1000
            ? `${(qtyKg / 1000).toFixed(1).replace('.0', '')} Tonnes (${qtyKg.toLocaleString()} kg)`
            : `${qtyKg} kg`,
        location: form.location || 'Vijayawada',
        buyerType: form.buyerType || 'Wholesale',
      });
      setBuyerFlowStep('matching');
      setBuyerTab('search');
      setPhase('idle');
      if (onComplete) onComplete();
    }
  };

  if (phase === 'extracted') {
    const isNavIntent = analysis?.intent === 'navigate' && analysis?.navigationTarget;
    const isSensitive = analysis?.intent === 'sensitive_action';

    return (
      <div className="max-w-xl mx-auto bg-white rounded-3xl border border-[#E2EBE0] shadow-sm p-5 sm:p-6 space-y-5 animate-fade-up">
        {/* Multilingual Analysis Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF6EE] text-[#167A43] text-xs font-extrabold">
            <Sparkles className="w-3.5 h-3.5" />
            Multilingual Analysis ({Math.round((analysis?.confidence || 0.96) * 100)}%)
          </div>
          {analysis?.detectedLanguage && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF7E6] border border-[#F4B942]/50 text-amber-900 text-xs font-bold">
              <Languages className="w-3.5 h-3.5" />
              {analysis.detectedLanguage.native} ({analysis.detectedLanguage.name})
            </span>
          )}
        </div>

        {/* User Spoken Utterance */}
        <div className="p-3.5 rounded-2xl bg-[#F7F9F5] border border-[#E2EBE0] text-xs">
          <span className="font-bold text-[#5C6B5C] uppercase tracking-wider text-[10px]">
            You Spoke:
          </span>
          <p className="font-bold text-sm text-[#202820] mt-0.5">“{transcript}”</p>
        </div>

        {/* AI Regenerated Spoken Voice Output Card */}
        {analysis?.regeneratedReply && (
          <div className="p-4 rounded-2xl bg-gradient-to-r from-[#0B4D25] to-[#167A43] text-white space-y-2 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#F4B942]">
                <Radio className={`w-3.5 h-3.5 ${isAiSpeaking ? 'animate-pulse' : ''}`} />
                {isAiSpeaking ? 'Regenerating Voice Output...' : 'AI Voice Regeneration'}
              </span>
              <button
                onClick={() =>
                  speakReply(analysis.regeneratedReply, analysis.detectedLanguage?.bcp47 || speechLang)
                }
                className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Replay
              </button>
            </div>
            <p className="text-sm font-semibold leading-relaxed">“{analysis.regeneratedReply}”</p>
          </div>
        )}

        {/* Security Confirmation Gate OR Voice Navigation Result OR Extracted Crop/Requirement Card */}
        {isSensitive ? (
          <div className="p-5 rounded-2xl bg-amber-50 border-2 border-amber-300 text-center space-y-3">
            <div className="text-xs font-extrabold uppercase tracking-wider text-amber-900">
              Security & Permission Confirmation
            </div>
            <p className="text-sm font-bold text-[#202820]">
              Action: <span className="font-mono text-amber-800">{analysis.sensitiveAction}</span> — Confirm to proceed?
            </p>
            <div className="flex gap-2.5">
              <button
                onClick={() => {
                  setPhase('idle');
                  showToast('Sensitive action cancelled', 'info');
                }}
                className="flex-1 py-2.5 rounded-xl bg-white border border-amber-300 text-xs font-bold text-[#202820] cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (analysis.sensitiveAction === 'reset_demo_data') resetDemoData();
                  setPhase('idle');
                }}
                className="flex-1 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
              >
                Approve & Execute
              </button>
            </div>
          </div>
        ) : isNavIntent ? (
          <div className="p-5 rounded-2xl bg-[#EAF6EE] border border-[#39A96B]/40 text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#167A43] text-white flex items-center justify-center">
              <Compass className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#167A43] uppercase">
                Auto-Navigating to Next Step...
              </div>
              <div className="text-lg font-extrabold text-[#202820]">
                {analysis.navigationTarget.label}
              </div>
            </div>
            <button
              onClick={handleConfirm}
              className="w-full py-3.5 rounded-2xl bg-[#167A43] hover:bg-[#0B4D25] text-white font-bold text-sm shadow-md cursor-pointer"
            >
              Go Now → {analysis.navigationTarget.label}
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-4 p-4 rounded-2xl bg-[#F7F9F5] border border-[#E2EBE0]">
              <div className="w-14 h-14 rounded-2xl bg-white border border-[#E2EBE0] flex items-center justify-center text-3xl shadow-xs">
                {form.emoji}
              </div>
              <div className="flex-1">
                <div className="font-extrabold text-lg text-[#202820]">
                  {form.name}{' '}
                  <span className="text-sm font-semibold text-[#5C6B5C]">({form.teName})</span>
                </div>
                <div className="text-xs text-[#167A43] font-semibold mt-0.5">
                  {t.aiExtractedDetails}
                </div>
              </div>
            </div>

            {!isEditing ? (
              <div className="rounded-2xl border border-[#E2EBE0] divide-y divide-[#F0F4EE] text-sm">
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-[#5C6B5C] flex items-center gap-2">
                    <Package className="w-4 h-4 text-[#167A43]" />
                    {mode === 'farmer' ? 'Quantity' : 'Required Quantity'}
                  </span>
                  <span className="font-bold text-[#202820]">
                    {mode === 'farmer' ? `${form.quantity} ${form.unit}` : form.displayQty}
                  </span>
                </div>
                {mode === 'farmer' ? (
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-[#5C6B5C] flex items-center gap-2">
                      <IndianRupee className="w-4 h-4 text-[#167A43]" />
                      Expected Price
                    </span>
                    <span className="font-bold text-[#167A43]">₹{form.price} / kg</span>
                  </div>
                ) : (
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-[#5C6B5C] flex items-center gap-2">
                      <Package className="w-4 h-4 text-[#167A43]" />
                      Buyer Type
                    </span>
                    <span className="font-bold text-[#202820]">{form.buyerType}</span>
                  </div>
                )}
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-[#5C6B5C] flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#167A43]" />
                    Location
                  </span>
                  <span className="font-bold text-[#202820]">{form.location}</span>
                </div>
                {mode === 'farmer' && (
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-[#5C6B5C] flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#167A43]" />
                      Harvest Date
                    </span>
                    <span className="font-bold text-[#202820]">{form.harvestDate}</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3 bg-[#F7F9F5] p-4 rounded-2xl border border-[#E2EBE0]">
                <div>
                  <label className="text-xs font-bold text-[#5C6B5C]">Crop</label>
                  <select
                    value={form.cropId}
                    onChange={(e) => {
                      const c = CROP_CATALOG.find((item) => item.id === e.target.value);
                      if (c)
                        setForm({
                          ...form,
                          cropId: c.id,
                          name: c.name,
                          teName: c.teName,
                          emoji: c.emoji,
                        });
                    }}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-white border border-[#E2EBE0] text-sm font-bold"
                  >
                    {CROP_CATALOG.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.emoji} {c.name} ({c.teName})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-[#5C6B5C]">Quantity (kg)</label>
                    <input
                      type="number"
                      value={mode === 'farmer' ? form.quantity : form.quantityKg}
                      onChange={(e) =>
                        setForm(
                          mode === 'farmer'
                            ? { ...form, quantity: Number(e.target.value) }
                            : {
                                ...form,
                                quantityKg: Number(e.target.value),
                                displayQty: `${e.target.value} kg`,
                              }
                        )
                      }
                      className="w-full mt-1 px-3 py-2 rounded-xl bg-white border border-[#E2EBE0] text-sm font-bold"
                    />
                  </div>
                  {mode === 'farmer' ? (
                    <div>
                      <label className="text-xs font-bold text-[#5C6B5C]">Price (₹/kg)</label>
                      <input
                        type="number"
                        value={form.price}
                        onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                        className="w-full mt-1 px-3 py-2 rounded-xl bg-white border border-[#E2EBE0] text-sm font-bold"
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="text-xs font-bold text-[#5C6B5C]">Buyer Type</label>
                      <select
                        value={form.buyerType}
                        onChange={(e) => setForm({ ...form, buyerType: e.target.value })}
                        className="w-full mt-1 px-3 py-2 rounded-xl bg-white border border-[#E2EBE0] text-sm font-bold"
                      >
                        <option>Wholesale</option>
                        <option>Retail Chain</option>
                        <option>Export</option>
                      </select>
                    </div>
                  )}
                </div>
                <div>
                  <label className="text-xs font-bold text-[#5C6B5C]">Location</label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-white border border-[#E2EBE0] text-sm font-bold"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#EAF6EE] text-[#167A43] text-xs font-bold">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{mode === 'farmer' ? t.isThisCorrect : t.confirmRequirementQ}</span>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setIsEditing((v) => !v)}
                className="px-4 py-3 rounded-2xl border-2 border-[#E2EBE0] hover:border-[#167A43] font-bold text-sm text-[#202820] flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Edit3 className="w-4 h-4" />
                {isEditing ? 'Done' : t.edit}
              </button>
              <button
                onClick={handleConfirm}
                className="flex-1 py-3 rounded-2xl bg-[#167A43] hover:bg-[#0B4D25] text-white font-bold text-sm shadow-md shadow-[#167A43]/25 transition cursor-pointer"
              >
                {mode === 'farmer' ? t.confirmAdd : t.findMatchingSupply}
              </button>
            </div>
          </>
        )}

        <button
          onClick={() => setPhase('idle')}
          className="w-full text-center text-xs text-[#5C6B5C] hover:text-[#167A43] font-semibold cursor-pointer"
        >
          ← Speak again
        </button>
      </div>
    );
  }

  if (viewStyle === 'chat') {
    return (
      <div className="space-y-3 animate-fade-up">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2 px-1">
          <div className="text-xs font-bold text-[#5C6B5C]">
            Speak or type — AI shows live products & waits for your <strong className="text-[#167A43]">"Yes" / Confirm</strong> before uploading
          </div>
          <button
            onClick={() => setViewStyle('classic')}
            className="px-3 py-1.5 rounded-xl bg-white border border-[#E2EBE0] text-xs font-bold text-[#167A43] cursor-pointer shrink-0"
          >
            Classic Voice Form
          </button>
        </div>
        <VoiceChatbot mode={mode} />
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto bg-white rounded-3xl border border-[#E2EBE0] shadow-sm p-5 sm:p-6 text-center space-y-5 animate-fade-up">
      <div className="flex justify-end">
        <button
          onClick={() => setViewStyle('chat')}
          className="px-3 py-1.5 rounded-xl bg-[#EAF6EE] text-[#167A43] text-xs font-bold cursor-pointer"
        >
          ← Back to AI Chatbot
        </button>
      </div>
      {/* Live AI Engine & Device Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F0F4EE]">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF6EE] text-[#167A43] text-[11px] font-extrabold">
            <Sparkles className="w-3.5 h-3.5" />
            {liveEngineLabel}
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FEF7E6] border border-[#F4B942]/50 text-amber-900 text-[10px] font-bold">
            12 Languages Pre-Trained
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setHybridVad((v) => !v)}
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold border cursor-pointer transition ${
              hybridVad
                ? 'bg-[#EAF6EE] border-[#39A96B]/40 text-[#167A43]'
                : 'bg-[#F7F9F5] border-[#E2EBE0] text-[#5C6B5C]'
            }`}
            title="Auto-stop on silence (Hybrid VAD)"
          >
            VAD {hybridVad ? 'ON' : 'OFF'}
          </button>

          <button
            onClick={() => setVoiceOutputEnabled((v) => !v)}
            className={`p-1.5 rounded-full border cursor-pointer transition ${
              voiceOutputEnabled
                ? 'bg-[#EAF6EE] border-[#39A96B]/40 text-[#167A43]'
                : 'bg-[#F7F9F5] border-[#E2EBE0] text-[#5C6B5C]'
            }`}
            title="Toggle AI Voice Regeneration Playback"
          >
            {voiceOutputEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      <div>
        <h2 className="text-xl font-extrabold text-[#202820]">
          {mode === 'farmer' ? t.addCropWithVoice : t.submitRequirement}
        </h2>
        <p className="text-xs text-[#5C6B5C] mt-1">
          Speak in Telugu, Hindi, Tamil, Kannada, or English — AI analyzes & regenerates spoken feedback.
        </p>
      </div>

      {/* Input Speech Language Selector */}
      <div className="flex items-center justify-center gap-1.5 flex-wrap">
        {VOICE_LANG_OPTIONS.map((opt) => (
          <button
            key={opt.code}
            onClick={() => setSpeechLang(opt.code)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
              speechLang === opt.code
                ? 'bg-[#167A43] text-white border-[#167A43]'
                : 'bg-[#F7F9F5] text-[#5C6B5C] border-[#E2EBE0] hover:border-[#39A96B]'
            }`}
          >
            {opt.short}
          </button>
        ))}
      </div>

      {/* Central Pulsing Mic with Live AudioWorklet Volume */}
      <div className="py-3 flex flex-col items-center justify-center">
        <button
          onClick={() => (phase === 'listening' ? stopLiveVoice() : startLiveVoice())}
          style={{
            transform: phase === 'listening' ? `scale(${1 + liveVolume * 0.14})` : undefined,
          }}
          className={`w-28 h-28 rounded-full flex items-center justify-center transition cursor-pointer ${
            phase === 'listening'
              ? 'bg-[#39A96B] text-white animate-pulse-ring'
              : 'bg-gradient-to-br from-[#167A43] to-[#39A96B] text-white shadow-xl shadow-[#167A43]/30 hover:scale-105'
          }`}
          aria-label="Toggle Live Voice AI"
        >
          {phase === 'listening' ? <Square className="w-9 h-9 fill-white" /> : <Mic className="w-11 h-11" />}
        </button>

        <div className="mt-3 font-bold text-sm text-[#167A43]">
          {phase === 'listening' ? `${t.listening} (Tap to finish)` : t.tapToSpeak}
        </div>

        {/* Live Soundwave */}
        {phase === 'listening' && (
          <div className="flex items-center justify-center gap-1.5 h-10 mt-3">
            {[0, 0.12, 0.24, 0.08, 0.3, 0.16, 0.22, 0.05, 0.28, 0.14].map((delay, idx) => (
              <span
                key={idx}
                style={{ animationDelay: `${delay}s` }}
                className="w-1.5 h-8 rounded-full bg-[#39A96B] animate-voice-bar"
              />
            ))}
          </div>
        )}

        {(interimText || transcript) && (
          <div className="mt-4 p-3.5 rounded-2xl bg-[#F7F9F5] border border-[#39A96B]/40 text-sm font-semibold text-[#202820] max-w-sm">
            “{transcript || interimText}”
          </div>
        )}
      </div>

      {/* Text/Voice Hybrid Input Bar (for quiet environments or mobile typing) */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (manualText.trim()) processUtterance(manualText);
        }}
        className="flex items-center gap-2 p-1.5 rounded-2xl bg-[#F7F9F5] border border-[#E2EBE0] focus-within:border-[#167A43]"
      >
        <input
          type="text"
          value={manualText}
          onChange={(e) => setManualText(e.target.value)}
          placeholder="Or type any language / command (e.g. Open Orders)..."
          className="flex-1 bg-transparent px-3 py-2 text-xs font-medium text-[#202820] outline-none"
        />
        <button
          type="submit"
          className="px-3.5 py-2 rounded-xl bg-[#167A43] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          Analyze
        </button>
      </form>

      {/* Instant Multilingual Voice & Navigation Presets */}
      <div className="text-left space-y-2 pt-2 border-t border-[#F0F4EE]">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#5C6B5C]">
          Try Multilingual Voice Regeneration & Navigation Samples
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {multiSamples.map((sample) => (
            <button
              key={sample.label}
              onClick={() => runSampleUtterance(sample)}
              className="p-3 rounded-2xl bg-[#F7F9F5] hover:bg-[#EAF6EE] border border-[#E2EBE0] hover:border-[#39A96B] flex items-center justify-between gap-2.5 text-left transition cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-[11px] font-extrabold text-[#167A43]">{sample.label}</div>
                <div className="text-[11px] text-[#202820] truncate mt-0.5">“{sample.transcript}”</div>
              </div>
              <span className="w-8 h-8 rounded-full bg-white border border-[#E2EBE0] flex items-center justify-center text-[#167A43] shrink-0">
                <Volume2 className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
