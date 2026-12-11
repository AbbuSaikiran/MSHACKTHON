// Pre-trained Multilingual System Knowledge Base, Few-Shot Grounding & Regional Dictionaries
// Covers 12 Indian & Global Language Profiles (native scripts + Romanized transliterations)

export const PRETRAINED_LANGUAGE_PROFILES = {
  en: { code: 'en', bcp47: 'en-IN', name: 'English', native: 'English' },
  te: { code: 'te', bcp47: 'te-IN', name: 'Telugu', native: 'తెలుగు', range: /[\u0C00-\u0C7F]/ },
  hi: { code: 'hi', bcp47: 'hi-IN', name: 'Hindi', native: 'हिन्दी', range: /[\u0900-\u097F]/ },
  ta: { code: 'ta', bcp47: 'ta-IN', name: 'Tamil', native: 'தமிழ்', range: /[\u0B80-\u0BFF]/ },
  kn: { code: 'kn', bcp47: 'kn-IN', name: 'Kannada', native: 'ಕನ್ನಡ', range: /[\u0C80-\u0CFF]/ },
  mr: { code: 'mr', bcp47: 'mr-IN', name: 'Marathi', native: 'मराठी', range: /[\u0900-\u097F]/ },
  ml: { code: 'ml', bcp47: 'ml-IN', name: 'Malayalam', native: 'മലയാളം', range: /[\u0D00-\u0D7F]/ },
  bn: { code: 'bn', bcp47: 'bn-IN', name: 'Bengali', native: 'বাংলা', range: /[\u0980-\u09FF]/ },
  gu: { code: 'gu', bcp47: 'gu-IN', name: 'Gujarati', native: 'ગુજરાતી', range: /[\u0A80-\u0AFF]/ },
  pa: { code: 'pa', bcp47: 'pa-IN', name: 'Punjabi', native: 'ਪੰਜਾਬੀ', range: /[\u0A00-\u0A7F]/ },
  or: { code: 'or', bcp47: 'or-IN', name: 'Odia', native: 'ଓଡ଼ିଆ', range: /[\u0B00-\u0B7F]/ },
  ur: { code: 'ur', bcp47: 'ur-IN', name: 'Urdu', native: 'اردو', range: /[\u0600-\u06FF]/ },
};

// Multilingual crop vocabulary (Native scripts + Romanized Hinglish/Tenglish/Tanglish)
export const MULTILINGUAL_CROP_LEXICON = [
  {
    cropId: 'tomato',
    patterns: /(tomato|tamatar|tamato|టమోటా|టమాట|टमाटर|தக்காளி|ಟೊಮ್ಯಾಟೊ|തക്കാളി|টমেটো|ટામેટા|ટમેટા|ਟਮਾਟਰ|ଟମାଟୋ|ٹماٹر)/i,
  },
  {
    cropId: 'onion',
    patterns: /(onion|pyaj|pyaaz|ullipaya|ulli|kanda|ఉల్లి|प्याज|कांदा|வெங்காயம்|ಈರುಳ್ಳಿ|സവാള|ഉള്ളി|পেঁয়াজ|ડુંગળી|ਪਿਆਜ਼|ପିଆଜ|پیاز)/i,
  },
  {
    cropId: 'potato',
    patterns: /(potato|aloo|alu|bangaladumpa|batata|బంగాళా|आलू|बटाटा|உருளை|ಆಲೂ|ഉരുളക്കിഴങ്ങ്|আলু|બટાકા|ਆਲੂ|ଆଳୁ|آلو)/i,
  },
  {
    cropId: 'chilli',
    patterns: /(chilli|chili|mirchi|mirapa|mirch|మిరప|मिर्च|मिरची|மிளகாய்|ಮೆಣಸು|മുളക്|মরিচ|લંકા|ਮਿਰਚ|ଲଙ୍କା|مرچ)/i,
  },
  {
    cropId: 'mango',
    patterns: /(mango|\baam\b|mamidi|మామిడి|(?<!\S)आम(?!\S)|आंबा|மாம்பழம்|ಮಾವು|മാങ്ങ|(?<!\S)আম(?!\S)|કેરી|ਅੰਬ|ଆମ୍ବ|(?<!\S)آم(?!\S))/i,
  },
  {
    cropId: 'paddy',
    patterns: /(rice|paddy|chawal|biyyam|vari|dhan|వరి|బియ్యం|चावल|धान|तांदूळ|அரிசி|ಅಕ್ಕಿ|അരി|চাল|ચોખા|ਚੌਲ|ଚାଉଳ|چاول)/i,
  },
  {
    cropId: 'turmeric',
    patterns: /(turmeric|haldi|pasupu|పసుపు|हल्दी|हळद|மஞ்சள்|ಅರಿಶಿನ|മഞ്ഞൾ|হলুদ|હળદર|ਹਲਦੀ|ହଳଦୀ|ہلدی)/i,
  },
  {
    cropId: 'redgram',
    patterns: /(gram|toor|kandulu|arhar|కందులు|तूर|अरहर|துவரம்|ತೊಗರಿ|തുവര|অড়হর|તુવેર|ਤੂਰ|ହରଡ଼|ارہر)/i,
  },
];

