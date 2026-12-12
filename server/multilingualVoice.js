import { CROP_CATALOG } from './seedData.js';
import {
  LOCALIZED_TEMPLATES,
  MULTILINGUAL_CROP_LEXICON,
  PRETRAINED_LANGUAGE_PROFILES,
} from './multilingualTraining.js';

export function detectLanguageProfile(text = '') {
  // Marathi shares Devanagari with Hindi; check distinctive Marathi keywords first
  if (/[\u0900-\u097F]/.test(text)) {
    if (/(माझी|आहे|दाखवा|पिके|शेतकरी|येथे|पाहिजे|विक्री)/.test(text)) {
      return PRETRAINED_LANGUAGE_PROFILES.mr;
    }
    return PRETRAINED_LANGUAGE_PROFILES.hi;
  }
  for (const [code, prof] of Object.entries(PRETRAINED_LANGUAGE_PROFILES)) {
    if (code !== 'en' && code !== 'hi' && code !== 'mr' && prof.range?.test(text)) {
      return prof;
    }
  }
  return PRETRAINED_LANGUAGE_PROFILES.en;
}

function matchCropFromText(text = '') {
  for (const entry of MULTILINGUAL_CROP_LEXICON) {
    if (entry.patterns.test(text)) {
      return CROP_CATALOG.find((c) => c.id === entry.cropId) || CROP_CATALOG[0];
    }
  }
  return CROP_CATALOG[0];
}

function resolveRelativeStep(direction, ctx = {}) {
  const { stage = 'splash', role = 'farmer', buyerTab = 'home', buyerFlowStep = 'browse', farmerTab = 'home' } = ctx;

  const onboardingOrder = ['splash', 'language', 'login', 'otp', 'role', 'app'];
  if (stage !== 'app') {
    const idx = onboardingOrder.indexOf(stage);
    const nextIdx = direction === 'next' ? Math.min(onboardingOrder.length - 1, idx + 1) : Math.max(0, idx - 1);
    const targetStage = onboardingOrder[nextIdx];
    return { stage: targetStage, label: `Step: ${targetStage.toUpperCase()}` };
  }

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
      }
      if (idx > 0) {
        const prev = steps[idx - 1];
        return { role: 'buyer', tab: 'search', flowStep: prev, label: `Buyer Step: ${prev}` };
      }
      return { role: 'buyer', tab: 'home', label: 'Buyer Dashboard' };
    }
    if (buyerTab === 'orders' && direction === 'prev') {
      return { role: 'buyer', tab: 'search', flowStep: 'place-order', label: 'Place Order' };
    }
  }

  const farmerSeq = ['home', 'crops', 'voice', 'orders', 'profile'];
  const fIdx = farmerSeq.indexOf(farmerTab);
  const nextF = direction === 'next' ? Math.min(farmerSeq.length - 1, fIdx + 1) : Math.max(0, fIdx - 1);
  return { role: 'farmer', tab: farmerSeq[nextF], label: `Farmer: ${farmerSeq[nextF]}` };
}

