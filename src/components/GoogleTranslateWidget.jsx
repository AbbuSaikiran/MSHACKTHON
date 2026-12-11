import React, { useEffect } from 'react';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', badge: 'EN', name: 'English', native: 'English' },
  { code: 'te', badge: 'తె', name: 'Telugu', native: 'తెలుగు' },
  { code: 'hi', badge: 'हि', name: 'Hindi', native: 'हिन्दी' },
  { code: 'ta', badge: 'த', name: 'Tamil', native: 'தமிழ்' },
  { code: 'kn', badge: 'ಕ', name: 'Kannada', native: 'ಕನ್ನಡ' },
  { code: 'mr', badge: 'म', name: 'Marathi', native: 'मराठी' },
  { code: 'ml', badge: 'മ', name: 'Malayalam', native: 'മലയാളം' },
  { code: 'bn', badge: 'বা', name: 'Bengali', native: 'বাংলা' },
  { code: 'gu', badge: 'ગુ', name: 'Gujarati', native: 'ગુજરાતી' },
  { code: 'pa', badge: 'ਪੰ', name: 'Punjabi', native: 'ਪੰਜਾਬੀ' },
];

export function triggerGoogleTranslate(langCode) {
  try {
    const cookieVal = langCode === 'en' ? '/en/en' : `/en/${langCode}`;
    document.cookie = `googtrans=${cookieVal}; path=/`;
    if (window.location.hostname && window.location.hostname !== 'localhost') {
      document.cookie = `googtrans=${cookieVal}; domain=.${window.location.hostname}; path=/`;
    }

    const combo = document.querySelector('.goog-te-combo');
    if (combo) {
      combo.value = langCode;
      combo.dispatchEvent(new Event('change'));
      return true;
    }
  } catch {
    // ignore if third-party script blocked
  }
  return false;
}

export function GoogleTranslateWidget({ className = '' }) {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    window.googleTranslateElementInit = () => {
      if (window.google?.translate?.TranslateElement) {
        const container = document.getElementById('google_translate_element');
        if (container && container.childElementCount === 0) {
          new window.google.translate.TranslateElement(
            {
              pageLanguage: 'en',
              includedLanguages: 'en,te,hi,ta,kn,mr,ml,bn,gu,pa,or,ur',
              autoDisplay: false,
            },
            'google_translate_element'
          );
        }
      }
    };

    const scriptId = 'google-translate-script';
    if (!document.getElementById(scriptId)) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
      script.async = true;
      document.body.appendChild(script);
    } else if (window.google?.translate?.TranslateElement) {
      window.googleTranslateElementInit();
    }
  }, []);

  return (
    <div className={`gt-wrapper ${className}`}>
      <div id="google_translate_element" />
    </div>
  );
}
