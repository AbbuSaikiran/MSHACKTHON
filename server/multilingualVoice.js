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
  return CROP_CATALOG[0];
}

function resolveRelativeStep(direction, ctx = {}) {
  const { stage = 'splash', role = 'farmer', buyerTab = 'home', buyerFlowStep = 'browse', farmerTab = 'home' } = ctx;

  // Onboarding sequence
  const onboardingOrder = ['splash', 'language', 'login', 'otp', 'role', 'app'];
  if (stage !== 'app') {
    const idx = onboardingOrder.indexOf(stage);
    const nextIdx = direction === 'next' ? Math.min(onboardingOrder.length - 1, idx + 1) : Math.max(0, idx - 1);
    const targetStage = onboardingOrder[nextIdx];
    return { stage: targetStage, label: `Step: ${targetStage.toUpperCase()}` };
  }

  // Buyer purchasing journey sequence
  if (role === 'buyer') {
    if (buyerTab === 'home' && direction === 'next') {
      return { role: 'buyer', tab: 'search', flowStep: 'browse', label: 'Browse Crops' };
    }
    if (buyerTab === 'search') {
      const steps = ['browse', 'confirm-req', 'matching', 'place-order'];
      const idx = steps.indexOf(buyerFlowStep);
      if (direction === 'next') {
        if (idx < steps.length - 1) {
          const next = steps[idx + 1];
          return { role: 'buyer', tab: 'search', flowStep: next, label: `Buyer Step: ${next}` };
        }
        return { role: 'buyer', tab: 'orders', label: 'Order Tracking' };
      } else {
        if (idx > 0) {
          const prev = steps[idx - 1];
          return { role: 'buyer', tab: 'search', flowStep: prev, label: `Buyer Step: ${prev}` };
        }
        return { role: 'buyer', tab: 'home', label: 'Buyer Dashboard' };
      }
    }
    if (buyerTab === 'orders' && direction === 'prev') {
      return { role: 'buyer', tab: 'search', flowStep: 'place-order', label: 'Place Order' };
    }
  }

  // Farmer sequence
  const farmerSeq = ['home', 'crops', 'voice', 'orders', 'profile'];
  const fIdx = farmerSeq.indexOf(farmerTab);
  const nextF = direction === 'next' ? Math.min(farmerSeq.length - 1, fIdx + 1) : Math.max(0, fIdx - 1);
  return { role: 'farmer', tab: farmerSeq[nextF], label: `Farmer: ${farmerSeq[nextF]}` };
}

