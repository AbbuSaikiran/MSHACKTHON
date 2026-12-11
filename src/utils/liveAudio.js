// Cross-device Web Audio 16kHz PCM Capture, Hybrid VAD, 24kHz PCM Player & SpeechSynthesis Fallback

function floatTo16BitPcmBase64(float32Array) {
  const buffer = new ArrayBuffer(float32Array.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < float32Array.length; i++) {
    const s = Math.max(-1, Math.min(1, float32Array[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function downsampleBuffer(buffer, inputRate, targetRate = 16000) {
  if (inputRate === targetRate) return buffer;
  const ratio = inputRate / targetRate;
  const newLength = Math.round(buffer.length / ratio);
  const result = new Float32Array(newLength);
  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < result.length) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio);
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < buffer.length; i++) {
      accum += buffer[i];
      count++;
    }
    result[offsetResult] = count > 0 ? accum / count : 0;
    offsetResult++;
    offsetBuffer = nextOffsetBuffer;
  }
  return result;
}

export async function createLiveMicCapture({
  onPcm16kChunk,
  onVolume,
  onSilenceEnd,
  silenceMs = 1300,
}) {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('Microphone API unavailable on this device');
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      channelCount: 1,
    },
  });

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const audioCtx = new AudioCtx();
  const source = audioCtx.createMediaStreamSource(stream);

  let lastSpeechAt = Date.now();
  let hadSpeech = false;
  let silenceSignaled = false;
  let stopped = false;

  const handleSamples = (floatSamples) => {
    if (stopped) return;
    let sumSq = 0;
    for (let i = 0; i < floatSamples.length; i++) {
      sumSq += floatSamples[i] * floatSamples[i];
    }
    const rms = Math.sqrt(sumSq / Math.max(1, floatSamples.length));
    onVolume?.(Math.min(1, rms * 5));

    // Hybrid VAD (mirrors WhisperFlow Hush Word silence termination)
    if (rms > 0.018) {
      hadSpeech = true;
      silenceSignaled = false;
      lastSpeechAt = Date.now();
    } else if (hadSpeech && !silenceSignaled && Date.now() - lastSpeechAt > silenceMs) {
      silenceSignaled = true;
      onSilenceEnd?.();
    }

    const downsampled = downsampleBuffer(floatSamples, audioCtx.sampleRate, 16000);
    const b64 = floatTo16BitPcmBase64(downsampled);
    onPcm16kChunk?.(b64);
  };

  let cleanupNode = () => {};

  if (audioCtx.audioWorklet) {
    try {
      const workletCode = `
        class PcmCaptureProcessor extends AudioWorkletProcessor {
          process(inputs) {
            const input = inputs[0];
            if (input && input[0]) {
              this.port.postMessage(input[0]);
            }
            return true;
          }
        }
        registerProcessor('pcm-capture-processor', PcmCaptureProcessor);
      `;
      const blob = new Blob([workletCode], { type: 'application/javascript' });
      const url = URL.createObjectURL(blob);
      await audioCtx.audioWorklet.addModule(url);
      URL.revokeObjectURL(url);

      const workletNode = new AudioWorkletNode(audioCtx, 'pcm-capture-processor');
      workletNode.port.onmessage = (e) => handleSamples(e.data);
      source.connect(workletNode);
      workletNode.connect(audioCtx.destination);
      cleanupNode = () => {
        workletNode.disconnect();
      };
    } catch {
      // Fall back to ScriptProcessor below
    }
  }

  if (cleanupNode.toString() === '() => {}') {
    const processor = audioCtx.createScriptProcessor(2048, 1, 1);
    processor.onaudioprocess = (e) => {
      handleSamples(e.inputBuffer.getChannelData(0));
    };
    source.connect(processor);
    processor.connect(audioCtx.destination);
    cleanupNode = () => processor.disconnect();
  }

  return {
    stop: async () => {
      stopped = true;
      cleanupNode();
      source.disconnect();
      stream.getTracks().forEach((tr) => tr.stop());
      if (audioCtx.state !== 'closed') {
        await audioCtx.close().catch(() => {});
      }
    },
  };
}