// Multilingual Few-Shot Training Examples injected into Gemini System Prompt
export const MULTILINGUAL_FEW_SHOT_EXAMPLES = [
  {
    lang: 'te',
    utterance: 'నాకు 500 కిలోల టమాటాలు కిలో 18 రూపాయలకు అమ్మాలి',
    expected: { intent: 'sell_crop', crop: 'Tomato', quantityKg: 500, pricePerKg: 18 },
  },
  {
    lang: 'hi',
    utterance: 'मुझे विजयवाड़ा में 400 किलो प्याज 22 रुपये प्रति किलो बेचने हैं',
    expected: { intent: 'sell_crop', crop: 'Onion', quantityKg: 400, pricePerKg: 22 },
  },
  {
    lang: 'ta',
    utterance: 'குண்டூரில் 250 கிலோ மிளகாய் கிலோ 60 ரூபாய்க்கு விற்க வேண்டும்',
    expected: { intent: 'sell_crop', crop: 'Red Chilli', quantityKg: 250, pricePerKg: 60 },
  },
  {
    lang: 'kn',
    utterance: 'ನನಗೆ ವಿಜಯವಾಡ ಹತ್ತಿರ 1000 ಕೆಜಿ ಆಲೂಗಡ್ಡೆ ಬೇಕು',
    expected: { intent: 'buy_crop', crop: 'Potato', quantityKg: 1000 },
  },
  {
    lang: 'mr',
    utterance: 'माझी पिके आणि ऑर्डर दाखवा',
    expected: { intent: 'navigate', target: 'farmer.crops' },
  },
  {
    lang: 'bn',
    utterance: 'আমি ৩০০ কেজি চাল ৩৬ টাকা দরে বিক্রি করতে চাই',
    expected: { intent: 'sell_crop', crop: 'Sona Masoori Rice', quantityKg: 300, pricePerKg: 36 },
  },
  {
    lang: 'gu',
    utterance: 'મને વિજયવાડા પાસે 500 કિલો ટામેટા જોઈએ છે',
    expected: { intent: 'buy_crop', crop: 'Tomato', quantityKg: 500 },
  },
  {
    lang: 'pa',
    utterance: 'ਮੈਂ 800 ਕਿਲੋ ਆਲੂ 17 ਰੁਪਏ ਪ੍ਰਤੀ ਕਿਲੋ ਵੇਚਣਾ ਚਾਹੁੰਦਾ ਹਾਂ',
    expected: { intent: 'sell_crop', crop: 'Potato', quantityKg: 800, pricePerKg: 17 },
  },
  {
    lang: 'ml',
    utterance: 'അടുത്ത ഘട്ടത്തിലേക്ക് പോകുക',
    expected: { intent: 'navigate', target: 'next_step' },
  },
];