export function detectNavigationTarget(text = '', currentContext = {}) {
  const lower = text.toLowerCase();

  // 1. Relative Step Navigation ("next step", "previous step", Telugu/Hindi equivalents)
  if (/(next step|next page|move forward|go next|తదుపరి|ముందుకు|अगला कदम|आगे)/.test(lower)) {
    return resolveRelativeStep('next', currentContext);
  }
  if (/(previous step|go back|back step|prev step|వెనక్కి|पिछला|पीछे)/.test(lower)) {
    return resolveRelativeStep('prev', currentContext);
  }

  // 2. View Mode Switching
  if (/(mobile app view|phone mode|mobile frame|phone preview|మొబైల్ వ్యూ)/.test(lower)) {
    return { viewMode: 'mobile-frame', label: 'Mobile App Preview' };
  }
  if (/(web view|website mode|desktop mode|వెబ్ వ్యూ)/.test(lower)) {
    return { viewMode: 'responsive', label: 'Responsive Website View' };
  }
  if (/(translate|translator|translation page|అనువాదం|अनुवाद)/.test(lower)) {
    return { viewMode: 'translate', label: 'Translate Page' };
  }
  if (/(24 screen|blueprint|all screen|స్క్రీన్లు)/.test(lower)) {
    return { viewMode: 'screens', label: '24 UI/UX Screens Explorer' };
  }

  // 3. Onboarding Steps
  if (/(first page|splash|landing|start page|మొదటి పేజీ)/.test(lower)) {
    return { stage: 'splash', label: 'First Page (Splash)' };
  }
  if (/(language select|choose language|భాష)/.test(lower)) {
    return { stage: 'language', label: 'Language Selection' };
  }
  if (/(otp|verify otp|ఓటీపీ)/.test(lower)) {
    return { stage: 'otp', label: 'OTP Verification' };
  }
  if (/(login page|mobile login|లాగిన్)/.test(lower)) {
    return { stage: 'login', label: 'Mobile Login' };
  }
  if (/(select role|switch role|role page|పాత్ర)/.test(lower)) {
    return { stage: 'role', label: 'Select Role' };
  }

  // 4. Buyer Workflow Steps
  if (/(place order|checkout|pay|razorpay|ఆర్డర్ చేయండి)/.test(lower)) {
    return { role: 'buyer', tab: 'search', flowStep: 'place-order', label: 'Place Order & Checkout' };
  }
  if (/(matching|match|find farmer|supply match|సరిపోయే|खरीद)/.test(lower)) {
    return { role: 'buyer', tab: 'search', flowStep: 'matching', label: 'AI Crop Matching' };
  }
  if (/(confirm requirement|requirement step|అవసరం)/.test(lower)) {
    return { role: 'buyer', tab: 'search', flowStep: 'confirm-req', label: 'Confirm Requirement' };
  }
  if (/(browse crop|search crop|market|పంటలు చూడండి)/.test(lower)) {
    return { role: 'buyer', tab: 'search', flowStep: 'browse', label: 'Browse Crops' };
  }
  if (/(buyer dashboard|buyer home|కొనుగోలు)/.test(lower)) {
    return { role: 'buyer', tab: 'home', label: 'Buyer Dashboard' };
  }

  // 5. Collection Centre Steps
  if (/(collection|hub|warehouse|cc001|inventory|receiving|కలెక్షన్|నిల్వ|गोदाम)/.test(lower)) {
    const tab = /(inventory|stock|నిల్వ|स्टॉक)/.test(lower)
      ? 'inventory'
      : /(receiv|delivery|incoming|స్వీక)/.test(lower)
      ? 'receiving'
      : /(dispatch)/.test(lower)
      ? 'orders'
      : 'home';
    return { role: 'centre', tab, label: `Collection Hub (${tab})` };
  }

  // 6. Admin Steps
  if (/(admin|analytics|value chain|user management|verify user|అడ్మిన్|विश्लेषण)/.test(lower)) {
    const tab = /(user|verify|యూజర్)/.test(lower)
      ? 'users'
      : /(value|chain|report)/.test(lower)
      ? 'reports'
      : /(crop)/.test(lower)
      ? 'crops'
      : /(order)/.test(lower)
      ? 'orders'
      : 'overview';
    return { role: 'admin', tab, label: `Admin (${tab})` };
  }

  // 7. Farmer & Shared Tabs
  if (/(my crop|crops|నా పంట|पంటలు|मेरी फसल)/.test(lower) && !/(sell|అమ్మ|बेच|kg|కిలో|किलो)/.test(lower)) {
    return { role: 'farmer', tab: 'crops', label: 'My Crops' };
  }
  if (/(order|track|delivery|rate|feedback|ఆర్డర్|ऑर्डर|ஆர்டர்)/.test(lower)) {
    const targetRole = /(track|rate|feedback|receive|my order)/.test(lower) && currentContext.role === 'buyer'
      ? 'buyer'
      : currentContext.role === 'buyer'
      ? 'buyer'
      : 'farmer';
    return { role: targetRole, tab: 'orders', label: 'Orders & Tracking' };
  }
  if (/(profile|account|ప్రొఫైల్|प्रोफाइल)/.test(lower)) {
    return { tab: 'profile', label: 'Profile' };
  }
  if (/(farmer dashboard|farmer home|farmer|హోమ్|होम)/.test(lower) && /(open|go|show|switch|take|navigate|చూప|తెర|खोल|திற|ತೆರೆ)/.test(lower)) {
    return { role: 'farmer', tab: 'home', label: 'Farmer Dashboard' };
  }

  return null;
}

