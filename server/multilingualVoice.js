import { CROP_CATALOG } from './seedData.js';

const LANG_PROFILES = {
  te: { code: 'te', bcp47: 'te-IN', name: 'Telugu', native: 'తెలుగు' },
  hi: { code: 'hi', bcp47: 'hi-IN', name: 'Hindi', native: 'हिन्दी' },
  ta: { code: 'ta', bcp47: 'ta-IN', name: 'Tamil', native: 'தமிழ்' },
  kn: { code: 'kn', bcp47: 'kn-IN', name: 'Kannada', native: 'ಕನ್ನಡ' },
  en: { code: 'en', bcp47: 'en-IN', name: 'English', native: 'English' },
};

export function detectLanguageProfile(text = '') {
  if (/[\u0C00-\u0C7F]/.test(text)) return LANG_PROFILES.te;
  if (/[\u0900-\u097F]/.test(text)) return LANG_PROFILES.hi;
  if (/[\u0B80-\u0BFF]/.test(text)) return LANG_PROFILES.ta;
  if (/[\u0C80-\u0CFF]/.test(text)) return LANG_PROFILES.kn;
  return LANG_PROFILES.en;
}

function matchCropFromText(text = '') {
  const lower = text.toLowerCase();
  if (/(onion|ఉల్లి|प्याज|வெங்காயம்|ಈರುಳ್ಳಿ)/.test(lower)) return CROP_CATALOG[1];
  if (/(potato|బంగాళా|आलू|உருளை|ಆಲೂ)/.test(lower)) return CROP_CATALOG[2];
  if (/(chilli|మిరప|मिर्च|மிளகாய்|ಮೆಣಸು)/.test(lower)) return CROP_CATALOG[3];
  if (/(mango|మామిడి|आम|மாம்பழம்|ಮಾವು)/.test(lower)) return CROP_CATALOG[4];
  if (/(rice|paddy|వరి|चावल|धान|அரிசி|ಅಕ್ಕಿ)/.test(lower)) return CROP_CATALOG[5];
  if (/(turmeric|పసుపు|हल्दी)/.test(lower)) return CROP_CATALOG[6];
  if (/(gram|toor|కందులు|तूर)/.test(lower)) return CROP_CATALOG[7];
  return CROP_CATALOG[0]; // Tomato default
}

function detectNavigationTarget(text = '') {
  const lower = text.toLowerCase();

  if (/(24 screen|blueprint|all screen)/.test(lower)) {
    return { viewMode: 'screens', label: '24 UI/UX Screens Explorer' };
  }
  if (/(first page|splash|landing|start page)/.test(lower)) {
    return { stage: 'splash', label: 'First Page' };
  }
  if (/(collection|hub|warehouse|cc001|inventory|కలెక్షన్|నిల్వ|गोदाम)/.test(lower)) {
    const tab = /(inventory|stock|నిల్వ|स्टॉक)/.test(lower)
      ? 'inventory'
      : /(receiv|delivery|స్వీక)/.test(lower)
      ? 'receiving'
      : 'home';
    return { role: 'centre', tab, label: 'Collection Centre Hub' };
  }
  if (/(admin|analytics|report|user management|అడ్మిన్|विश्लेषण)/.test(lower)) {
    const tab = /(user|యూజర్)/.test(lower)
      ? 'users'
      : /(value|chain|report)/.test(lower)
      ? 'reports'
      : 'overview';
    return { role: 'admin', tab, label: 'Admin Analytics' };
  }
  if (/(matching|match|సరిపోయే|खरीद|buyer dashboard|browse crop)/.test(lower)) {
    const flowStep = /(match|సరిపోయే)/.test(lower) ? 'matching' : 'browse';
    return { role: 'buyer', tab: 'search', flowStep, label: 'Buyer AI Matching' };
  }
  if (/(my crop|crops|నా పంట|पంటలు|मेरी फसल|पयिर)/.test(lower) && !/(sell|అమ్మ|बेच|kg|కిలో|किलो)/.test(lower)) {
    return { role: 'farmer', tab: 'crops', label: 'My Crops' };
  }
  if (/(order|track|ఆర్డర్|ऑर्डर|ஆர்டர்)/.test(lower)) {
    return { tab: 'orders', label: 'Orders & Tracking' };
  }
  if (/(profile|account|ప్రొఫైల్|प्रोफाइल)/.test(lower)) {
    return { tab: 'profile', label: 'Profile' };
  }
  if (/(farmer|dashboard|home|హోమ్|होम)/.test(lower) && /(open|go|show|switch|చూప|खोल|திற|ತೆರೆ)/.test(lower)) {
    return { role: 'farmer', tab: 'home', label: 'Farmer Dashboard' };
  }
  return null;
}

