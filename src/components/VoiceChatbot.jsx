import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Check,
  Compass,
  Edit3,
  ExternalLink,
  FileText,
  Mic,
  Radio,
  Share2,
  Sparkles,
  Square,
  Trash2,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useLiveVoice } from '../context/LiveVoiceProvider';
import { CROP_CATALOG } from '../data/mockData';
import { CropImage } from './CropImage';
import { PromptComposer } from './PromptComposer';

const LANG_CHIPS = [
  { code: 'en-IN', label: 'EN' },
  { code: 'te-IN', label: 'తెలుగు' },
  { code: 'hi-IN', label: 'हिन्दी' },
  { code: 'ta-IN', label: 'தமிழ்' },
  { code: 'kn-IN', label: 'ಕನ್ನಡ' },
  { code: 'mr-IN', label: 'मराठी' },
  { code: 'bn-IN', label: 'বাংলা' },
];

export function VoiceChatbot({ mode = 'farmer', compact = false, onClose }) {
  const {
    geminiConfigured,
    farmerCrops,
    orders,
    allMarketplaceSupply,
    navigateByVoice,
  } = useApp();

  const {
    messages,
    speechLang,
    changeSpeechLang,
    voiceOutput,
    setVoiceOutput,
    liveSessionActive,
    liveSessionListening,
    liveSessionInterim,
    liveVolume,
    toggleLiveSession,
    sendPrompt,
    finalizePendingAction,
    updatePendingField,
    clearChatHistory,
  } = useLiveVoice();

  const [inputText, setInputText] = useState('');
  const [attachedFiles, setAttachedFiles] = useState([]);
  const [editingMsgId, setEditingMsgId] = useState(null);

  const threadEndRef = useRef(null);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, liveSessionInterim, liveSessionActive]);

  const handleSubmit = (rawText, filesSnapshot) => {
    sendPrompt(rawText, filesSnapshot);
    setInputText('');
    setAttachedFiles([]);
  };

  return (
    <div
      className={`bg-white rounded-3xl border border-[#E2EBE0] shadow-sm flex flex-col overflow-hidden relative ${
        compact ? 'h-[82vh] max-h-[720px]' : 'h-[calc(100vh-195px)] min-h-[560px] max-w-4xl mx-auto'
      }`}
    >
      {/* Top Header + Live Session Controls + Market Prices Strip */}
      <div className="px-4 py-3 border-b border-[#E2EBE0] bg-[#F7F9F5] space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#167A43] text-white flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-sm text-[#202820] flex items-center gap-1.5">
                Panta Setu Voice Assistant
                <span className="px-2 py-0.5 rounded-full bg-[#EAF6EE] text-[#167A43] text-[10px] font-bold">
                  {geminiConfigured ? 'Gemini Live' : 'Always-On AI'}
                </span>
              </div>
              <div className="text-[11px] text-[#5C6B5C]">
                {farmerCrops.length} crops • {allMarketplaceSupply.length} products • {orders.length} orders
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Persistent Always-On Live Session Toggle */}
            <button
              onClick={toggleLiveSession}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer ${
                liveSessionActive
                  ? 'bg-red-500 hover:bg-red-600 text-white shadow-xs'
                  : 'bg-[#167A43] hover:bg-[#0B4D25] text-white shadow-xs'
              }`}
              title="Keep live voice speaking active across all pages even if you close this window"
            >
              {liveSessionActive ? (
                <>
                  <Square className="w-3 h-3 fill-white" />
                  End Live
                </>
              ) : (
                <>
                  <Radio className="w-3.5 h-3.5" />
                  Start Live Session
                </>
              )}
            </button>

            <button
              onClick={() => setVoiceOutput((v) => !v)}
              className="p-2 rounded-xl bg-white border border-[#E2EBE0] text-[#167A43] cursor-pointer"
              title="Toggle spoken voice replies"
            >
              {voiceOutput ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <button
              onClick={clearChatHistory}
              className="p-2 rounded-xl bg-white border border-[#E2EBE0] text-[#5C6B5C] hover:text-red-600 cursor-pointer"
              title="Clear chat history"
            >
              <Trash2 className="w-4 h-4" />
            </button>

            {onClose && (
              <button
                onClick={onClose}
                className="p-2 rounded-xl bg-white border border-[#E2EBE0] text-[#5C6B5C] cursor-pointer"
                title="Minimize (Live session keeps running across pages)"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Market Prices Today Quick Bar */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#5C6B5C] shrink-0">
            Market Today:
          </span>
          {CROP_CATALOG.slice(0, 4).map((c) => (
            <button
              key={c.id}
              onClick={() =>
                handleSubmit(
                  mode === 'buyer'
                    ? `I need 1000 kg ${c.name} near Vijayawada`
                    : `I want to sell my ${c.name}, 400 kg at ${c.avgPrice} rupees per kg`,
                  []
                )
              }
              className="px-2.5 py-1 rounded-xl bg-white hover:bg-[#EAF6EE] border border-[#E2EBE0] text-[11px] font-bold text-[#202820] flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition"
            >
              <span>{c.emoji}</span>
              <span>{c.name}</span>
              <span className="text-[#167A43]">₹{c.avgPrice}/kg</span>
            </button>
          ))}
        </div>
      </div>

      {/* Live Continuous Speaking Banner Inside Chat */}
      {liveSessionActive && (
        <div className="bg-gradient-to-r from-[#0B3B22] via-[#167A43] to-[#0B3B22] text-white px-4 py-3 flex items-center justify-between gap-3 border-b border-[#39A96B]/40">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-0.5 h-6 shrink-0">
              {[0.1, 0.3, 0.15, 0.4, 0.2].map((delay, idx) => (
                <span
                  key={idx}
                  style={{
                    animationDelay: `${delay}s`,
                    height: `${Math.max(10, Math.min(24, 10 + liveVolume * 22))}px`,
                  }}
                  className="w-1 rounded-full bg-[#6EE7B7] animate-voice-bar"
                />
              ))}
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#F4B942]">
                {liveSessionListening ? 'Live Session Listening Across Pages...' : 'Live Session Ready'}
              </div>
              <div className="text-xs font-semibold truncate">
                {liveSessionInterim || 'Minimize or open any page — this live voice session stays active!'}
              </div>
            </div>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-bold shrink-0 cursor-pointer"
            >
              Keep in Background
            </button>
          )}
        </div>
      )}

      {/* Main ChatGPT-Style Thread */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#FAFCFA]">
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <div className="w-8 h-8 rounded-full bg-[#167A43] text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Sparkles className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-[90%] sm:max-w-[80%] rounded-2xl px-4 py-3 space-y-3 ${
                  isUser
                    ? 'bg-[#167A43] text-white rounded-tr-xs shadow-xs'
                    : 'bg-white border border-[#E2EBE0] text-[#202820] rounded-tl-xs shadow-2xs'
                }`}
              >
                {!isUser && msg.langNative && (
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#167A43]">
                    {msg.langNative}
                  </div>
                )}

                <p className="text-sm leading-relaxed font-medium">{msg.text}</p>

                {msg.files && msg.files.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {msg.files.map((f) => (
                      <div
                        key={f.id}
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/15 border border-white/25 text-xs"
                      >
                        {f.isImage && f.previewUrl ? (
                          <img src={f.previewUrl} alt={f.name} className="w-6 h-6 rounded object-cover" />
                        ) : (
                          <FileText className="w-3.5 h-3.5" />
                        )}
                        <span className="truncate max-w-[140px]">{f.name}</span>
                      </div>
                    ))}
                  </div>
                )}

                {msg.products && msg.products.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {msg.products.map((prod) => (
                      <div
                        key={prod.id}
                        className="p-2.5 rounded-xl bg-[#F7F9F5] border border-[#E2EBE0] flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <CropImage
                            cropId={prod.cropId}
                            emoji={prod.emoji}
                            alt={prod.name}
                            className="w-10 h-10 rounded-xl border border-[#E2EBE0]"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-[#202820] truncate">
                              {prod.name}
                            </div>
                            <div className="text-[10px] text-[#5C6B5C] truncate">
                              {prod.farmerFull || prod.farmerName} • {prod.location}
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-xs font-extrabold text-[#167A43]">₹{prod.price}/kg</div>
                          <div className="text-[10px] font-bold text-[#5C6B5C]">
                            {prod.quantity} kg
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {msg.pendingAction && (
                  <div
                    className={`rounded-2xl border p-4 space-y-3 ${
                      msg.pendingAction.status === 'confirmed'
                        ? 'bg-[#EAF6EE] border-[#39A96B]'
                        : msg.pendingAction.status === 'cancelled'
                        ? 'bg-slate-50 border-slate-200 opacity-70'
                        : 'bg-[#F7F9F5] border-[#167A43]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-sm text-[#202820] flex items-center gap-2">
                        <CropImage
                          cropId={msg.pendingAction.data?.cropId}
                          emoji={msg.pendingAction.data?.emoji || '📦'}
                          alt={msg.pendingAction.title}
                          className="w-8 h-8 rounded-lg border border-[#E2EBE0]"
                        />
                        {msg.pendingAction.title}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          msg.pendingAction.status === 'confirmed'
                            ? 'bg-[#167A43] text-white'
                            : msg.pendingAction.status === 'cancelled'
                            ? 'bg-slate-300 text-slate-700'
                            : 'bg-[#F4B942]/30 text-amber-900'
                        }`}
                      >
                        {msg.pendingAction.status === 'confirmed'
                          ? '✓ Uploaded'
                          : msg.pendingAction.status === 'cancelled'
                          ? 'Cancelled'
                          : 'Review & Confirm'}
                      </span>
                    </div>

                    {msg.pendingAction.attachedImage && (
                      <img
                        src={msg.pendingAction.attachedImage}
                        alt="Uploaded crop"
                        className="w-full h-28 object-cover rounded-xl border border-[#E2EBE0]"
                      />
                    )}

                    {msg.pendingAction.type !== 'sensitive_action' && (
                      <>
                        {editingMsgId === msg.id ? (
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <label className="font-bold text-[#5C6B5C]">Quantity (kg)</label>
                              <input
                                type="number"
                                value={
                                  msg.pendingAction.type === 'sell_crop'
                                    ? msg.pendingAction.data.quantity
                                    : msg.pendingAction.data.quantityKg
                                }
                                onChange={(e) =>
                                  updatePendingField(
                                    msg.id,
                                    msg.pendingAction.type === 'sell_crop'
                                      ? { quantity: Number(e.target.value) }
                                      : { quantityKg: Number(e.target.value) }
                                  )
                                }
                                className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg bg-white border border-[#E2EBE0] font-bold"
                              />
                            </div>
                            {msg.pendingAction.type === 'sell_crop' ? (
                              <div>
                                <label className="font-bold text-[#5C6B5C]">Price (₹/kg)</label>
                                <input
                                  type="number"
                                  value={msg.pendingAction.data.price}
                                  onChange={(e) =>
                                    updatePendingField(msg.id, { price: Number(e.target.value) })
                                  }
                                  className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg bg-white border border-[#E2EBE0] font-bold"
                                />
                              </div>
                            ) : (
                              <div>
                                <label className="font-bold text-[#5C6B5C]">Location</label>
                                <input
                                  type="text"
                                  value={msg.pendingAction.data.location}
                                  onChange={(e) =>
                                    updatePendingField(msg.id, { location: e.target.value })
                                  }
                                  className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg bg-white border border-[#E2EBE0] font-bold"
                                />
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="bg-white rounded-xl border border-[#E2EBE0] p-3 space-y-1.5 text-xs">
                            <div className="flex justify-between">
                              <span className="text-[#5C6B5C]">Quantity:</span>
                              <strong className="text-[#202820]">
                                {(msg.pendingAction.type === 'sell_crop'
                                  ? msg.pendingAction.data.quantity
                                  : msg.pendingAction.data.quantityKg
                                )?.toLocaleString()}{' '}
                                kg
                              </strong>
                            </div>
                            {msg.pendingAction.type === 'sell_crop' && (
                              <>
                                <div className="flex justify-between">
                                  <span className="text-[#5C6B5C]">Price:</span>
                                  <strong className="text-[#167A43]">
                                    ₹{msg.pendingAction.data.price} / kg
                                  </strong>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-[#5C6B5C]">Total Value:</span>
                                  <strong className="text-[#167A43]">
                                    ₹
                                    {(
                                      (Number(msg.pendingAction.data.quantity) || 0) *
                                      (Number(msg.pendingAction.data.price) || 0)
                                    ).toLocaleString()}
                                  </strong>
                                </div>
                              </>
                            )}
                            <div className="flex justify-between">
                              <span className="text-[#5C6B5C]">Portal:</span>
                              <strong className="text-[#202820]">Panta Setu Direct Marketplace</strong>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-[#5C6B5C]">Location:</span>
                              <strong className="text-[#202820]">
                                {msg.pendingAction.data.location}
                              </strong>
                            </div>
                          </div>
                        )}
                      </>
                    )}

                    {msg.pendingAction.status === 'pending' && (
                      <div className="space-y-2 pt-1">
                        <div className="text-[11px] font-bold text-[#5C6B5C]">
                          Ready to upload to the website portal? (Say "Yes" or tap below)
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <button
                            onClick={() => finalizePendingAction(msg.id)}
                            className="flex-1 py-2.5 px-4 rounded-xl bg-[#167A43] hover:bg-[#0B4D25] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                          >
                            <Check className="w-4 h-4" />
                            Yes, Upload to Portal
                          </button>
                          {msg.pendingAction.type !== 'sensitive_action' && (
                            <button
                              onClick={() =>
                                setEditingMsgId((cur) => (cur === msg.id ? null : msg.id))
                              }
                              className="py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              {editingMsgId === msg.id ? 'Done Editing' : 'Edit / Change'}
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {msg.liveReceipt && (
                  <div className="rounded-2xl border-2 border-[#39A96B]/60 bg-gradient-to-b from-[#EAF6EE] to-white p-4 space-y-3">
                    <div className="px-3 py-2 rounded-xl bg-[#167A43] text-white text-xs font-extrabold text-center">
                      🎉 Successfully Uploaded to Portal!
                    </div>
                    <div className="text-center space-y-1">
                      <div className="font-extrabold text-sm text-[#202820]">
                        {msg.liveReceipt.isOrder ? 'Order' : 'Listing'} #{msg.liveReceipt.listingCode}{' '}
                        is now LIVE on Panta Setu Portal
                      </div>
                      <p className="text-xs text-[#5C6B5C]">
                        {msg.liveReceipt.quantity.toLocaleString()} kg of {msg.liveReceipt.cropName} at ₹
                        {msg.liveReceipt.price}/kg (₹{msg.liveReceipt.totalValue.toLocaleString()})
                        published. {msg.liveReceipt.notifiedBuyers.toLocaleString()} nearby buyers notified.
                      </p>
                    </div>
                    <div className="space-y-2">
                      <button
                        onClick={() => {
                          navigateByVoice(msg.liveReceipt.navTarget);
                          if (onClose) onClose();
                        }}
                        className="w-full py-2.5 rounded-xl bg-[#167A43] hover:bg-[#0B4D25] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {msg.liveReceipt.navTarget.label}
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                      <div className="grid grid-cols-2 gap-2">
                        <a
                          href={`https://wa.me/?text=${encodeURIComponent(
                            `Panta Setu Live Listing #${msg.liveReceipt.listingCode}: ${msg.liveReceipt.quantity} kg ${msg.liveReceipt.cropName} @ ₹${msg.liveReceipt.price}/kg in ${msg.liveReceipt.location}`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="py-2 rounded-xl bg-white hover:bg-[#F7F9F5] border border-[#E2EBE0] text-xs font-bold text-[#167A43] flex items-center justify-center gap-1"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          Share WhatsApp
                        </a>
                        <button
                          onClick={toggleLiveSession}
                          className="py-2 rounded-xl bg-white hover:bg-[#F7F9F5] border border-[#E2EBE0] text-xs font-bold text-[#202820] flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Mic className="w-3.5 h-3.5 text-[#167A43]" />
                          {liveSessionActive ? 'Stop Session' : 'Live Mic'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {msg.navButton && (
                  <button
                    onClick={() => {
                      navigateByVoice(msg.navButton);
                      if (onClose) onClose();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EAF6EE] hover:bg-[#d8efe0] text-[#167A43] text-xs font-bold cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    {msg.navButton.label}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {isUser && (
                <div className="w-8 h-8 rounded-full bg-[#F4B942] text-[#172817] flex items-center justify-center shrink-0 mt-0.5">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          );
        })}

        <div ref={threadEndRef} />
      </div>

      {/* Speech Language Chips */}
      <div className="px-3 py-2 bg-white border-t border-[#F0F4EE] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {LANG_CHIPS.map((l) => (
          <button
            key={l.code}
            onClick={() => changeSpeechLang(l.code)}
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border whitespace-nowrap cursor-pointer ${
              speechLang === l.code
                ? 'bg-[#167A43] text-white border-[#167A43]'
                : 'bg-[#F7F9F5] text-[#5C6B5C] border-[#E2EBE0]'
            }`}
          >
            {l.label}
          </button>
        ))}
      </div>

      {/* Prompt Composer with Slash Commands, Files & Always-On Live Mic */}
      <PromptComposer
        value={inputText}
        onChange={setInputText}
        onSubmit={handleSubmit}
        listening={liveSessionActive}
        liveVolume={liveVolume}
        onToggleMic={toggleLiveSession}
        attachedFiles={attachedFiles}
        onAttachFiles={(f) => setAttachedFiles((prev) => [...prev, f])}
        onRemoveFile={(id) => setAttachedFiles((prev) => prev.filter((f) => f.id !== id))}
      />
    </div>
  );
}
