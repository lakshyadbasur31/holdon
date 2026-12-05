import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  analyzeConversation,
  PLAYBOOK_STAGES,
  sanitizeForAI,
  splitTextToSegments,
} from '../engine/detectionEngine';
import {
  CALLER_CLASSIFICATIONS,
  evaluateCallerReputation,
  normalizePhoneNumber,
} from '../engine/callerReputationEngine';
import {
  decideAgenticIntervention,
  INTERVENTION_LEVELS,
  SESSION_STATES,
} from '../engine/agenticDecisionEngine';
import { DEMO_CALL_UTTERANCES } from '../data/demoScenarios';
import { LANGUAGES } from '../data/localization';
import { checkBackendHealth, requestContextualAnalysis } from '../services/api';
import {
  clearAllStoredData,
  DEFAULT_PREFS,
  DEFAULT_STATS,
  loadActivityStats,
  loadAllowlist,
  loadBlocklist,
  loadFamilyCodeword,
  loadNumberHistory,
  loadPrefs,
  loadTrustedContacts,
  loadUserCorrections,
  loadUserReports,
  saveActivityStats,
  saveAllowlist,
  saveBlocklist,
  saveFamilyCodeword,
  saveNumberHistory,
  savePrefs,
  saveTrustedContacts,
  saveUserCorrections,
  saveUserReports,
} from '../services/storage';
import {
  fetchAndroidContacts,
  getNativeCapabilities,
  isAndroidNative,
  startNativeSpeechMonitoring,
  stopNativeSpeechMonitoring,
  syncListsToAndroid,
} from '../services/nativeBridge';

const HoldOnContext = createContext(null);

export const NAV_PAGES = {
  HOME: 'home',
  CALL_SHIELD: 'call-shield',
  MESSAGE_SHIELD: 'message-shield',
  LINK_SCANNER: 'link-scanner',
  TRUSTED_CIRCLE: 'trusted-circle',
  RECOVERY: 'recovery',
  PRACTICE_LAB: 'practice-lab',
  ACTIVITY: 'activity',
  PRIVACY_SETTINGS: 'privacy-settings',
};

function inferScamType(analysis) {
  const t = analysis.detected_tactics;
  if (t.authority?.detected && (t.isolation?.detected || t.secrecy?.detected) && (t.urgency?.detected || t.threats?.detected)) {
    return 'Digital Arrest / Authority Impersonation';
  }
  if (t.personal_data?.detected && t.authority?.detected) {
    return 'Fake Authority + OTP / Remote Access';
  }
  if (t.money?.detected || t.personal_data?.detected) {
    return 'Financial / Credential Harvesting Attempt';
  }
  if (t.authority?.detected || t.threats?.detected || t.urgency?.detected) {
    return 'Coercive Pressure Call';
  }
  if (analysis.evidence?.length > 0) {
    return 'Suspicious Conversation Signals';
  }
  return 'No Scam Indicators Observed';
}