function buildRegeneratedReply({ langCode, intent, crop, quantity, price, location, navTarget }) {
  if (intent === 'navigate' && navTarget) {
    if (langCode === 'te') return `సరే, ${navTarget.label} స్క్రీన్ తెరుస్తున్నాను.`;
    if (langCode === 'hi') return `ठीक है, मैं ${navTarget.label} स्क्रीन खोल रहा हूँ।`;
    if (langCode === 'ta') return `சரி, ${navTarget.label} திரையைத் திறக்கிறேன்.`;
    if (langCode === 'kn') return `ಸರಿ, ${navTarget.label} ಪರದೆಯನ್ನು ತೆರೆಯುತ್ತಿದ್ದೇನೆ.`;
    return `Sure, navigating now to ${navTarget.label}.`;
  }

  if (intent === 'buy_crop') {
    if (langCode === 'te') {
      return `${location} దగ్గర ${quantity} కిలోల ${crop.teName} కోసం సరఫరాదారులను AI ద్వారా వెతుకుతున్నాను.`;
    }
    if (langCode === 'hi') {
      return `${location} के पास ${quantity} किलो ${crop.name} के लिए किसानों की सप्लाई खोज रहा हूँ।`;
    }
    if (langCode === 'ta') {
      return `${location} அருகே ${quantity} கிலோ ${crop.name} சப்ளையை AI மூலம் தேடுகிறேன்.`;
    }
    if (langCode === 'kn') {
      return `${location} ಹತ್ತಿರ ${quantity} ಕೆಜಿ ${crop.name} ಪೂರೈಕೆಯನ್ನು AI ಮೂಲಕ ಹುಡುಕುತ್ತಿದ್ದೇನೆ.`;
    }
    return `Finding matched farmers for ${quantity.toLocaleString()} kg of ${crop.name} near ${location}.`;
  }

  // sell_crop
  if (langCode === 'te') {
    return `${quantity} కిలోల ${crop.teName} కిలో ${price} రూపాయలకు ${location} వద్ద గుర్తించబడింది. నిర్ధారించడానికి Confirm నొక్కండి.`;
  }
  if (langCode === 'hi') {
    return `${location} में ${quantity} किलो ${crop.name}, ₹${price} प्रति किलो की दर से पहचाना गया है। जोड़ने के लिए कन्फर्म करें।`;
  }
  if (langCode === 'ta') {
    return `${location} பகுதியில் ${quantity} கிலோ ${crop.name}, கிலோ ₹${price} என கண்டறியப்பட்டது. சேர்க்க Confirm செய்யவும்.`;
  }
  if (langCode === 'kn') {
    return `${location} ನಲ್ಲಿ ${quantity} ಕೆಜಿ ${crop.name}, ಕೆಜಿಗೆ ₹${price} ಎಂದು ಗುರುತಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು Confirm ಒತ್ತಿರಿ.`;
  }
  return `Detected ${quantity.toLocaleString()} kg of ${crop.name} at ₹${price}/kg in ${location}. Please review and confirm.`;
}

export function analyzeMultilingualTurn({ transcript = '', mode = 'farmer' }) {
  const detectedLanguage = detectLanguageProfile(transcript);
  const navTarget = detectNavigationTarget(transcript);
  const matchedCrop = matchCropFromText(transcript);
  const nums = (transcript.match(/\d+/g) || []).map(Number);
  const lower = transcript.toLowerCase();

  const location = /(guntur|గుంటూరు|गुंटूर)/.test(lower)
    ? 'Guntur'
    : /(tenali|తెనాలి)/.test(lower)
    ? 'Tenali'
    : 'Vijayawada';

  if (navTarget && /(open|go|show|switch|navigate|చూప|తెరవ|खोल|दिखा|திற|ತೆರೆ)/.test(lower)) {
    return {
      detectedLanguage,
      intent: 'navigate',
      confidence: 0.96,
      navigationTarget: navTarget,
      extracted: null,
      regeneratedReply: buildRegeneratedReply({
        langCode: detectedLanguage.code,
        intent: 'navigate',
        navTarget,
      }),
    };
  }

  const isBuyIntent =
    mode === 'buyer' || /(need|buy|want to buy|require|కావాలి|కొన|चाहिए|खरीद|வேண்டும்|ಬೇಕು)/.test(lower);

  if (isBuyIntent) {
    let quantityKg = nums[0] || 2000;
    if (/(tonne|ton|టన్ను|टन)/.test(lower)) {
      quantityKg = (nums[0] || 2) * 1000;
    }
    const extracted = {
      cropId: matchedCrop.id,
      name: matchedCrop.name,
      teName: matchedCrop.teName,
      emoji: matchedCrop.emoji,
      quantityKg,
      displayQty:
        quantityKg >= 1000
          ? `${(quantityKg / 1000).toFixed(1).replace('.0', '')} Tonnes (${quantityKg.toLocaleString()} kg)`
          : `${quantityKg} kg`,
      location,
      buyerType: 'Wholesale',
    };
    return {
      detectedLanguage,
      intent: 'buy_crop',
      confidence: 0.95,
      navigationTarget: null,
      extracted,
      regeneratedReply: buildRegeneratedReply({
        langCode: detectedLanguage.code,
        intent: 'buy_crop',
        crop: matchedCrop,
        quantity: quantityKg,
        location,
      }),
    };
  }

  const quantity = nums[0] || 500;
  const price = nums[1] || matchedCrop.avgPrice;
  const extracted = {
    cropId: matchedCrop.id,
    name: matchedCrop.name,
    teName: matchedCrop.teName,
    emoji: matchedCrop.emoji,
    category: matchedCrop.category,
    quantity,
    unit: 'kg',
    price,
    location,
    harvestDate: '12 Nov 2026',
  };

  return {
    detectedLanguage,
    intent: 'sell_crop',
    confidence: 0.97,
    navigationTarget: null,
    extracted,
    regeneratedReply: buildRegeneratedReply({
      langCode: detectedLanguage.code,
      intent: 'sell_crop',
      crop: matchedCrop,
      quantity,
      price,
      location,
    }),
  };
}
