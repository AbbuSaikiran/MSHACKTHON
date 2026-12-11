import { GoogleGenAI } from '@google/genai';

const LANG_NAMES = {
  auto: 'Auto Detect',
  en: 'English',
  te: 'Telugu',
  hi: 'Hindi',
  ta: 'Tamil',
  kn: 'Kannada',
  mr: 'Marathi',
  ml: 'Malayalam',
  bn: 'Bengali',
  gu: 'Gujarati',
  pa: 'Punjabi',
  es: 'Spanish',
  fr: 'French',
};

const OFFLINE_PHRASES = {
  'welcome to our application': {
    te: 'మా అప్లికేషన్‌కు స్వాగతం',
    hi: 'हमारे एप्लिकेशन में आपका स्वागत है',
    ta: 'எங்கள் செயலியில் உங்களை வரவேற்கிறோம்',
    kn: 'ನಮ್ಮ ಅಪ್ಲಿಕೇಶನ್‌ಗೆ ಸ್ವಾಗತ',
    mr: 'आमच्या अ‍ॅप्लिकेशनमध्ये आपले स्वागत आहे',
    es: 'Bienvenido a nuestra aplicación',
    fr: 'Bienvenue dans notre application',
  },
  'bridging farmers and markets': {
    te: 'రైతులు మరియు మార్కెట్లను కలుపుతోంది',
    hi: 'किसानों और बाजारों को जोड़ना',
    ta: 'விவசாயிகளையும் சந்தைகளையும் இணைக்கிறது',
    kn: 'ರೈತರು ಮತ್ತು ಮಾರುಕಟ್ಟೆಗಳನ್ನು ಬೆಸೆಯುತ್ತಿದೆ',
    mr: 'शेतकरी आणि बाजारपेठांना जोडत आहे',
  },
  'i want to sell 500 kg of tomatoes': {
    te: 'నేను 500 కిలోల టమాటాలు అమ్మాలనుకుంటున్నాను',
    hi: 'मैं 500 किलो टमाटर बेचना चाहता हूँ',
    ta: 'நான் 500 கிலோ தக்காளி விற்க விரும்புகிறேன்',
    kn: 'ನಾನು 500 ಕೆಜಿ ಟೊಮ್ಯಾಟೊ ಮಾರಾಟ ಮಾಡಲು ಬಯಸುತ್ತೇನೆ',
  },
  'i need 2 tonnes of tomatoes near vijayawada': {
    te: 'నాకు విజయవాడ దగ్గర 2 టన్నుల టమాటాలు కావాలి',
    hi: 'मुझे विजयवाड़ा के पास 2 टन टमाटर चाहिए',
    ta: 'எனக்கு விஜயவாடா அருகே 2 டன் தக்காளி தேவை',
    kn: 'ನನಗೆ ವಿಜಯವಾಡ ಹತ್ತಿರ 2 ಟನ್ ಟೊಮ್ಯಾಟೊ ಬೇಕು',
  },
};

export function detectLanguageCode(text = '') {
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta';
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn';
  if (/[\u0D00-\u0D7F]/.test(text)) return 'ml';
  if (/[\u0980-\u09FF]/.test(text)) return 'bn';
  if (/[\u0A80-\u0AFF]/.test(text)) return 'gu';
  if (/[\u0A00-\u0A7F]/.test(text)) return 'pa';
  return 'en';
}

function offlineFallbackTranslate(text, sourceLang, targetLang) {
  const detected = sourceLang === 'auto' ? detectLanguageCode(text) : sourceLang;
  if (detected === targetLang) {
    return { translatedText: text, detectedSourceLang: detected, engine: 'identity' };
  }

  const normalized = text.trim().toLowerCase().replace(/[.!?]+$/, '');
  if (OFFLINE_PHRASES[normalized]?.[targetLang]) {
    return {
      translatedText: OFFLINE_PHRASES[normalized][targetLang],
      detectedSourceLang: detected,
      engine: 'offline-dictionary',
    };
  }

  // Word/number preserving agricultural fallback
  const targetLabel = LANG_NAMES[targetLang] || targetLang;
  return {
    translatedText: `[${targetLabel}] ${text}`,
    detectedSourceLang: detected,
    engine: 'offline-preview',
  };
}