function buildRegeneratedReply({ langCode, intent, crop, quantity, price, location, navTarget, sensitiveAction }) {
  if (sensitiveAction) {
    if (langCode === 'te') return `ఇది సున్నితమైన చర్య (${sensitiveAction}). కొనసాగడానికి దయచేసి నిర్ధారించండి.`;
    if (langCode === 'hi') return `यह एक संवेदनशील कार्य है (${sensitiveAction})। कृपया आगे बढ़ने की पुष्टि करें।`;
    return `This is a sensitive action (${sensitiveAction}). Please confirm before I proceed.`;
  }

  if (intent === 'navigate' && navTarget) {
    if (langCode === 'te') return `సరే, ${navTarget.label} దశకు వెళ్తున్నాను.`;
    if (langCode === 'hi') return `ठीक है, मैं ${navTarget.label} पर जा रहा हूँ।`;
    if (langCode === 'ta') return `சரி, ${navTarget.label} பகுதிக்குச் செல்கிறேன்.`;
    if (langCode === 'kn') return `ಸರಿ, ${navTarget.label} ಹಂತಕ್ಕೆ ಹೋಗುತ್ತಿದ್ದೇನೆ.`;
    return `Navigating now to ${navTarget.label}.`;
  }

  if (intent === 'buy_crop') {
    if (langCode === 'te') {
      return `${location} దగ్గర ${quantity} కిలోల ${crop.teName} కోసం సరఫరాదారులను AI ద్వారా వెతుకుతున్నాను.`;
    }
    if (langCode === 'hi') {
      return `${location} के पास ${quantity} किलो ${crop.name} के लिए किसानों की सप्लाई खोज रहा हूँ।`;
    }
    return `Finding matched farmers for ${quantity.toLocaleString()} kg of ${crop.name} near ${location}.`;
  }

  if (langCode === 'te') {
    return `${quantity} కిలోల ${crop.teName} కిలో ${price} రూపాయలకు ${location} వద్ద గుర్తించబడింది. నిర్ధారించడానికి Confirm నొక్కండి.`;
  }
  if (langCode === 'hi') {
    return `${location} में ${quantity} किलो ${crop.name}, ₹${price} प्रति किलो की दर से पहचाना गया है।`;
  }
  return `Detected ${quantity.toLocaleString()} kg of ${crop.name} at ₹${price}/kg in ${location}. Please review and confirm.`;
}

export function analyzeMultilingualTurn({ transcript = '', mode = 'farmer', currentContext = {} }) {
  const detectedLanguage = detectLanguageProfile(transcript);
  const lower = transcript.toLowerCase();

  // Security & Governance Gate check for sensitive actions (Diagram 1)
  if (/(delete|remove|reset|clear all|cancel order|తొలగించు|रीसेट|हटाएं)/.test(lower)) {
    const actionName = lower.includes('reset') ? 'reset_demo_data' : 'delete_record';
    return {
      detectedLanguage,
      intent: 'sensitive_action',
      confidence: 0.97,
      requiresConfirmation: true,
      sensitiveAction: actionName,
      navigationTarget: null,
      extracted: null,
      regeneratedReply: buildRegeneratedReply({
        langCode: detectedLanguage.code,
        sensitiveAction: actionName,
      }),
    };
  }

  const navTarget = detectNavigationTarget(transcript, currentContext);
  if (navTarget) {
    return {
      detectedLanguage,
      intent: 'navigate',
      confidence: 0.96,
      requiresConfirmation: false,
      navigationTarget: navTarget,
      extracted: null,
      regeneratedReply: buildRegeneratedReply({
        langCode: detectedLanguage.code,
        intent: 'navigate',
        navTarget,
      }),
    };
  }

  const matchedCrop = matchCropFromText(transcript);
  const nums = (transcript.match(/\d+/g) || []).map(Number);
  const location = /(guntur|గుంటూరు|गुंटूर)/.test(lower)
    ? 'Guntur'
    : /(tenali|తెనాలి)/.test(lower)
    ? 'Tenali'
    : 'Vijayawada';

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
      requiresConfirmation: true,
      navigationTarget: { role: 'buyer', tab: 'search', flowStep: 'matching', label: 'AI Crop Matching' },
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
    requiresConfirmation: true,
    navigationTarget: { role: 'farmer', tab: 'crops', label: 'My Crops' },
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
