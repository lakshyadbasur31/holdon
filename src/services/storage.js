/**
 * LocalStorage wrapper for non-sensitive device-only items:
 * - Family Codeword (stored ONLY in localStorage on this device)
 * - Basic speech language preference
 * NEVER stores call text, audio, or receipts.
 */

const KEYS = {
  CODEWORD: 'holdon_family_codeword_v1',
  LANG: 'holdon_speech_lang_v1',
};

export function loadFamilyCodeword() {
  try {
    return localStorage.getItem(KEYS.CODEWORD) || '';
  } catch {
    return '';
  }
}

export function saveFamilyCodeword(word) {
  try {
    if (!word) {
      localStorage.removeItem(KEYS.CODEWORD);
    } else {
      localStorage.setItem(KEYS.CODEWORD, word);
    }
  } catch {
    // Ignore storage errors
  }
}

export function clearFamilyCodeword() {
  try {
    localStorage.removeItem(KEYS.CODEWORD);
  } catch {
    // Ignore
  }
}

export function loadSpeechLang() {
  try {
    return localStorage.getItem(KEYS.LANG) || 'en-IN';
  } catch {
    return 'en-IN';
  }
}

export function saveSpeechLang(lang) {
  try {
    localStorage.setItem(KEYS.LANG, lang);
  } catch {
    // Ignore
  }
}
