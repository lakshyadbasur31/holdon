/**
 * HoldOn Live — Native Android Bridge Adapter
 * Bridges React UI to Kotlin Android APIs when running inside the Android APK
 * (`window.HoldOnNative`), and cleanly falls back to browser APIs on Web.
 */

function getBridge() {
  if (typeof window !== 'undefined' && window.HoldOnNative) {
    return window.HoldOnNative;
  }
  return null;
}

export function isAndroidNative() {
  return Boolean(getBridge());
}

export function getNativeCapabilities() {
  const bridge = getBridge();
  if (!bridge) {
    return {
      isAndroid: false,
      callScreeningSupported: false,
      callScreeningRoleHeld: false,
      contactsPermission: 'browser-unavailable',
      micPermission: 'browser-prompt',
      notificationsPermission: 'browser-prompt',
      speechRecognizerAvailable: Boolean(
        typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)
      ),
    };
  }
  try {
    return JSON.parse(bridge.getCapabilitiesJson());
  } catch {
    return { isAndroid: true, callScreeningSupported: true };
  }
}

export function requestCallScreeningRoleNative() {
  const bridge = getBridge();
  if (!bridge) return false;
  bridge.requestCallScreeningRole();
  return true;
}

export function requestNativePermissions() {
  const bridge = getBridge();
  if (!bridge) return false;
  bridge.requestCorePermissions();
  return true;
}

export function fetchAndroidContacts() {
  const bridge = getBridge();
  if (!bridge) return [];
  try {
    return JSON.parse(bridge.getContactsJson());
  } catch {
    return [];
  }
}

export function syncListsToAndroid({ blocklist, allowlist, reports, corrections }) {
  const bridge = getBridge();
  if (!bridge) return;
  try {
    bridge.syncCallerRulesJson(
      JSON.stringify({
        blocklist: blocklist || [],
        allowlist: allowlist || [],
        reports: reports || [],
        corrections: corrections || {},
      })
    );
  } catch {
    // Ignore sync error
  }
}

export function startNativeSpeechMonitoring(langCode = 'en-IN') {
  const bridge = getBridge();
  if (!bridge) return false;
  try {
    bridge.startSpeakerphoneMonitoring(langCode);
    return true;
  } catch {
    return false;
  }
}

export function stopNativeSpeechMonitoring() {
  const bridge = getBridge();
  if (!bridge) return false;
  try {
    bridge.stopSpeakerphoneMonitoring();
    return true;
  } catch {
    return false;
  }
}

export function simulateAndroidIncomingCall(phoneNumber) {
  const bridge = getBridge();
  if (!bridge) return false;
  try {
    bridge.simulateIncomingCall(phoneNumber);
    return true;
  } catch {
    return false;
  }
}

export function exportReceiptViaAndroidPrint(title) {
  const bridge = getBridge();
  if (!bridge) {
    window.print();
    return;
  }
  try {
    bridge.printCurrentPageAsPdf(title || 'HoldOn-Live-Receipt');
  } catch {
    window.print();
  }
}

export function dialPhoneNumber(number) {
  const bridge = getBridge();
  if (bridge) {
    try {
      bridge.dialNumber(number);
      return;
    } catch {
      // Fallback
    }
  }
  window.location.href = `tel:${number}`;
}

export function shareTextExternally(title, text) {
  const bridge = getBridge();
  if (bridge) {
    try {
      bridge.sharePlainText(title, text);
      return true;
    } catch {
      // Fallback
    }
  }
  if (navigator.share) {
    navigator.share({ title, text }).catch(() => {});
    return true;
  }
  return false;
}