export function HoldOnProvider({ children }) {
  const [activePage, setActivePage] = useState(NAV_PAGES.HOME);
  const [prefs, setPrefs] = useState(() => loadPrefs());

  const [sessionState, setSessionState] = useState(SESSION_STATES.IDLE);
  const [monitoringSource, setMonitoringSource] = useState('none'); // 'none' | 'mic' | 'demo' | 'text'

  // Incoming Call & Caller Intelligence (Score A)
  const [deviceContacts, setDeviceContacts] = useState([]);
  const [trustedContacts, setTrustedContacts] = useState(() => loadTrustedContacts());
  const [blocklist, setBlocklist] = useState(() => loadBlocklist());
  const [allowlist, setAllowlist] = useState(() => loadAllowlist());
  const [userReports, setUserReports] = useState(() => loadUserReports());
  const [userCorrections, setUserCorrections] = useState(() => loadUserCorrections());
  const [numberHistory, setNumberHistory] = useState(() => loadNumberHistory());
  const [activeCallerReport, setActiveCallerReport] = useState(null);

  // Conversation Monitoring (Score B)
  const [segments, setSegments] = useState([]);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [isPaused, setIsPaused] = useState(false);
  const [sessionStartedAt, setSessionStartedAt] = useState(null);
  const [pressurePeak, setPressurePeak] = useState(0);
  const [demoIndex, setDemoIndex] = useState(0);
  const [speechNotice, setSpeechNotice] = useState('');

  // Takeover
  const [takeoverOpen, setTakeoverOpen] = useState(false);
  const [takeoverDismissedForSession, setTakeoverDismissedForSession] = useState(false);

  // Better Scam Receipt (in-memory only)
  const [lastReceipt, setLastReceipt] = useState(null);
  const [receiptNotes, setReceiptNotes] = useState('');

  // Shared URL/Message handoff
  const [sharedMessageInput, setSharedMessageInput] = useState('');
  const [sharedUrlInput, setSharedUrlInput] = useState('');

  // Trusted Circle Codeword
  const [familyCodeword, setFamilyCodewordState] = useState(() => loadFamilyCodeword());

  // Genuine Activity Stats (never fabricated)
  const [activityStats, setActivityStats] = useState(() => loadActivityStats());

  // Native Android & Backend Status
  const [nativeCaps, setNativeCaps] = useState(() => getNativeCapabilities());
  const [backendStatus, setBackendStatus] = useState({ status: 'checking', geminiConfigured: false });
  const [aiNextMove, setAiNextMove] = useState('');

  const recognitionRef = useRef(null);
  const monitoringSourceRef = useRef('none');
  const isPausedRef = useRef(false);
  const prevAnalysisRef = useRef(null);
  const lastAiKeyRef = useRef('');
  const recordedHighRiskRef = useRef(false);
  const recordedTakeoverRef = useRef(false);

  useEffect(() => {
    monitoringSourceRef.current = monitoringSource;
  }, [monitoringSource]);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  const recordStatEvent = useCallback((updater, activityEntry = null) => {
    setActivityStats((prev) => {
      const next = updater(prev);
      if (activityEntry) {
        next.recentActivity = [
          { id: `act-${Date.now()}`, timestamp: new Date().toISOString(), ...activityEntry },
          ...(prev.recentActivity || []),
        ].slice(0, 20);
      }
      saveActivityStats(next);
      return next;
    });
  }, []);

  const combinedContacts = useMemo(() => {
    const merged = [...trustedContacts];
    for (const dc of deviceContacts) {
      if (!merged.some((m) => normalizePhoneNumber(m.phone) === normalizePhoneNumber(dc.phone))) {
        merged.push(dc);
      }
    }
    return merged;
  }, [trustedContacts, deviceContacts]);

  useEffect(() => {
    syncListsToAndroid({ blocklist, allowlist, reports: userReports, corrections: userCorrections });
  }, [blocklist, allowlist, userReports, userCorrections]);

  useEffect(() => {
    checkBackendHealth().then(setBackendStatus);
    const caps = getNativeCapabilities();
    setNativeCaps(caps);
    if (caps.isAndroid && caps.contactsPermission === 'granted') {
      setDeviceContacts(fetchAndroidContacts());
    }
  }, []);

  const refreshNativeStatus = useCallback(() => {
    const caps = getNativeCapabilities();
    setNativeCaps(caps);
    if (caps.isAndroid && caps.contactsPermission === 'granted') {
      setDeviceContacts(fetchAndroidContacts());
    }
  }, []);

  const updatePrefs = useCallback((patch) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      savePrefs(next);
      return next;
    });
  }, []);

  const speakGuidance = useCallback(
    (text) => {
      if (!prefs.elderlyMode || typeof window === 'undefined' || !window.speechSynthesis) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        const langObj = LANGUAGES.find((l) => l.id === prefs.uiLang);
        utter.lang = langObj?.speechLang || 'en-IN';
        utter.rate = 0.92;
        window.speechSynthesis.speak(utter);
      } catch {
        // Ignore TTS failure
      }
    },
    [prefs.elderlyMode, prefs.uiLang]
  );

  // Score A: Check a phone number
  const checkPhoneNumber = useCallback(
    (rawNumber, { isIncomingCall = false } = {}) => {
      setSessionState(isIncomingCall ? SESSION_STATES.INCOMING_CALL : SESSION_STATES.NUMBER_CHECK);
      const result = evaluateCallerReputation(rawNumber, {
        contacts: combinedContacts,
        blocklist,
        allowlist,
        userReports,
        userCorrections,
      });
      setActiveCallerReport(result);

      if (prefs.retainNumberHistory && result.normalizedNumber) {
        setNumberHistory((prev) => {
          const entry = {
            id: `nh-${Date.now()}`,
            number: result.normalizedNumber,
            classification: result.classification,
            checkedAt: result.checkedAt,
            isIncomingCall,
          };
          const next = [entry, ...prev].slice(0, 30);
          saveNumberHistory(next);
          return next;
        });
      }

      const isSuspicious =
        result.classification === CALLER_CLASSIFICATIONS.HIGH_RISK_NUMBER ||
        result.classification === CALLER_CLASSIFICATIONS.POTENTIALLY_SUSPICIOUS;

      recordStatEvent(
        (prev) => ({
          ...prev,
          callsChecked: prev.callsChecked + 1,
          suspiciousCallers: prev.suspiciousCallers + (isSuspicious ? 1 : 0),
        }),
        {
          type: 'caller_check',
          label: `${isIncomingCall ? 'Incoming' : 'Manual'} check: ${result.normalizedNumber || 'Unknown'} (${result.classification})`,
        }
      );

      if (isIncomingCall && isSuspicious) {
        speakGuidance(`Warning. Incoming caller classified as ${result.classification}.`);
      }

      return result;
    },
    [combinedContacts, blocklist, allowlist, userReports, userCorrections, prefs.retainNumberHistory, recordStatEvent, speakGuidance]
  );

  const clearNumberHistory = useCallback(() => {
    setNumberHistory([]);
    saveNumberHistory([]);
  }, []);

  const resetActivityStats = useCallback(() => {
    setActivityStats({ ...DEFAULT_STATS });
    saveActivityStats({ ...DEFAULT_STATS });
  }, []);

  // Caller List Actions
  const addToBlocklist = useCallback((phone, note = 'Blocked by user') => {
    const norm = normalizePhoneNumber(phone);
    if (!norm) return;
    setBlocklist((prev) => {
      if (prev.some((b) => normalizePhoneNumber(b.phone) === norm)) return prev;
      const next = [{ phone: norm, note, addedAt: new Date().toISOString() }, ...prev];
      saveBlocklist(next);
      return next;
    });
  }, []);

  const removeFromBlocklist = useCallback((phone) => {
    const norm = normalizePhoneNumber(phone);
    setBlocklist((prev) => {
      const next = prev.filter((b) => normalizePhoneNumber(b.phone) !== norm);
      saveBlocklist(next);
      return next;
    });
  }, []);

  const addToAllowlist = useCallback((phone, label = 'Trusted', verifiedEvidence = '') => {
    const norm = normalizePhoneNumber(phone);
    if (!norm) return;
    setAllowlist((prev) => {
      const filtered = prev.filter((a) => normalizePhoneNumber(a.phone) !== norm);
      const next = [{ phone: norm, label, verifiedEvidence, addedAt: new Date().toISOString() }, ...filtered];
      saveAllowlist(next);
      return next;
    });
  }, []);

  const removeFromAllowlist = useCallback((phone) => {
    const norm = normalizePhoneNumber(phone);
    setAllowlist((prev) => {
      const next = prev.filter((a) => normalizePhoneNumber(a.phone) !== norm);
      saveAllowlist(next);
      return next;
    });
  }, []);

  const reportSuspiciousNumber = useCallback(
    (phone, reason = 'Reported suspicious by user') => {
      const norm = normalizePhoneNumber(phone);
      if (!norm) return;
      setUserReports((prev) => {
        const next = [{ phone: norm, reason, timestamp: new Date().toISOString() }, ...prev];
        saveUserReports(next);
        return next;
      });
      setTimeout(() => checkPhoneNumber(norm, { isIncomingCall: false }), 50);
    },
    [checkPhoneNumber]
  );

  const correctCallerClassification = useCallback(
    (phone, classification, note = 'User correction') => {
      const norm = normalizePhoneNumber(phone);
      if (!norm) return;
      setUserCorrections((prev) => {
        const next = {
          ...prev,
          [norm]: { classification, note, updatedAt: new Date().toISOString() },
        };
        saveUserCorrections(next);
        return next;
      });
      setTimeout(() => checkPhoneNumber(norm, { isIncomingCall: false }), 50);
    },
    [checkPhoneNumber]
  );

  // Score B: Conversation analysis
  const isMonitoringActive = monitoringSource !== 'none';
  const conversationAnalysis = useMemo(() => {
    if (!isMonitoringActive) {
      prevAnalysisRef.current = null;
      return analyzeConversation([], null);
    }
    const res = analyzeConversation(segments, prevAnalysisRef.current);
    prevAnalysisRef.current = res;
    return res;
  }, [segments, isMonitoringActive]);

  const agenticDecision = useMemo(
    () =>
      decideAgenticIntervention({
        callerReputation: activeCallerReport,
        conversationAnalysis,
        preferences: prefs,
      }),
    [activeCallerReport, conversationAnalysis, prefs]
  );

  useEffect(() => {
    if (!isMonitoringActive || segments.length === 0) return;

    const peak = Math.max(pressurePeak, conversationAnalysis.risk_score);
    if (peak !== pressurePeak) setPressurePeak(peak);

    if (conversationAnalysis.risk_score >= 7 && !recordedHighRiskRef.current) {
      recordedHighRiskRef.current = true;
      recordStatEvent(
        (prev) => ({
          ...prev,
          highRiskConversations: prev.highRiskConversations + 1,
        }),
        {
          type: 'high_risk_call',
          label: `High-risk conversation detected (${conversationAnalysis.risk_score.toFixed(1)}/10)`,
        }
      );
    }

    const startTs = sessionStartedAt || Date.now();
    const durationSeconds = Math.max(1, Math.round((Date.now() - startTs) / 1000));
    const tacticsList = Object.values(conversationAnalysis.detected_tactics)
      .filter((t) => t.detected)
      .map((t) => t.label);

    const stageObj = PLAYBOOK_STAGES.find((s) => s.id === conversationAnalysis.current_playbook_stage);

    setLastReceipt({
      id: `rcpt-${startTs}`,
      dateTime: new Date(startTs).toLocaleString(),
      durationSeconds,
      source: monitoringSource === 'demo' ? 'Demo Call Simulation' : monitoringSource === 'mic' ? 'Speakerphone Monitor' : 'Text Check',
      callerNumber: activeCallerReport?.normalizedNumber || 'Not entered',
      callerClassification: activeCallerReport?.classification || CALLER_CLASSIFICATIONS.UNKNOWN_NUMBER,
      callerEvidence: activeCallerReport?.evidence || ['No caller number checked in this session.'],
      conversationRiskScore: conversationAnalysis.risk_score,
      pressurePeak: peak,
      scamType: inferScamType(conversationAnalysis),
      highestStep: stageObj ? stageObj.title : 'None',
      tacticsDetected: tacticsList,
      suspiciousPhrases: conversationAnalysis.evidence.map((e) => ({
        phrase: e.phrase,
        tactic: e.tacticLabel,
        explanation: e.explanation,
      })),
      timeline: conversationAnalysis.evidence.map((e) => ({
        sequence: e.sequence,
        tactic: e.tacticLabel,
        phrase: e.phrase,
        contribution: e.risk_contribution,
        timestamp: e.timestamp,
      })),
      recommendedSteps: agenticDecision.recommendedActions,
    });
  }, [
    isMonitoringActive,
    segments,
    conversationAnalysis,
    pressurePeak,
    sessionStartedAt,
    monitoringSource,
    activeCallerReport,
    agenticDecision.recommendedActions,
    recordStatEvent,
  ]);

  const updateReceiptCallerNumber = useCallback((num) => {
    setLastReceipt((prev) => (prev ? { ...prev, callerNumber: num || 'Not entered' } : prev));
  }, []);

  useEffect(() => {
    if (!isMonitoringActive || segments.length === 0) return;
    if (
      (agenticDecision.level === INTERVENTION_LEVELS.CRITICAL || conversationAnalysis.hard_stop) &&
      !takeoverDismissedForSession
    ) {
      if (agenticDecision.shouldTriggerTakeover && !takeoverOpen) {
        setTakeoverOpen(true);
        setSessionState(SESSION_STATES.TAKEOVER);
        try {
          navigator.vibrate?.([250, 120, 250]);
        } catch {
          // Ignore
        }
        if (!recordedTakeoverRef.current) {
          recordedTakeoverRef.current = true;
          recordStatEvent(
            (prev) => ({
              ...prev,
              interventionsTriggered: prev.interventionsTriggered + 1,
            }),
            { type: 'takeover', label: 'HANG UP takeover intervention triggered' }
          );
          speakGuidance('Warning. High scam risk detected. Hang up and verify independently.');
        }
      }
    } else if (agenticDecision.level === INTERVENTION_LEVELS.HIGH || agenticDecision.level === INTERVENTION_LEVELS.MEDIUM) {
      if (sessionState !== SESSION_STATES.TAKEOVER) {
        setSessionState(SESSION_STATES.RISK_WARNING);
      }
    }
  }, [
    isMonitoringActive,
    segments.length,
    agenticDecision,
    conversationAnalysis.hard_stop,
    takeoverDismissedForSession,
    takeoverOpen,
    sessionState,
    recordStatEvent,
    speakGuidance,
  ]);

  useEffect(() => {
    if (!isMonitoringActive || segments.length === 0 || !prefs.optionalAiEnabled || !backendStatus.geminiConfigured) {
      setAiNextMove('');
      return;
    }
    const key = `${segments.length}:${conversationAnalysis.risk_score}`;
    if (lastAiKeyRef.current === key) return;

    const timer = setTimeout(async () => {
      lastAiKeyRef.current = key;
      const joined = segments.map((s) => s.text).join(' ');
      const activeTactics = Object.values(conversationAnalysis.detected_tactics)
        .filter((t) => t.detected)
        .map((t) => t.label);
      const res = await requestContextualAnalysis({
        transcriptSummary: sanitizeForAI(joined),
        detectedTactics: activeTactics,
        currentStage: conversationAnalysis.current_playbook_stage,
        localScore: conversationAnalysis.risk_score,
      });
      if (res?.available && res.possibleNextMove) {
        setAiNextMove(res.possibleNextMove);
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [
    isMonitoringActive,
    segments,
    prefs.optionalAiEnabled,
    backendStatus.geminiConfigured,
    conversationAnalysis.risk_score,
    conversationAnalysis.current_playbook_stage,
    conversationAnalysis.detected_tactics,
  ]);

  const stopAllSpeech = useCallback(() => {
    stopNativeSpeechMonitoring();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }
    setInterimTranscript('');
  }, []);

  // Internal helper: start/resume speech recognition without wiping current session segments
  const startSpeechEngineOnly = useCallback(async () => {
    if (isAndroidNative()) {
      const started = startNativeSpeechMonitoring(prefs.speechLang || 'en-IN');
      if (started) {
        setSpeechNotice('Put the call on speakerphone. Android foreground monitoring is active.');
        return;
      }
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechNotice(
        'Live browser speech recognition is unavailable here. Use the paste-transcript input below or run the Demo Call.'
      );
      return;
    }

    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
      } catch {
        setSpeechNotice(
          'Microphone permission was denied. Put text in the paste-transcript input below—local analysis works without mic access.'
        );
        return;
      }
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = prefs.speechLang || 'en-IN';

    recognition.onresult = (event) => {
      if (isPausedRef.current) return;
      let interim = '';
      const finalized = [];
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const res = event.results[i];
        const txt = res[0]?.transcript?.trim();
        if (!txt) continue;
        if (res.isFinal) {
          finalized.push({
            id: `mic-${Date.now()}-${i}`,
            text: txt,
            timestamp: new Date().toISOString(),
            source: 'mic',
          });
        } else {
          interim += `${txt} `;
        }
      }
      setInterimTranscript(interim.trim());
      if (finalized.length > 0) {
        setSegments((prev) => [...prev, ...finalized]);
      }
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setSpeechNotice('Microphone blocked. You can continue using pasted transcript text below.');
      } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
        setSpeechNotice(`Speech recognition notice (${event.error}). Paste fallback remains active.`);
      }
    };

    recognition.onend = () => {
      if (monitoringSourceRef.current === 'mic' && !isPausedRef.current) {
        try {
          recognition.start();
        } catch {
          // Ignore
        }
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setSpeechNotice('Listening live — put your call on speakerphone.');
    } catch {
      setSpeechNotice('Could not start microphone recognition. Use paste-transcript input below.');
    }
  }, [prefs.speechLang]);

  const resetSession = useCallback(
    (toSummary = false) => {
      stopAllSpeech();
      setMonitoringSource('none');
      setSegments([]);
      setIsPaused(false);
      setDemoIndex(0);
      setPressurePeak(0);
      setSessionStartedAt(null);
      setTakeoverOpen(false);
      setTakeoverDismissedForSession(false);
      setAiNextMove('');
      setSpeechNotice('');
      recordedHighRiskRef.current = false;
      recordedTakeoverRef.current = false;
      prevAnalysisRef.current = null;
      lastAiKeyRef.current = '';
      setSessionState(toSummary && lastReceipt ? SESSION_STATES.SESSION_SUMMARY : SESSION_STATES.IDLE);
    },
    [stopAllSpeech, lastReceipt]
  );

  const startSpeakerphoneMonitoring = useCallback(async () => {
    stopAllSpeech();
    setSegments([]);
    setIsPaused(false);
    setDemoIndex(0);
    setPressurePeak(0);
    setSessionStartedAt(Date.now());
    setTakeoverDismissedForSession(false);
    setSpeechNotice('');
    recordedHighRiskRef.current = false;
    recordedTakeoverRef.current = false;
    setMonitoringSource('mic');
    setSessionState(SESSION_STATES.MONITORING);
    await startSpeechEngineOnly();
  }, [stopAllSpeech, startSpeechEngineOnly]);

  const togglePauseMonitoring = useCallback(() => {
    setIsPaused((prev) => {
      const next = !prev;
      if (next) {
        stopAllSpeech();
      } else if (monitoringSourceRef.current === 'mic') {
        startSpeechEngineOnly();
      }
      return next;
    });
  }, [stopAllSpeech, startSpeechEngineOnly]);

  const analyzeTranscriptText = useCallback(
    (rawText) => {
      const parsed = splitTextToSegments(rawText);
      if (parsed.length === 0) return;
      if (!isMonitoringActive) {
        stopAllSpeech();
        setSessionStartedAt(Date.now());
        setPressurePeak(0);
        setTakeoverDismissedForSession(false);
        recordedHighRiskRef.current = false;
        recordedTakeoverRef.current = false;
        setMonitoringSource('text');
        setSessionState(SESSION_STATES.MONITORING);
        setSegments(parsed);
      } else {
        setSegments((prev) => [...prev, ...parsed]);
      }
    },
    [isMonitoringActive, stopAllSpeech]
  );

  const startDemoCall = useCallback(() => {
    stopAllSpeech();
    setTakeoverDismissedForSession(false);
    setIsPaused(false);
    setPressurePeak(0);
    setSessionStartedAt(Date.now());
    recordedHighRiskRef.current = false;
    recordedTakeoverRef.current = false;
    setMonitoringSource('demo');
    setSessionState(SESSION_STATES.MONITORING);
    const first = DEMO_CALL_UTTERANCES[0];
    setSegments([
      {
        id: `${first.id}-${Date.now()}`,
        text: first.text,
        speaker: first.speaker,
        timestamp: new Date().toISOString(),
        source: 'demo',
      },
    ]);
    setDemoIndex(1);
    setActivePage(NAV_PAGES.CALL_SHIELD);
  }, [stopAllSpeech]);

  const stepDemoNext = useCallback(() => {
    if (monitoringSource !== 'demo' || demoIndex >= DEMO_CALL_UTTERANCES.length) return;
    const nextU = DEMO_CALL_UTTERANCES[demoIndex];
    setSegments((prev) => [
      ...prev,
      {
        id: `${nextU.id}-${Date.now()}`,
        text: nextU.text,
        speaker: nextU.speaker,
        timestamp: new Date().toISOString(),
        source: 'demo',
      },
    ]);
    setDemoIndex((i) => i + 1);
  }, [monitoringSource, demoIndex]);

  useEffect(() => {
    if (monitoringSource !== 'demo' || isPaused || takeoverOpen) return;
    if (demoIndex >= DEMO_CALL_UTTERANCES.length) return;

    const timer = setTimeout(() => {
      stepDemoNext();
    }, 1800);

    return () => clearTimeout(timer);
  }, [monitoringSource, isPaused, takeoverOpen, demoIndex, stepDemoNext]);

  // Incoming Call Banner actions
  const answerIncomingCall = useCallback(() => {
    setSessionState(SESSION_STATES.CALL_ACTIVE);
    setActivePage(NAV_PAGES.CALL_SHIELD);
  }, []);

  const declineAndBlockIncomingCall = useCallback(() => {
    if (activeCallerReport?.normalizedNumber) {
      addToBlocklist(activeCallerReport.normalizedNumber, 'Declined & blocked incoming call');
    }
    setActiveCallerReport(null);
    resetSession(false);
  }, [activeCallerReport, addToBlocklist, resetSession]);

  const triggerManualTakeover = useCallback(() => {
    setTakeoverOpen(true);
    setSessionState(SESSION_STATES.TAKEOVER);
    try {
      navigator.vibrate?.([250, 120, 250]);
    } catch {
      // Ignore
    }
  }, []);

  const dismissTakeoverToRecoveryOrCircle = useCallback(
    (targetPage = NAV_PAGES.TRUSTED_CIRCLE) => {
      setTakeoverOpen(false);
      setTakeoverDismissedForSession(true);
      resetSession(true);
      setActivePage(targetPage);
    },
    [resetSession]
  );

  // Trusted Circle CRUD
  const addTrustedContact = useCallback((contact) => {
    setTrustedContacts((prev) => {
      const created = {
        id: `tc-${Date.now()}`,
        name: contact.name.trim(),
        phone: normalizePhoneNumber(contact.phone) || contact.phone.trim(),
        relation: (contact.relation || 'Family').trim(),
      };
      const next = [...prev, created];
      saveTrustedContacts(next);
      return next;
    });
  }, []);

  const updateTrustedContact = useCallback((id, patch) => {
    setTrustedContacts((prev) => {
      const next = prev.map((c) => (c.id === id ? { ...c, ...patch } : c));
      saveTrustedContacts(next);
      return next;
    });
  }, []);

  const removeTrustedContact = useCallback((id) => {
    setTrustedContacts((prev) => {
      const next = prev.filter((c) => c.id !== id);
      saveTrustedContacts(next);
      return next;
    });
  }, []);

  const setFamilyCodeword = useCallback((word) => {
    const clean = word.trim();
    saveFamilyCodeword(clean);
    setFamilyCodewordState(clean);
  }, []);

  const buildFamilyAlertText = useCallback(() => {
    const tactics = lastReceipt?.tacticsDetected?.length
      ? lastReceipt.tacticsDetected.join(', ')
      : 'high-pressure manipulation';
    const callerInfo = activeCallerReport?.normalizedNumber
      ? ` from ${activeCallerReport.normalizedNumber}`
      : '';
    return `HoldOn Live Alert: I received a suspicious call${callerInfo} using ${tactics}. Please call me back on my regular number right now to verify.`;
  }, [lastReceipt, activeCallerReport]);

  useEffect(() => {
    window.__onHoldOnNativeEvent = (event) => {
      if (!event || !event.type) return;
      if (event.type === 'incoming_call') {
        checkPhoneNumber(event.number || '', { isIncomingCall: true });
        setActivePage(NAV_PAGES.CALL_SHIELD);
      } else if (event.type === 'speech_partial') {
        setInterimTranscript(event.text || '');
      } else if (event.type === 'speech_final' && event.text) {
        setInterimTranscript('');
        setSegments((prev) => [
          ...prev,
          {
            id: `native-mic-${Date.now()}`,
            text: event.text,
            timestamp: new Date().toISOString(),
            source: 'mic',
          },
        ]);
      } else if (event.type === 'speech_error') {
        setSpeechNotice(event.message || 'Android speech input interrupted. Paste text below if needed.');
      } else if (event.type === 'permissions_updated') {
        refreshNativeStatus();
      } else if (event.type === 'shared_text' && event.text) {
        const trimmed = event.text.trim();
        if (/^https?:\/\//i.test(trimmed)) {
          setSharedUrlInput(trimmed);
          setActivePage(NAV_PAGES.LINK_SCANNER);
        } else {
          setSharedMessageInput(trimmed);
          setActivePage(NAV_PAGES.MESSAGE_SHIELD);
        }
      }
    };
    return () => {
      delete window.__onHoldOnNativeEvent;
    };
  }, [checkPhoneNumber, refreshNativeStatus]);

  const wipeAllData = useCallback(() => {
    resetSession(false);
    clearAllStoredData();
    setPrefs({ ...DEFAULT_PREFS });
    setTrustedContacts([]);
    setBlocklist([]);
    setAllowlist([]);
    setUserReports([]);
    setUserCorrections({});
    setNumberHistory([]);
    setFamilyCodewordState('');
    setActiveCallerReport(null);
    setLastReceipt(null);
    setReceiptNotes('');
    setActivityStats({ ...DEFAULT_STATS });
  }, [resetSession]);

  useEffect(() => () => stopAllSpeech(), [stopAllSpeech]);

  const value = {
    activePage,
    setActivePage,
    prefs,
    updatePrefs,
    sessionState,
    setSessionState,
    monitoringSource,
    isMonitoringActive,
    isPaused,
    combinedContacts,
    trustedContacts,
    addTrustedContact,
    updateTrustedContact,
    removeTrustedContact,
    blocklist,
    addToBlocklist,
    removeFromBlocklist,
    allowlist,
    addToAllowlist,
    removeFromAllowlist,
    userReports,
    reportSuspiciousNumber,
    userCorrections,
    correctCallerClassification,
    numberHistory,
    clearNumberHistory,
    activeCallerReport,
    checkPhoneNumber,
    answerIncomingCall,
    declineAndBlockIncomingCall,
    segments,
    interimTranscript,
    conversationAnalysis,
    agenticDecision,
    aiNextMove,
    demoIndex,
    demoTotal: DEMO_CALL_UTTERANCES.length,
    speechNotice,
    startSpeakerphoneMonitoring,
    togglePauseMonitoring,
    analyzeTranscriptText,
    startDemoCall,
    stepDemoNext,
    resetSession,
    takeoverOpen,
    triggerManualTakeover,
    dismissTakeoverToRecoveryOrCircle,
    lastReceipt,
    updateReceiptCallerNumber,
    receiptNotes,
    setReceiptNotes,
    sharedMessageInput,
    setSharedMessageInput,
    sharedUrlInput,
    setSharedUrlInput,
    familyCodeword,
    setFamilyCodeword,
    buildFamilyAlertText,
    activityStats,
    recordStatEvent,
    resetActivityStats,
    nativeCaps,
    refreshNativeStatus,
    backendStatus,
    speakGuidance,
    wipeAllData,
  };

  return <HoldOnContext.Provider value={value}>{children}</HoldOnContext.Provider>;
}

export function useHoldOn() {
  const ctx = useContext(HoldOnContext);
  if (!ctx) throw new Error('useHoldOn must be used inside HoldOnProvider');
  return ctx;
}