export const LOCALIZED_TEMPLATES = {
  sensitive: {
    te: (act) => `ఇది సున్నితమైన చర్య (${act}). కొనసాగడానికి దయచేసి నిర్ధారించండి.`,
    hi: (act) => `यह एक संवेदनशील कार्य है (${act})। कृपया आगे बढ़ने की पुष्टि करें।`,
    ta: (act) => `இது முக்கியமான செயல் (${act}). தொடர உறுதிப்படுத்தவும்.`,
    kn: (act) => `ಇದು ಸೂಕ್ಷ್ಮ ಕ್ರಿಯೆಯಾಗಿದೆ (${act}). ಮುಂದುವರೆಯಲು ದಯವಿಟ್ಟು ದೃಢೀಕರಿಸಿ.`,
    mr: (act) => `ही संवेदनशील कृती आहे (${act}). कृपया पुढे जाण्यासाठी पुष्टी करा.`,
    ml: (act) => `ഇത് പ്രധാനപ്പെട്ട ഒരു നടപടിയാണ് (${act}). തുടരാൻ ദയവായി സ്ഥിരീകരിക്കുക.`,
    bn: (act) => `এটি একটি সংবেদনশীল কাজ (${act})। এগিয়ে যেতে অনুগ্রহ করে নিশ্চিত করুন।`,
    gu: (act) => `આ એક સંવેદનશીલ ક્રિયા છે (${act}). આગળ વધવા માટે કૃપા કરીને પુષ્ટિ કરો.`,
    pa: (act) => `ਇਹ ਇੱਕ ਸੰਵੇਦਨਸ਼ੀਲ ਕਾਰਵਾਈ ਹੈ (${act})। ਕਿਰਪਾ ਕਰਕੇ ਪੁਸ਼ਟੀ ਕਰੋ।`,
    or: (act) => `ଏହା ଏକ ସମ୍ବେଦନଶୀଳ କାର୍ଯ୍ୟ (${act})। ଦୟାକରି ନିଶ୍ଚିତ କରନ୍ତୁ।`,
    ur: (act) => `یہ ایک حساس عمل ہے (${act})۔ براہ کرم تصدیق کریں۔`,
    en: (act) => `This is a sensitive action (${act}). Please confirm before I proceed.`,
  },
  navigate: {
    te: (lbl) => `సరే, ${lbl} దశకు వెళ్తున్నాను.`,
    hi: (lbl) => `ठीक है, मैं ${lbl} पर जा रहा हूँ।`,
    ta: (lbl) => `சரி, ${lbl} பகுதிக்குச் செல்கிறேன்.`,
    kn: (lbl) => `ಸರಿ, ${lbl} ಹಂತಕ್ಕೆ ಹೋಗುತ್ತಿದ್ದೇನೆ.`,
    mr: (lbl) => `ठीक आहे, मी ${lbl} स्क्रीनवर जात आहे.`,
    ml: (lbl) => `ശരി, ${lbl} പേജിലേക്ക് പോകുന്നു.`,
    bn: (lbl) => `ঠিক আছে, আমি ${lbl} স্ক্রিনে যাচ্ছি।`,
    gu: (lbl) => `બરાબર, હું ${lbl} પર જઈ રહ્યો છું.`,
    pa: (lbl) => `ਠੀਕ ਹੈ, ਮੈਂ ${lbl} 'ਤੇ ਜਾ ਰਿਹਾ ਹਾਂ।`,
    or: (lbl) => `ଠିକ୍ ଅଛି, ମୁଁ ${lbl} କୁ ଯାଉଛି।`,
    ur: (lbl) => `ٹھیک ہے، میں ${lbl} پر جا رہا ہوں۔`,
    en: (lbl) => `Navigating now to ${lbl}.`,
  },
  buy: {
    te: (qty, crop, loc) => `${loc} దగ్గర ${qty} కిలోల ${crop.teName} కోసం రైతుల సరఫరాను AI ద్వారా వెతుకుతున్నాను.`,
    hi: (qty, crop, loc) => `${loc} के पास ${qty} किलो ${crop.name} के लिए किसानों की सप्लाई खोज रहा हूँ।`,
    ta: (qty, crop, loc) => `${loc} அருகே ${qty} கிலோ ${crop.name} சப்ளையை AI மூலம் தேடுகிறேன்.`,
    kn: (qty, crop, loc) => `${loc} ಹತ್ತಿರ ${qty} ಕೆಜಿ ${crop.name} ಪೂರೈಕೆಯನ್ನು ಹುಡುಕುತ್ತಿದ್ದೇನೆ.`,
    mr: (qty, crop, loc) => `${loc} जवळ ${qty} किलो ${crop.name} साठी शेतकरी पुरवठा शोधत आहे.`,
    ml: (qty, crop, loc) => `${loc} സമീപം ${qty} കിലോ ${crop.name} ലഭ്യത തിരയുന്നു.`,
    bn: (qty, crop, loc) => `${loc}-এর কাছে ${qty} কেজি ${crop.name} এর জন্য কৃষকদের সরবরাহ খুঁজছি।`,
    gu: (qty, crop, loc) => `${loc} નજીક ${qty} કિલો ${crop.name} માટે ખેડૂત પુરવઠો શોધી રહ્યો છું.`,
    pa: (qty, crop, loc) => `${loc} ਨੇੜੇ ${qty} ਕਿਲੋ ${crop.name} ਲਈ ਕਿਸਾਨਾਂ ਦੀ ਸਪਲਾਈ ਲੱਭ ਰਿਹਾ ਹਾਂ।`,
    or: (qty, crop, loc) => `${loc} ନିକଟରେ ${qty} କେଜି ${crop.name} ପାଇଁ ଯୋଗାଣ ଖୋଜୁଛି।`,
    ur: (qty, crop, loc) => `${loc} کے قریب ${qty} کلو ${crop.name} کے لیے کسانوں کی سپلائی تلاش کر رہا ہوں۔`,
    en: (qty, crop, loc) => `Finding matched farmers for ${qty.toLocaleString()} kg of ${crop.name} near ${loc}.`,
  },
  sell: {
    te: (qty, crop, price, loc) => `${qty} కిలోల ${crop.teName} కిలో ₹${price} ధరతో ${loc} వద్ద గుర్తించబడింది. నిర్ధారించడానికి Confirm నొక్కండి.`,
    hi: (qty, crop, price, loc) => `${loc} में ${qty} किलो ${crop.name}, ₹${price} प्रति किलो की दर से पहचाना गया है।`,
    ta: (qty, crop, price, loc) => `${loc} பகுதியில் ${qty} கிலோ ${crop.name}, கிலோ ₹${price} என கண்டறியப்பட்டது.`,
    kn: (qty, crop, price, loc) => `${loc} ನಲ್ಲಿ ${qty} ಕೆಜಿ ${crop.name}, ಕೆಜಿಗೆ ₹${price} ಎಂದು ಗುರುತಿಸಲಾಗಿದೆ.`,
    mr: (qty, crop, price, loc) => `${loc} येथे ${qty} किलो ${crop.name}, ₹${price} प्रति किलो दराने ओळखले आहे.`,
    ml: (qty, crop, price, loc) => `${loc} എന്ന സ്ഥലത്ത് ${qty} കിലോ ${crop.name} കിലോയ്ക്ക് ₹${price} നിരക്കിൽ രേഖപ്പെടുത്തി.`,
    bn: (qty, crop, price, loc) => `${loc}-এ ${qty} কেজি ${crop.name}, প্রতি কেজি ₹${price} দরে শনাক্ত করা হয়েছে।`,
    gu: (qty, crop, price, loc) => `${loc} ખાતે ${qty} કિલો ${crop.name}, પ્રતિ કિલો ₹${price} ના દરે નોંધાયું છે.`,
    pa: (qty, crop, price, loc) => `${loc} ਵਿੱਚ ${qty} ਕਿਲੋ ${crop.name}, ₹${price} ਪ੍ਰਤੀ ਕਿਲੋ ਦੇ ਹਿਸਾਬ ਨਾਲ ਪਛਾਣਿਆ ਗਿਆ ਹੈ।`,
    or: (qty, crop, price, loc) => `${loc} ଠାରେ ${qty} କେଜି ${crop.name} କିଲୋ ₹${price} ଦରରେ ଚିହ୍ନଟ ହୋଇଛି।`,
    ur: (qty, crop, price, loc) => `${loc} میں ${qty} کلو ${crop.name}، ₹${price} فی کلو کے حساب سے شناخت ہو گئی ہے۔`,
    en: (qty, crop, price, loc) => `Detected ${qty.toLocaleString()} kg of ${crop.name} at ₹${price}/kg in ${loc}. Please review and confirm.`,
  },
};

