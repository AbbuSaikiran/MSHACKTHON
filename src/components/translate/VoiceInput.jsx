import React, { useRef, useState } from 'react';
import { Mic, Square } from 'lucide-react';
import { startDeviceSpeechRecognition } from '../../utils/liveAudio';

export function VoiceInput({ bcp47 = 'en-IN', onTranscript, onListeningChange }) {
  const [listening, setListening] = useState(false);
  const recRef = useRef(null);

  const toggleMic = () => {
    if (listening) {
      try {
        recRef.current?.stop();
      } catch {
        // ignore
      }
      setListening(false);
      onListeningChange?.(false);
      return;
    }

    setListening(true);
    onListeningChange?.(true);

    const rec = startDeviceSpeechRecognition(bcp47, {
      onInterim: (txt) => onTranscript?.(txt, false),
      onFinal: (txt) => {
        onTranscript?.(txt, true);
        setListening(false);
        onListeningChange?.(false);
      },
      onError: () => {
        setListening(false);
        onListeningChange?.(false);
      },
      onEnd: () => {
        setListening(false);
        onListeningChange?.(false);
      },
    });

    if (!rec) {
      setListening(false);
      onListeningChange?.(false);
    } else {
      recRef.current = rec;
    }
  };

  return (
    <button
      type="button"
      onClick={toggleMic}
      title={listening ? 'Stop voice input' : 'Translate by voice'}
      className={`w-10 h-10 rounded-full flex items-center justify-center transition cursor-pointer ${
        listening
          ? 'bg-[#EA4335] text-white animate-pulse'
          : 'hover:bg-[#F1F3F4] text-[#5F6368] hover:text-[#4285F4]'
      }`}
    >
      {listening ? <Square className="w-4 h-4 fill-white" /> : <Mic className="w-5 h-5" />}
    </button>
  );
}