export function detectNavigationTarget(text = '', currentContext = {}) {
  const lower = text.toLowerCase();

  // 1. Relative Step Navigation across 12 languages
  if (
    /(next step|next page|move forward|go next|aage|munduku|తదుపరి|ముందుకు|अगला कदम|आगे|அடுத்த|ಮುಂದಿನ|पुढील|അടുത്ത|পরবর্তী|આગળ|ਅਗਲਾ|ଆଗକୁ|اگلا)/.test(
      lower
    )
  ) {
    return resolveRelativeStep('next', currentContext);
  }
  if (
    /(previous step|go back|back step|prev step|piche|venakki|వెనక్కి|पिछला|पीछे|முந்தைய|ಹಿಂದಿನ|मागील|മുമ്പത്തെ|আগের|પાછળ|ਪਿਛਲਾ|ପଛକୁ|پچھلا)/.test(
      lower
    )
  ) {
    return resolveRelativeStep('prev', currentContext);
  }

  // 2. View Modes
  if (/(mobile app view|phone mode|mobile frame|phone preview|మొబైల్ వ్యూ)/.test(lower)) {
    return { viewMode: 'mobile-frame', label: 'Mobile App Preview' };
  }
  if (/(web view|website mode|desktop mode|వెబ్ వ్యూ)/.test(lower)) {
    return { viewMode: 'responsive', label: 'Responsive Website View' };
  }
  if (/(translate|translator|translation page|అనువాదం|अनुवाद|மொழிபெயர்|ಅನುವಾದ|भाषांतर|অনুবাদ|અનુવાદ)/.test(lower)) {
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

  // 4. Buyer Steps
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
  if (/(collection|hub|warehouse|cc001|inventory|receiving|కలెక్షన్|నిల్వ|गोदाम|கிடங்கு)/.test(lower)) {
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
  if (
    /(my crop|crops|నా పంట|పంటలు|मेरी फसल|माझी पिके|पयिर|பயிர்|ಬೆಳೆ|फसल)/.test(lower) &&
    !/(sell|అమ్మ|बेच|विक्री|விற்க|kg|కిలో|किलो|கிலோ)/.test(lower)
  ) {
    return { role: 'farmer', tab: 'crops', label: 'My Crops' };
  }
  if (/(order|track|delivery|rate|feedback|ఆర్డర్|ऑर्डर|ஆர்டர்|आर्डर)/.test(lower)) {
    const targetRole = currentContext.role === 'buyer' ? 'buyer' : 'farmer';
    return { role: targetRole, tab: 'orders', label: 'Orders & Tracking' };
  }
  if (/(profile|account|ప్రొఫైల్|प्रोफाइल)/.test(lower)) {
    return { tab: 'profile', label: 'Profile' };
  }
  if (/(farmer dashboard|farmer home|farmer|హోమ్|होम)/.test(lower) && /(open|go|show|switch|take|navigate|చూప|తెర|खोल|दाखवा|திற|ತೆರೆ)/.test(lower)) {
    return { role: 'farmer', tab: 'home', label: 'Farmer Dashboard' };
  }

  return null;
}

function buildRegeneratedReply({ langCode, intent, crop, quantity, price, location, navTarget, sensitiveAction }) {
  const code = PRETRAINED_LANGUAGE_PROFILES[langCode] ? langCode : 'en';
  if (sensitiveAction) {
    return (LOCALIZED_TEMPLATES.sensitive[code] || LOCALIZED_TEMPLATES.sensitive.en)(sensitiveAction);
  }
  if (intent === 'navigate' && navTarget) {
    return (LOCALIZED_TEMPLATES.navigate[code] || LOCALIZED_TEMPLATES.navigate.en)(navTarget.label);
  }
  if (intent === 'buy_crop') {
    return (LOCALIZED_TEMPLATES.buy[code] || LOCALIZED_TEMPLATES.buy.en)(quantity, crop, location);
  }
  return (LOCALIZED_TEMPLATES.sell[code] || LOCALIZED_TEMPLATES.sell.en)(quantity, crop, price, location);
}

export function analyzeMultilingualTurn({ transcript = '', mode = 'farmer', currentContext = {} }) {
  const detectedLanguage = detectLanguageProfile(transcript);
  const lower = transcript.trim().toLowerCase();

  // 0a. Voice Confirmation ("Yes", "Confirm", "Upload", "అవును", "हाँ") for pending chatbot requests
  if (
    /^(yes|yeah|yep|confirm|ok|okay|sure|proceed|approve|upload|do it|go ahead|అవును|సరే|నిర్ధారించు|हाँ|जी|कन्फर्म|ठीक है|ஆம்|சரி|ಹೌದು)[.!?\s]*$/i.test(
      lower
    ) ||
    /(yes.*confirm|confirm.*upload|go with that|upload.*portal)/.test(lower)
  ) {
    return {
      detectedLanguage,
      intent: 'confirm_pending',
      confidence: 0.99,
      requiresConfirmation: false,
      navigationTarget: null,
      extracted: null,
      regeneratedReply:
        detectedLanguage.code === 'te'
          ? 'అవును, నిర్ధారించబడింది! పోర్టల్‌లో అప్‌లోడ్ చేస్తున్నాను.'
          : detectedLanguage.code === 'hi'
          ? 'ठीक है, पुष्टि हो गई! मैं इसे वेबसाइट पोर्टल पर अपलोड कर रहा हूँ।'
          : 'Confirmed! Uploading your request to the Panta Setu portal now.',
    };
  }

  // 0b. Voice Cancellation ("No", "Cancel", "వద్దు", "नहीं")
  if (/^(no|nope|cancel|stop|never mind|వద్దు|రద్దు|नहीं|बंद करो|வேண்டாம்|ಬೇಡ)[.!?\s]*$/i.test(lower)) {
    return {
      detectedLanguage,
      intent: 'cancel_pending',
      confidence: 0.98,
      requiresConfirmation: false,
      navigationTarget: null,
      extracted: null,
      regeneratedReply:
        detectedLanguage.code === 'te'
          ? 'సరే, ఈ అభ్యర్థనను రద్దు చేశాను.'
          : detectedLanguage.code === 'hi'
          ? 'ठीक है, मैंने यह अनुरोध रद्द कर दिया है।'
          : 'Okay, I have cancelled that request.',
    };
  }

  // 0c. Live App Status / Actual Products Query ("show products", "what is happening", "available tomatoes")
  if (
    /(actual product|available product|show product|list product|what.*happening|app status|market price|check price|price|rate|available crop|show tomato|show onion|పంటలు చూపించు|ధర|ఉत्पाद दिखाओ|बाजार भाव)/.test(
      lower
    ) &&
    !/(sell|అమ్మ|बेच|विक्री|buy|need \d|ఖరీదు|కొన|చాహియే)/.test(lower)
  ) {
    const matchedCrop = matchCropFromText(transcript);
    return {
      detectedLanguage,
      intent: 'show_products',
      confidence: 0.96,
      requiresConfirmation: false,
      navigationTarget: null,
      extracted: { cropId: matchedCrop.id, cropName: matchedCrop.name },
      regeneratedReply:
        detectedLanguage.code === 'te'
          ? 'ప్రస్తుతం యాప్‌లో అందుబాటులో ఉన్న తాజా పంటలు మరియు మార్కెట్ వివరాలను చూపిస్తున్నాను.'
          : detectedLanguage.code === 'hi'
          ? 'यहाँ ऐप में अभी उपलब्ध ताज़ा फसलें और लाइव मार्केट स्थिति है।'
          : 'Here are the actual products and live activity happening right now in Panta Setu.',
    };
  }

  // Security & Governance Gate
  if (/(delete|remove|reset|clear all|cancel order|తొలగించు|रीसेट|हटाएं|நீக்கு|ಅಳಿಸು)/.test(lower)) {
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
  // Normalize Bengali/Devanagari/Telugu/Gurmukhi digits if present, plus ASCII digits
  const normalizedDigits = transcript.replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6))
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966))
    .replace(/[౦-౯]/g, (d) => String(d.charCodeAt(0) - 0x0c66))
    .replace(/[੦-੯]/g, (d) => String(d.charCodeAt(0) - 0x0a66));

  const nums = (normalizedDigits.match(/\d+/g) || []).map(Number);
  const location = /(guntur|గుంటూరు|गुंटूर|குண்டூர்)/.test(lower)
    ? 'Guntur'
    : /(tenali|తెనాలి)/.test(lower)
    ? 'Tenali'
    : 'Vijayawada';

  const isSellExplicit = /(sell|అమ్మ|బేచ|बेच|विक्री|விற்க|ಮಾರ|വിൽക്ക|বিক্রি|વેચ|ਵੇਚ|بیچ)/.test(lower);
  const isBuyIntent =
    !isSellExplicit &&
    (mode === 'buyer' ||
      /(need|buy|want to buy|require|కావాలి|కొన|चाहिए|खरीद|வேண்டும்|ಬೇಕು|पाहिजे|വേണം|চাই|જોઈએ|ਚਾਹੀਦਾ|चाहिये)/.test(
        lower
      ));

  if (isBuyIntent) {
    let quantityKg = nums[0] || 2000;
    if (/(tonne|ton|టన్ను|टन|டன்|ಟನ್)/.test(lower)) {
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
      confidence: 0.96,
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
