import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useApp } from './AppContext';
import { CROP_CATALOG } from '../data/mockData';
import { api } from '../services/api';
import {
  createLiveMicCapture,
  speakMultilingualText,
  startContinuousSpeechSession,
} from '../utils/liveAudio';

const CHAT_STORAGE_KEY = 'panta_setu_live_chat_v1';
const LiveVoiceContext = createContext(null);

function loadChatState() {
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return null;
}

const DEFAULT_WELCOME = [
  {
    id: 'welcome-1',
    sender: 'ai',
    text: 'Namaste! Start a Live Speaking Session or type "/" for commands. Even if you close this window or open any other page, the live session keeps listening and speaking until you tap Stop.',
    langNative: 'Persistent Live AI',
  },
];

export function LiveVoiceProvider({ children }) {
  const {
    stage,
    role,
    farmerTab,
    buyerTab,
    buyerFlowStep,
    centreTab,
    adminTab,
    viewMode,
    farmerCrops,
    orders,
    inventory,
    allMarketplaceSupply,
    addFarmerCrop,
    createBuyerOrder,
    navigateByVoice,
    resetDemoData,
    showToast,
    authUser,
    setStage,
  } = useApp();

  const savedChat = loadChatState();

  const [messages, setMessages] = useState(savedChat?.messages || DEFAULT_WELCOME);
  const [speechLang, setSpeechLang] = useState(savedChat?.speechLang || 'en-IN');
  const [voiceOutput, setVoiceOutput] = useState(savedChat?.voiceOutput ?? true);
  const [liveChatOpen, setLiveChatOpen] = useState(false);

  const [liveSessionActive, setLiveSessionActive] = useState(false);
  const [liveSessionListening, setLiveSessionListening] = useState(false);
  const [liveSessionSpeaking, setLiveSessionSpeaking] = useState(false);
  const [liveSessionInterim, setLiveSessionInterim] = useState('');
  const [liveVolume, setLiveVolume] = useState(0);
  const [wasActiveBeforeExit, setWasActiveBeforeExit] = useState(
    Boolean(savedChat?.wasActiveOnExit)
  );

  const micRef = useRef(null);
  const loopRef = useRef(null);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  // Keep latest context in a ref so continuous speech callbacks always see fresh page state
  const contextRef = useRef({});
  contextRef.current = {
    stage,
    role,
    farmerTab,
    buyerTab,
    buyerFlowStep,
    centreTab,
    adminTab,
    viewMode,
    farmerCrops,
    orders,
    inventory,
    allMarketplaceSupply,
    speechLang,
    voiceOutput,
    authUser,
  };

  // Persist chat thread + whether live session was active if user closes tab/app
  useEffect(() => {
    try {
      localStorage.setItem(
        CHAT_STORAGE_KEY,
        JSON.stringify({
          messages: messages.slice(-30),
          speechLang,
          voiceOutput,
          wasActiveOnExit: liveSessionActive,
        })
      );
    } catch {
      // ignore
    }
  }, [messages, speechLang, voiceOutput, liveSessionActive]);

  useEffect(() => {
    return () => {
      loopRef.current?.stop();
      micRef.current?.stop?.().catch(() => {});
    };
  }, []);

  const speakIfEnabled = (text, bcp47) => {
    const ctx = contextRef.current;
    if (!ctx.voiceOutput || !text) return;
    speakMultilingualText(text, bcp47 || ctx.speechLang, {
      onStart: () => setLiveSessionSpeaking(true),
      onEnd: () => setLiveSessionSpeaking(false),
    });
  };

  const stopLiveSession = async () => {
    setLiveSessionActive(false);
    setLiveSessionListening(false);
    setLiveSessionInterim('');
    setLiveVolume(0);
    setWasActiveBeforeExit(false);
    if (loopRef.current) {
      loopRef.current.stop();
      loopRef.current = null;
    }
    if (micRef.current) {
      await micRef.current.stop().catch(() => {});
      micRef.current = null;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setLiveSessionSpeaking(false);
    showToast('Live speaking session ended', 'info');
  };

  const findLatestPendingIndex = (list) => {
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i].pendingAction && list[i].pendingAction.status === 'pending') {
        return i;
      }
    }
    return -1;
  };

  const finalizePendingAction = async (msgId) => {
    const targetMsg = messagesRef.current.find((m) => m.id === msgId);
    if (!targetMsg?.pendingAction || targetMsg.pendingAction.status !== 'pending') return;

    const act = targetMsg.pendingAction;
    const ctx = contextRef.current;

    if (!ctx.authUser) {
      showToast('Please sign in first to confirm and execute portal actions', 'error');
      setLiveChatOpen(false);
      setStage('login');
      return;
    }

    if (act.type === 'sell_crop') {
      const cat = CROP_CATALOG.find((c) => c.id === act.data.cropId) || CROP_CATALOG[0];
      const qty = Number(act.data.quantity) || 400;
      const price = Number(act.data.price) || cat.avgPrice;
      await addFarmerCrop({
        cropId: cat.id,
        name: act.data.name || cat.name,
        teName: act.data.teName || cat.teName,
        emoji: cat.emoji,
        category: cat.category,
        quantity: qty,
        unit: 'kg',
        price,
        location: act.data.location || 'Vijayawada',
        harvestDate: act.data.harvestDate || '12 Nov 2026',
      });

      const listingCode = `PS-${Math.floor(4000 + Math.random() * 5900)}`;
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId
            ? { ...m, pendingAction: { ...m.pendingAction, status: 'confirmed' } }
            : m
        )
      );

      const confirmMsg = `Successfully uploaded! Listing #${listingCode} for ${qty} kg of ${act.data.name} at ₹${price}/kg is now LIVE on Panta Setu Portal.`;
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-live-${Date.now()}`,
          sender: 'ai',
          text: confirmMsg,
          langNative: 'Live on Website Portal',
          liveReceipt: {
            listingCode,
            cropName: act.data.name,
            emoji: cat.emoji,
            quantity: qty,
            price,
            totalValue: qty * price,
            location: act.data.location || 'Vijayawada',
            notifiedBuyers: 1240,
            navTarget: { role: 'farmer', tab: 'crops', label: 'View Listing on Portal' },
          },
        },
      ]);
      speakIfEnabled(confirmMsg, 'en-IN');
      return;
    }

    if (act.type === 'buy_crop') {
      const matched = ctx.allMarketplaceSupply.filter((s) => s.cropId === act.data.cropId);
      const avgPrice =
        matched.length > 0
          ? matched.reduce((s, f) => s + f.price, 0) / matched.length
          : 18;
      const qtyKg = Number(act.data.quantityKg) || 1000;
      await createBuyerOrder({
        crop: act.data,
        quantityKg: qtyKg,
        avgPrice,
        farmersCount: Math.max(1, matched.length),
        farmerNames:
          matched.slice(0, 2).map((f) => f.farmerName).join(', ') || 'Ramesh Garu',
      });

      const orderCode = `PS-${Math.floor(4000 + Math.random() * 5900)}`;
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId
            ? { ...m, pendingAction: { ...m.pendingAction, status: 'confirmed' } }
            : m
        )
      );
      const confirmMsg = `Order #${orderCode} is now LIVE on Panta Setu! ${qtyKg.toLocaleString()} kg of ${act.data.name} scheduled via Hub CC001.`;
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-live-${Date.now()}`,
          sender: 'ai',
          text: confirmMsg,
          langNative: 'Live on Website Portal',
          liveReceipt: {
            listingCode: orderCode,
            cropName: act.data.name,
            emoji: act.data.emoji || '🍅',
            quantity: qtyKg,
            price: Math.round(avgPrice),
            totalValue: Math.round(qtyKg * avgPrice),
            location: act.data.location || 'Vijayawada',
            notifiedBuyers: matched.length || 3,
            isOrder: true,
            navTarget: { role: 'buyer', tab: 'orders', label: 'Track Order on Portal' },
          },
        },
      ]);
      speakIfEnabled(confirmMsg, 'en-IN');
      return;
    }

    if (act.type === 'sensitive_action') {
      if (act.data.sensitiveAction === 'reset_demo_data') {
        await resetDemoData();
      }
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId
            ? { ...m, pendingAction: { ...m.pendingAction, status: 'confirmed' } }
            : m
        )
      );
      showToast('Approved action executed');
    }
  };

  const cancelPendingAction = (msgId) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? { ...m, pendingAction: { ...m.pendingAction, status: 'cancelled' } }
          : m
      )
    );
  };

  const updatePendingField = (msgId, patch) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId && m.pendingAction
          ? {
              ...m,
              pendingAction: {
                ...m.pendingAction,
                data: { ...m.pendingAction.data, ...patch },
              },
            }
          : m
      )
    );
  };

  const sendPrompt = async (rawText, filesSnapshot = []) => {
    const clean = String(rawText || '').trim();
    if (!clean && filesSnapshot.length === 0) return;

    const ctx = contextRef.current;
    const effectiveText =
      clean || `Uploaded crop image/file: ${filesSnapshot.map((f) => f.name).join(', ')}`;

    setLiveSessionInterim('');

    // Voice Exit command stops the persistent session cleanly
    if (/^(exit voice|stop speaking|stop session|close voice|end live session|bye)[.!?\s]*$/i.test(effectiveText)) {
      setMessages((prev) => [
        ...prev,
        { id: `usr-${Date.now()}`, sender: 'user', text: effectiveText },
        {
          id: `ai-${Date.now() + 1}`,
          sender: 'ai',
          text: 'Ending live speaking session. Tap the Mic anytime to resume!',
          langNative: 'Session Ended',
        },
      ]);
      await stopLiveSession();
      return;
    }

    const userMsg = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: effectiveText,
      files: filesSnapshot,
    };

    const currentMsgs = [...messagesRef.current, userMsg];
    setMessages(currentMsgs);

    const activeMode = ctx.role === 'buyer' ? 'buyer' : 'farmer';
    let aiRes = null;
    try {
      aiRes = await api.liveTurn(effectiveText, activeMode, {
        stage: ctx.stage,
        role: ctx.role,
        farmerTab: ctx.farmerTab,
        buyerTab: ctx.buyerTab,
        buyerFlowStep: ctx.buyerFlowStep,
        centreTab: ctx.centreTab,
        adminTab: ctx.adminTab,
        viewMode: ctx.viewMode,
      });
    } catch {
      aiRes = null;
    }

    const pendingIdx = findLatestPendingIndex(currentMsgs);

    if (aiRes?.intent === 'confirm_pending' && pendingIdx !== -1) {
      await finalizePendingAction(currentMsgs[pendingIdx].id);
      return;
    }

    if (aiRes?.intent === 'cancel_pending' && pendingIdx !== -1) {
      cancelPendingAction(currentMsgs[pendingIdx].id);
      const reply = aiRes.regeneratedReply || 'Cancelled that request.';
      setMessages((prev) => [
        ...prev,
        { id: `ai-${Date.now()}`, sender: 'ai', text: reply, langNative: aiRes.detectedLanguage?.native },
      ]);
      speakIfEnabled(reply, aiRes.detectedLanguage?.bcp47);
      return;
    }

    const lowerText = effectiveText.toLowerCase();
    const isQueryIntent =
      aiRes?.intent === 'show_products' ||
      (!aiRes &&
        /(price|rate|available|show|product|what.*happening|tomato|onion|potato|chilli|mango|rice|status)/i.test(
          lowerText
        ) &&
        !/(sell|kg|tonne|ton|buy|want to|need \d)/i.test(lowerText));

    if (isQueryIntent) {
      const liveSummary = `Live in App: ${ctx.farmerCrops.length} farmer listings, ${ctx.allMarketplaceSupply.length} marketplace lots, ${ctx.orders.length} active orders, ${ctx.inventory.reduce((s, i) => s + i.quantity, 0).toLocaleString()} kg in Hub CC001.`;
      const reply = `${aiRes?.regeneratedReply || 'Here are the current live produce prices and products in Panta Setu.'} ${liveSummary}`;
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: reply,
          langNative: aiRes?.detectedLanguage?.native || 'Live Marketplace',
          products: ctx.allMarketplaceSupply.slice(0, 4),
          navButton: { role: 'buyer', tab: 'search', flowStep: 'browse', label: 'Open Full Marketplace' },
        },
      ]);
      speakIfEnabled(
        aiRes?.regeneratedReply || 'Here are the live crop prices and available products.',
        aiRes?.detectedLanguage?.bcp47
      );
      return;
    }

    // Navigation across ANY page — keeps live speaking session running!
    if (aiRes?.intent === 'navigate' && aiRes?.navigationTarget) {
      const reply = aiRes.regeneratedReply;
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: reply,
          langNative: aiRes.detectedLanguage?.native || 'Navigate',
          navButton: aiRes.navigationTarget,
        },
      ]);
      speakIfEnabled(reply, aiRes.detectedLanguage?.bcp47);
      setTimeout(() => {
        navigateByVoice(aiRes.navigationTarget);
        // Do NOT stop liveSessionActive when navigating to another page!
      }, 650);
      return;
    }

    if (aiRes?.intent === 'sensitive_action') {
      const reply = aiRes.regeneratedReply;
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: reply,
          langNative: aiRes.detectedLanguage?.native || 'Security Gate',
          pendingAction: {
            type: 'sensitive_action',
            status: 'pending',
            title: `Confirm Action: ${aiRes.sensitiveAction}`,
            data: { sensitiveAction: aiRes.sensitiveAction },
          },
        },
      ]);
      speakIfEnabled(reply, aiRes.detectedLanguage?.bcp47);
      return;
    }

    const isBuy = aiRes?.intent === 'buy_crop';
    const extracted = aiRes?.extracted || {
      cropId: 'tomato',
      name: 'Tomato',
      teName: 'టమోటా',
      emoji: '🍅',
      quantity: 400,
      quantityKg: 1000,
      price: 25,
      location: 'Vijayawada',
    };

    const matchingProducts = isBuy
      ? ctx.allMarketplaceSupply.filter((s) => s.cropId === extracted.cropId).slice(0, 3)
      : null;

    const draftReply = isBuy
      ? `Here is your draft buyer request (${extracted.quantityKg?.toLocaleString() || 1000} kg ${extracted.name}). Verify below and say "Yes" or tap Confirm.`
      : `Here is your draft listing. Please verify the details before publishing to the Panta Setu portal:`;

    setMessages((prev) => [
      ...prev,
      {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: draftReply,
        langNative: aiRes?.detectedLanguage?.native || 'Human-in-the-Loop Review',
        products: matchingProducts,
        pendingAction: {
          type: isBuy ? 'buy_crop' : 'sell_crop',
          status: 'pending',
          title: isBuy
            ? `Order Request: ${extracted.name}`
            : `Fresh ${extracted.name} (Grade A)`,
          attachedImage: filesSnapshot.find((f) => f.isImage)?.previewUrl || null,
          data: extracted,
        },
      },
    ]);
    speakIfEnabled(draftReply, aiRes?.detectedLanguage?.bcp47 || ctx.speechLang);
  };

  const startLiveSession = async (overrideLang) => {
    const langToUse = overrideLang || speechLang;
    if (liveSessionActive) return;

    setLiveSessionActive(true);
    setWasActiveBeforeExit(false);
    setLiveSessionInterim('');

    try {
      micRef.current = await createLiveMicCapture({
        onVolume: (v) => setLiveVolume(v),
      });
    } catch {
      // ignore if mic not available
    }

    const loop = startContinuousSpeechSession(langToUse, {
      onStatusChange: (isOn) => setLiveSessionListening(isOn),
      onInterim: (txt) => setLiveSessionInterim(txt),
      onFinal: (finalTxt) => {
        sendPrompt(finalTxt);
      },
      onError: () => {
        showToast('Mic unavailable — type or tap prompts while Live Panel stays open', 'info');
        setLiveSessionListening(false);
      },
    });

    if (loop) {
      loopRef.current = loop;
      speakIfEnabled('Live speaking session active across all pages. Speak anytime.', langToUse);
    } else {
      setLiveSessionListening(false);
    }
  };

  const toggleLiveSession = () => {
    if (liveSessionActive) {
      stopLiveSession();
    } else {
      startLiveSession();
    }
  };

  const changeSpeechLang = (code) => {
    setSpeechLang(code);
    if (liveSessionActive) {
      loopRef.current?.stop();
      micRef.current?.stop?.().catch(() => {});
      setLiveSessionActive(false);
      setTimeout(() => startLiveSession(code), 150);
    }
  };

  const clearChatHistory = () => {
    setMessages(DEFAULT_WELCOME);
    showToast('Chat conversation cleared', 'info');
  };

  return (
    <LiveVoiceContext.Provider
      value={{
        messages,
        speechLang,
        changeSpeechLang,
        voiceOutput,
        setVoiceOutput,
        liveChatOpen,
        setLiveChatOpen,
        liveSessionActive,
        liveSessionListening,
        liveSessionSpeaking,
        liveSessionInterim,
        liveVolume,
        wasActiveBeforeExit,
        startLiveSession,
        stopLiveSession,
        toggleLiveSession,
        sendPrompt,
        finalizePendingAction,
        cancelPendingAction,
        updatePendingField,
        clearChatHistory,
      }}
    >
      {children}
    </LiveVoiceContext.Provider>
  );
}

export function useLiveVoice() {
  const ctx = useContext(LiveVoiceContext);
  if (!ctx) throw new Error('useLiveVoice must be used inside LiveVoiceProvider');
  return ctx;
}
