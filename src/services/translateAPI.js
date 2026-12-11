export const TRANSLATE_LANGUAGES = [
  { code: 'en', bcp47: 'en-IN', name: 'English', native: 'English' },
  { code: 'te', bcp47: 'te-IN', name: 'Telugu', native: 'తెలుగు' },
  { code: 'hi', bcp47: 'hi-IN', name: 'Hindi', native: 'हिन्दी' },
  { code: 'ta', bcp47: 'ta-IN', name: 'Tamil', native: 'தமிழ்' },
  { code: 'kn', bcp47: 'kn-IN', name: 'Kannada', native: 'ಕನ್ನಡ' },
  { code: 'mr', bcp47: 'mr-IN', name: 'Marathi', native: 'मराठी' },
  { code: 'ml', bcp47: 'ml-IN', name: 'Malayalam', native: 'മലയാളം' },
  { code: 'bn', bcp47: 'bn-IN', name: 'Bengali', native: 'বাংলা' },
  { code: 'gu', bcp47: 'gu-IN', name: 'Gujarati', native: 'ગુજરાતી' },
  { code: 'pa', bcp47: 'pa-IN', name: 'Punjabi', native: 'ਪੰਜਾਬੀ' },
  { code: 'es', bcp47: 'es-ES', name: 'Spanish', native: 'Español' },
  { code: 'fr', bcp47: 'fr-FR', name: 'French', native: 'Français' },
];

export function getLangMeta(code) {
  if (code === 'auto') {
    return { code: 'auto', bcp47: 'en-IN', name: 'Detect language', native: 'Auto' };
  }
  return (
    TRANSLATE_LANGUAGES.find((l) => l.code === code) || {
      code,
      bcp47: 'en-IN',
      name: code.toUpperCase(),
      native: code,
    }
  );
}

const CLIENT_OFFLINE_DICT = {
  'welcome to our application': {
    te: 'మా అప్లికేషన్‌కు స్వాగతం',
    hi: 'हमारे एप्लिकेशन में आपका स्वागत है',
    ta: 'எங்கள் செயலியில் உங்களை வரவேற்கிறோம்',
    kn: 'ನಮ್ಮ ಅಪ್లిಕೇಶನ್‌ಗೆ ಸ್ವಾಗತ',
    es: 'Bienvenido a nuestra aplicación',
    fr: 'Bienvenue dans notre application',
  },
  'i want to sell 500 kg of tomatoes': {
    te: 'నేను 500 కిలోల టమాటాలు అమ్మాలనుకుంటున్నాను',
    hi: 'मैं 500 किलो टमाटर बेचना चाहता हूँ',
  },
};

export async function translateText({ text, sourceLang = 'auto', targetLang = 'te', saveHistory = true }) {
  try {
    const res = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, sourceLang, targetLang, saveHistory }),
    });
    if (res.ok) return await res.json();
  } catch {
    // Offline fallback below
  }

  const normalized = String(text || '').trim().toLowerCase().replace(/[.!?]+$/, '');
  const offline = CLIENT_OFFLINE_DICT[normalized]?.[targetLang];
  return {
    translatedText: offline || `[${getLangMeta(targetLang).name}] ${text}`,
    detectedSourceLang: sourceLang === 'auto' ? 'en' : sourceLang,
    engine: 'client-offline',
  };
}

export async function translateImage({ imageBase64, mimeType, targetLang = 'te' }) {
  const res = await fetch('/api/translate/image', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageBase64, mimeType, targetLang }),
  });
  if (!res.ok) throw new Error('Image translation failed');
  return res.json();
}

export async function fetchTranslationHistory() {
  try {
    const res = await fetch('/api/translate/history');
    if (res.ok) return await res.json();
  } catch {
    // fallback
  }
  return [];
}

export async function toggleHistoryStar(id) {
  const res = await fetch(`/api/translate/history/${id}/star`, { method: 'PATCH' });
  if (!res.ok) throw new Error('Failed to star item');
  return res.json();
}

export async function deleteHistoryItem(id) {
  await fetch(`/api/translate/history/${id}`, { method: 'DELETE' });
}

export async function clearHistoryAll() {
  await fetch('/api/translate/history', { method: 'DELETE' });
}
