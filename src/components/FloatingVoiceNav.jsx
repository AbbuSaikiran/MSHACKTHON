import React from 'react';
import { Bot, Mic, Radio } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useLiveVoice } from '../context/LiveVoiceProvider';
import { VoiceChatbot } from './VoiceChatbot';

export function FloatingVoiceNav() {
  const { role, viewMode } = useApp();
  const { liveChatOpen, setLiveChatOpen, liveSessionActive } = useLiveVoice();

  const btnPosition =
    viewMode === 'mobile-frame'
      ? 'fixed bottom-6 right-6'
      : 'fixed bottom-20 right-4 md:bottom-6 md:right-6';

  return (
    <>
      <button
        onClick={() => setLiveChatOpen(true)}
        className={`${btnPosition} z-40 px-4 py-3 rounded-full text-white shadow-xl border-2 flex items-center gap-2 text-xs font-extrabold transition hover:scale-105 cursor-pointer ${
          liveSessionActive
            ? 'bg-[#167A43] border-[#4ADE80] animate-pulse-ring'
            : 'bg-[#0B4D25] hover:bg-[#167A43] border-[#F4B942]'
        }`}
        title="Open AI Voice Chatbot & Persistent Live Session"
      >
        {liveSessionActive ? (
          <Radio className="w-4 h-4 text-[#4ADE80] animate-pulse" />
        ) : (
          <Mic className="w-4 h-4 text-[#F4B942]" />
        )}
        <span className="hidden sm:inline">
          {liveSessionActive ? 'Live Voice On' : 'AI Voice Chat'}
        </span>
        <Bot className="w-4 h-4 sm:hidden text-[#F4B942]" />
      </button>

      {liveChatOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-2 sm:p-4">
          <div className="w-full max-w-2xl animate-fade-up">
            <VoiceChatbot
              mode={role === 'buyer' ? 'buyer' : 'farmer'}
              compact
              onClose={() => setLiveChatOpen(false)}
            />
          </div>
        </div>
      )}
    </>
  );
}