export class Pcm24kPlayer {
  constructor() {
    this.ctx = null;
    this.nextStartTime = 0;
    this.activeSources = [];
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx({ sampleRate: 24000 });
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  enqueueBase64Pcm(base64) {
    this.ensureContext();
    const binary = atob(base64);
    const len = binary.length / 2;
    const float32 = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      const lo = binary.charCodeAt(i * 2);
      const hi = binary.charCodeAt(i * 2 + 1);
      let sample = (hi << 8) | lo;
      if (sample >= 0x8000) sample -= 0x10000;
      float32[i] = sample / 32768;
    }

    const buffer = this.ctx.createBuffer(1, float32.length, 24000);
    buffer.getChannelData(0).set(float32);

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(this.ctx.destination);

    const startAt = Math.max(this.ctx.currentTime, this.nextStartTime);
    src.start(startAt);
    this.nextStartTime = startAt + buffer.duration;
    this.activeSources.push(src);
    src.onended = () => {
      this.activeSources = this.activeSources.filter((s) => s !== src);
    };
  }

  clear() {
    this.activeSources.forEach((s) => {
      try {
        s.stop();
      } catch {
        // ignore
      }
    });
    this.activeSources = [];
    if (this.ctx) {
      this.nextStartTime = this.ctx.currentTime;
    }
  }
}

export function speakMultilingualText(text, bcp47 = 'en-IN', { onStart, onEnd } = {}) {
  if (typeof window === 'undefined' || !window.speechSynthesis || !text) {
    onEnd?.();
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = bcp47;
    utter.rate = 0.98;
    const voices = window.speechSynthesis.getVoices();
    const matched =
      voices.find((v) => v.lang.toLowerCase() === bcp47.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(bcp47.slice(0, 2).toLowerCase()));
    if (matched) utter.voice = matched;
    utter.onstart = () => onStart?.();
    utter.onend = () => onEnd?.();
    utter.onerror = () => onEnd?.();
    window.speechSynthesis.speak(utter);
  } catch {
    onEnd?.();
  }
}

export function startDeviceSpeechRecognition(
  bcp47 = 'te-IN',
  { onInterim, onFinal, onError, onEnd } = {}
) {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    onError?.('Live device speech recognition not supported in this browser');
    return null;
  }
  const rec = new SpeechRec();
  rec.lang = bcp47;
  rec.interimResults = true;
  rec.continuous = false;

  rec.onresult = (event) => {
    let interim = '';
    let finalStr = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const txt = event.results[i][0].transcript;
      if (event.results[i].isFinal) finalStr += txt;
      else interim += txt;
    }
    if (interim) onInterim?.(interim);
    if (finalStr) onFinal?.(finalStr);
  };
  rec.onerror = (e) => onError?.(e.error || 'Speech recognition error');
  rec.onend = () => onEnd?.();
  rec.start();
  return rec;
}

export function startContinuousSpeechSession(
  bcp47 = 'en-IN',
  { onInterim, onFinal, onError, onStatusChange } = {}
) {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    onError?.('Live device speech recognition not supported in this browser');
    return null;
  }

  let active = true;
  let rec = null;
  let restartTimer = null;
  let wakeLock = null;

  if (navigator.wakeLock?.request) {
    navigator.wakeLock.request('screen').then((wl) => {
      wakeLock = wl;
    }).catch(() => {});
  }

  const startLoop = () => {
    if (!active) return;
    rec = new SpeechRec();
    rec.lang = bcp47;
    rec.interimResults = true;
    rec.continuous = true;

    rec.onstart = () => onStatusChange?.(true);
    rec.onresult = (event) => {
      let interim = '';
      let finalStr = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const txt = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalStr += txt;
        else interim += txt;
      }
      if (interim) onInterim?.(interim);
      if (finalStr.trim()) onFinal?.(finalStr.trim());
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        active = false;
        onStatusChange?.(false);
        onError?.(e.error);
      }
    };
    rec.onend = () => {
      if (active) {
        restartTimer = setTimeout(startLoop, 280);
      } else {
        onStatusChange?.(false);
      }
    };

    try {
      rec.start();
    } catch {
      // ignore duplicate start
    }
  };

  startLoop();

  return {
    stop: () => {
      active = false;
      if (restartTimer) clearTimeout(restartTimer);
      try {
        rec?.stop();
      } catch {
        // ignore
      }
      try {
        wakeLock?.release?.();
      } catch {
        // ignore
      }
      onStatusChange?.(false);
    },
  };
}
