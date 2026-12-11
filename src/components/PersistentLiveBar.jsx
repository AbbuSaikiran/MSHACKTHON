import React from 'react';
import { Maximize2, Mic, Radio, Square, Volume2 } from 'lucide-react';
import { useLiveVoice } from '../context/LiveVoiceProvider';

export function PersistentLiveBar() {
  const {
    liveSessionActive,
    liveSessionListening,
    liveSessionSpeaking,
    liveSessionInterim,
    wasActiveBeforeExit,
    startLiveSession,
    stopLiveSession,
    setLiveChatOpen,
    liveChatOpen,
  } = useLiveVoice();

  // If the user closed the app while a live session was active, offer 1-tap resume on reopen
  if (!liveSessionActive && wasActiveBeforeExit) {
    return (
      <div className="fixed bottom-20 left-4 md:bottom-6 md:left-6 z-40 max-w-md w-[90%] sm:w-auto bg-[#0B4D25] text-white px-4 py-2.5 rounded-2xl shadow-xl border border-[#F4B942]/60 flex items-center justify-between gap-3 animate-fade-up">
        <div className="flex items-center gap-2 min-w-0">
          <Mic className="w-4 h-4 text-[#F4B942] shrink-0" />
          <span className="text-xs font-bold truncate">
            Resume your previous Live Speaking Session?
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => startLiveSession()}
            className="px-3 py-1 rounded-xl bg-[#F4B942] text-[#172817] text-xs font-extrabold cursor-pointer"
          >
            Resume
          </button>
          <button
            onClick={stopLiveSession}
            className="px-2 py-1 rounded-xl bg-white/15 text-white text-xs font-bold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      </div>
    );
  }

  if (!liveSessionActive) return null;

  return (
    <div className="fixed bottom-20 left-4 md:bottom-6 md:left-6 z-40 max-w-lg w-[90%] sm:w-auto bg-gradient-to-r from-[#0B4D25] via-[#167A43] to-[#0B4D25] text-white px-4 py-2.5 rounded-2xl shadow-2xl border-2 border-[#4ADE80]/60 flex items-center justify-between gap-3 animate-fade-up">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="w-3 h-3 rounded-full bg-[#4ADE80] animate-ping shrink-0" />
        <div className="min-w-0">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#F4B942] flex items-center gap-1.5">
            {liveSessionSpeaking ? (
              <>
                <Volume2 className="w-3.5 h-3.5 animate-pulse" />
                AI Speaking Across Pages...
              </>
            ) : (
              <>
                <Radio className="w-3.5 h-3.5" />
                {liveSessionListening
                  ? 'Live Speaking Session Active (All Pages)'
                  : 'Live Session Connected'}
              </>
            )}
          </div>
          <div className="text-xs font-semibold text-white truncate">
            {liveSessionInterim
              ? `“${liveSessionInterim}”`
              : 'Speak anytime — stays open even when switching pages'}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {!liveChatOpen && (
          <button
            onClick={() => setLiveChatOpen(true)}
            className="px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold flex items-center gap-1 cursor-pointer"
            title="Expand AI Chat Window"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Chat</span>
          </button>
        )}
        <button
          onClick={stopLiveSession}
          className="px-3 py-1.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-xs font-extrabold flex items-center gap-1 cursor-pointer"
          title="Stop Live Speaking Session"
        >
          <Square className="w-3 h-3 fill-white" />
          Stop
        </button>
      </div>
    </div>
  );
}
