/**
 * Minimal, privacy-first local persistence.
 * NEVER stores raw audio or call transcripts.
 * Keeps only user preferences, Trusted Circle, Family Codeword,
 * number-check metadata/blocklist/allowlist, and genuine user activity counters.
 */

const KEYS = {
  PREFS: 'holdon_prefs_v2',
  CODEWORD: 'holdon_family_codeword_v1',
  CONTACTS: 'holdon_trusted_contacts_v2',
  BLOCKLIST: 'holdon_blocklist_v2',
  ALLOWLIST: 'holdon_allowlist_v2',
  REPORTS: 'holdon_user_reports_v2',
  CORRECTIONS: 'holdon_user_corrections_v2',
  NUMBER_HISTORY: 'holdon_number_history_v2',
  STATS: 'holdon_user_stats_v2',
};

export const DEFAULT_PREFS = {
  uiLang: 'en',
  speechLang: 'en-IN',
  elderlyMode: false,
  autoTakeover: true,
  optionalAiEnabled: false,
  retainNumberHistory: true,
  shareFamilySummary: false,
};

export const DEFAULT_STATS = {
  callsChecked: 0,
  suspiciousCallers: 0,
  highRiskConversations: 0,
  messagesAnalysed: 0,
  linksChecked: 0,
  interventionsTriggered: 0,
  bestPracticeScore: null,
  recentActivity: [],
};

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJson(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadPrefs() {
  return { ...DEFAULT_PREFS, ...readJson(KEYS.PREFS, {}) };
}
export function savePrefs(prefs) {
  writeJson(KEYS.PREFS, prefs);
}

export function loadFamilyCodeword() {
  try {
    return localStorage.getItem(KEYS.CODEWORD) || '';
  } catch {
    return '';
  }
}
export function saveFamilyCodeword(word) {
  try {
    if (!word) localStorage.removeItem(KEYS.CODEWORD);
    else localStorage.setItem(KEYS.CODEWORD, word);
  } catch {
    // Ignore
  }
}

export function loadTrustedContacts() {
  const list = readJson(KEYS.CONTACTS, []);
  return Array.isArray(list) ? list : [];
}
export function saveTrustedContacts(list) {
  writeJson(KEYS.CONTACTS, list);
}

export function loadBlocklist() {
  const list = readJson(KEYS.BLOCKLIST, []);
  return Array.isArray(list) ? list : [];
}
export function saveBlocklist(list) {
  writeJson(KEYS.BLOCKLIST, list);
}

export function loadAllowlist() {
  const list = readJson(KEYS.ALLOWLIST, []);
  return Array.isArray(list) ? list : [];
}
export function saveAllowlist(list) {
  writeJson(KEYS.ALLOWLIST, list);
}

export function loadUserReports() {
  const list = readJson(KEYS.REPORTS, []);
  return Array.isArray(list) ? list : [];
}
export function saveUserReports(list) {
  writeJson(KEYS.REPORTS, list);
}

export function loadUserCorrections() {
  const obj = readJson(KEYS.CORRECTIONS, {});
  return obj && typeof obj === 'object' ? obj : {};
}
export function saveUserCorrections(obj) {
  writeJson(KEYS.CORRECTIONS, obj);
}

export function loadNumberHistory() {
  const list = readJson(KEYS.NUMBER_HISTORY, []);
  return Array.isArray(list) ? list : [];
}
export function saveNumberHistory(list) {
  writeJson(KEYS.NUMBER_HISTORY, list.slice(0, 30));
}

export function loadActivityStats() {
  return { ...DEFAULT_STATS, ...readJson(KEYS.STATS, {}) };
}
export function saveActivityStats(stats) {
  writeJson(KEYS.STATS, stats);
}

export function clearAllStoredData() {
  Object.values(KEYS).forEach((k) => {
    try {
      localStorage.removeItem(k);
    } catch {
      // Ignore
    }
  });
}