export function buildPretrainedGeminiSystemPrompt(mode = 'farmer', currentContext = {}) {
  const examplesStr = MULTILINGUAL_FEW_SHOT_EXAMPLES.map(
    (ex) => `- [${ex.lang}] "${ex.utterance}" -> ${JSON.stringify(ex.expected)}`
  ).join('\n');

  return `You are Panta Setu Pre-Trained Multilingual Voice & Navigation AI.
You are grounded across ALL major Indian and global languages: Telugu (te), Hindi (hi), Tamil (ta), Kannada (kn), Marathi (mr), Malayalam (ml), Bengali (bn), Gujarati (gu), Punjabi (pa), Odia (or), Urdu (ur), English (en), plus code-mixed speech (Tenglish, Hinglish, Tanglish).

Active Role/Mode: ${mode}
Current UI Context: ${JSON.stringify(currentContext)}

Supported Crops: Tomato, Onion, Potato, Red Chilli, Banganapalli Mango, Sona Masoori Rice, Turmeric Finger, Red Gram.
Supported Navigation Targets:
- stage: "splash" | "language" | "login" | "otp" | "role"
- viewMode: "responsive" | "mobile-frame" | "screens" | "translate"
- role + tab:
  * farmer: "home" | "crops" | "voice" | "orders" | "profile"
  * buyer: "home" | "search" (flowStep: "browse"|"confirm-req"|"matching"|"place-order") | "voice" | "orders" | "profile"
  * centre: "home" | "receiving" | "inventory" | "orders"
  * admin: "overview" | "users" | "crops" | "orders" | "reports"

Few-Shot Multilingual Grounding Examples:
${examplesStr}

Rules:
1. Detect the exact spoken language automatically.
2. Always respond in the SAME language as the user in 1 short, clear, farmer-friendly sentence.
3. Mark destructive actions (delete, reset, cancel) with requiresConfirmation: true.
4. For step navigation ("next step", "previous step", "open orders", "open translate", etc.), return requiresConfirmation: false with the exact navigationTarget.`;
}