export async function translateTextWithFallback({
  text,
  sourceLang = 'auto',
  targetLang = 'te',
  geminiApiKey,
}) {
  const cleanText = String(text || '').trim();
  if (!cleanText) {
    return { translatedText: '', detectedSourceLang: sourceLang, engine: 'empty' };
  }

  const resolvedSource = sourceLang === 'auto' ? detectLanguageCode(cleanText) : sourceLang;
  if (resolvedSource === targetLang) {
    return { translatedText: cleanText, detectedSourceLang: resolvedSource, engine: 'same-language' };
  }

  // 1. Use Gemini if valid API key is configured
  if (geminiApiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey: geminiApiKey });
      const targetName = LANG_NAMES[targetLang] || targetLang;
      const sourceHint = sourceLang === 'auto' ? 'auto-detect' : LANG_NAMES[sourceLang] || sourceLang;
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Translate the following text from ${sourceHint} to ${targetName}. Return ONLY JSON: {"detectedSourceLang":"${resolvedSource}","translatedText":"..."}\n\nText:\n${cleanText}`,
        config: { responseMimeType: 'application/json' },
      });
      const parsed = JSON.parse(response.text || '{}');
      if (parsed.translatedText) {
        return {
          translatedText: parsed.translatedText,
          detectedSourceLang: parsed.detectedSourceLang || resolvedSource,
          engine: 'gemini-translate',
        };
      }
    } catch {
      // Fall through to Google web translate / offline fallback
    }
  }

  // 2. Try public Google Translate endpoint (no billing needed when online)
  try {
    const sl = sourceLang === 'auto' ? 'auto' : sourceLang;
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
      sl
    )}&tl=${encodeURIComponent(targetLang)}&dt=t&q=${encodeURIComponent(cleanText)}`;
    const resp = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (resp.ok) {
      const data = await resp.json();
      const translated = Array.isArray(data?.[0])
        ? data[0].map((seg) => seg?.[0] || '').join('')
        : '';
      if (translated) {
        return {
          translatedText: translated,
          detectedSourceLang: data?.[2] || resolvedSource,
          engine: 'google-translate',
        };
      }
    }
  } catch {
    // Fall back to offline agri dictionary
  }

  // 3. Offline dictionary fallback
  return offlineFallbackTranslate(cleanText, sourceLang, targetLang);
}

export async function extractAndTranslateImage({
  imageBase64,
  mimeType = 'image/jpeg',
  targetLang = 'te',
  geminiApiKey,
}) {
  if (geminiApiKey && imageBase64) {
    try {
      const ai = new GoogleGenAI({ apiKey: geminiApiKey });
      const targetName = LANG_NAMES[targetLang] || targetLang;
      const cleanB64 = imageBase64.replace(/^data:[^;]+;base64,/, '');
      const resp = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [
          {
            inlineData: { data: cleanB64, mimeType },
          },
          {
            text: `Extract all visible text from this image and translate it into ${targetName}. Return STRICT JSON: {"extractedText":"...","detectedSourceLang":"en","translatedText":"..."}`,
          },
        ],
        config: { responseMimeType: 'application/json' },
      });
      const parsed = JSON.parse(resp.text || '{}');
      if (parsed.extractedText || parsed.translatedText) {
        return {
          extractedText: parsed.extractedText || '',
          translatedText: parsed.translatedText || '',
          detectedSourceLang: parsed.detectedSourceLang || 'en',
          engine: 'gemini-vision-ocr',
        };
      }
    } catch {
      // Fall through to demo OCR extraction
    }
  }

  // Graceful demo OCR extraction when no Gemini Vision key is set
  const demoExtracted =
    'PANTA SETU MANDI RECEIPT • Fresh Grade A Tomato: 500 kg @ Rs. 18/kg • Vijayawada Hub CC001';
  const tr = await translateTextWithFallback({
    text: demoExtracted,
    sourceLang: 'en',
    targetLang,
    geminiApiKey,
  });
  return {
    extractedText: demoExtracted,
    translatedText: tr.translatedText,
    detectedSourceLang: 'en',
    engine: 'demo-ocr-preview',
  };
}
