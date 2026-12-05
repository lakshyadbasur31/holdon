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
import { DEMO_CALL_UTTERANCES } from '../data/demoScenarios';
import { checkBackendHealth, requestContextualAnalysis } from '../services/api';
import {
  clearFamilyCodeword,
  loadFamilyCodeword,
  loadSpeechLang,
  saveFamilyCodeword,
  saveSpeechLang,
} from '../services/storage';

const HoldOnContext = createContext(null);

export const TABS = {
  LISTEN: 'listen',
  ACT: 'act',
  RECEIPT: 'receipt',
  PRACTICE: 'practice',
  ABOUT: 'about',
};

function inferScamType(analysis) {
  const t = analysis.detected_tactics;
  if (t.authority.detected && (t.isolation.detected || t.secrecy.detected) && t.urgency.detected) {
    return 'Impersonation / Digital Arrest Pattern';
  }
  if (t.money_data.detected && t.authority.detected) {
    return 'Fake Authority + Money / OTP Request';
  }
  if (t.money_data.detected) {
    return 'OTP / Remote Access / Transfer Request';
  }
  if (t.authority.detected || t.urgency.detected) {
    return 'Authority / Urgency Pressure Pattern';
  }
  if (analysis.evidence.length > 0) {
    return 'Suspicious Manipulation Pattern';
  }
  return 'No Scam Tactics Detected';
}

function formatStageLabel(stageId) {
  if (!stageId || stageId === 'NONE') return 'None';
  const found = PLAYBOOK_STAGES.find((s) => s.id === stageId);
  return found ? found.title : stageId;
}

export function HoldOnProvider({ children }) {
  const [activeTab, setActiveTab] = useState(TABS.LISTEN);

  // Plain status: 'idle' | 'listening' | 'demo'
  const [sessionMode, setSessionMode] = useState('idle');
  const [segments, setSegments] = useState([]);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [sessionStartedAt, setSessionStartedAt] = useState(null);
  const [pressurePeak, setPressurePeak] = useState(0);

  // Speech recognition state
  const [speechLang, setSpeechLangState] = useState(() => loadSpeechLang());
  const [speechSupported, setSpeechSupported] = useState(true);
  const [micPermission, setMicPermission] = useState('prompt'); // 'granted' | 'denied' | 'prompt' | 'unsupported'
  const [micUnavailableNote, setMicUnavailableNote] = useState(false);

  // Demo playback state
  const [demoIndex, setDemoIndex] = useState(0);

  // Takeover state
  const [takeoverOpen, setTakeoverOpen] = useState(false);
  const [takeoverDismissedInSession, setTakeoverDismissedInSession] = useState(false);

  // Receipt (kept strictly in memory only)
  const [lastReceipt, setLastReceipt] = useState(null);
  const [callerNumber, setCallerNumber] = useState('');

  // Act tab states (Family Codeword in localStorage; 10-min timer in memory)
  const [familyCodeword, setFamilyCodewordState] = useState(() => loadFamilyCodeword());
  const [calmSecondsLeft, setCalmSecondsLeft] = useState(600);
  const [calmRunning, setCalmRunning] = useState(false);
  const [checkedCallbackSteps, setCheckedCallbackSteps] = useState([]);

  // Optional backend health & Gemini contextual next move
  const [backendStatus, setBackendStatus] = useState({ status: 'checking', geminiConfigured: false });
  const [aiNextMove, setAiNextMove] = useState('');

  const recognitionRef = useRef(null);
  const activeModeRef = useRef('idle');
  const previousAnalysisRef = useRef(null);
  const lastAiKeyRef = useRef('');

  useEffect(() => {
    activeModeRef.current = sessionMode;
  }, [sessionMode]);

  // Check speech capability & backend health
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechSupported(false);
      setMicPermission('unsupported');
      setMicUnavailableNote(true);
    } else if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'microphone' })
        .then((res) => {
          setMicPermission(res.state);
          if (res.state === 'denied') setMicUnavailableNote(true);
          res.onchange = () => {
            setMicPermission(res.state);
            setMicUnavailableNote(res.state === 'denied');
          };
        })
        .catch(() => {});
    }

    checkBackendHealth().then(setBackendStatus);
  }, []);

  // 10-minute calm-down timer
  useEffect(() => {
    if (!calmRunning || calmSecondsLeft <= 0) {
      if (calmSecondsLeft <= 0 && calmRunning) setCalmRunning(false);
      return;
    }
    const timer = setTimeout(() => setCalmSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [calmRunning, calmSecondsLeft]);

  // Core analysis — returns idle blank state when sessionMode === 'idle'
  const rawAnalysis = useMemo(() => {
    if (sessionMode === 'idle') {
      previousAnalysisRef.current = null;
      return analyzeConversation([], null);
    }
    const res = analyzeConversation(segments, previousAnalysisRef.current);
    previousAnalysisRef.current = res;
    return res;
  }, [segments, sessionMode]);

  // Track peak pressure & auto-build Receipt in memory during active Listen or Demo
  useEffect(() => {
    if (sessionMode === 'idle' || segments.length === 0) return;

    const currentPeak = Math.max(pressurePeak, rawAnalysis.risk_score);
    if (currentPeak !== pressurePeak) {
      setPressurePeak(currentPeak);
    }

    const startTs = sessionStartedAt || Date.now();
    const endTs = Date.now();
    const durationSeconds = Math.max(1, Math.round((endTs - startTs) / 1000));

    const tacticsDetected = Object.values(rawAnalysis.detected_tactics)
      .filter((t) => t.detected)
      .map((t) => (t.id === 'money_data' ? 'Money or data' : t.label));

    const keyPhrases = [];
    for (const ev of rawAnalysis.evidence) {
      if (!keyPhrases.includes(ev.phrase)) {
        keyPhrases.push(ev.phrase);
      }
      if (keyPhrases.length >= 6) break;
    }

    setLastReceipt({
      dateTime: new Date(startTs).toLocaleString(),
      durationSeconds,
      source: sessionMode === 'demo' ? 'Demo call' : 'Live check',
      scamType: inferScamType(rawAnalysis),
      highestStep: formatStageLabel(rawAnalysis.current_playbook_stage),
      tacticsDetected,
      keyPhrases,
      pressurePeak: currentPeak,
    });
  }, [sessionMode, segments, rawAnalysis, pressurePeak, sessionStartedAt]);

  // Optional Gemini contextual next move when configured & active
  useEffect(() => {
    if (sessionMode === 'idle' || segments.length === 0 || !backendStatus.geminiConfigured) {
      setAiNextMove('');
      return;
    }
    const key = `${segments.length}:${rawAnalysis.risk_score}`;
    if (lastAiKeyRef.current === key) return;

    const timer = setTimeout(async () => {
      lastAiKeyRef.current = key;
      const joined = segments.map((s) => s.text).join(' ');
      const activeTactics = Object.values(rawAnalysis.detected_tactics)
        .filter((t) => t.detected)
        .map((t) => t.label);
      const res = await requestContextualAnalysis({
        transcriptSummary: sanitizeForAI(joined),
        detectedTactics: activeTactics,
        currentStage: rawAnalysis.current_playbook_stage,
        localScore: rawAnalysis.risk_score,
      });
      if (res?.available && res.possibleNextMove) {
        setAiNextMove(res.possibleNextMove);
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [
    sessionMode,
    segments,
    rawAnalysis.risk_score,
    rawAnalysis.current_playbook_stage,
    rawAnalysis.detected_tactics,
    backendStatus.geminiConfigured,
  ]);

  // Trigger Takeover when hard_stop or pressure >= 7 while Listen or Demo is active
  const triggerTakeover = useCallback(() => {
    setTakeoverOpen(true);
    try {
      navigator.vibrate?.([250, 120, 250]);
    } catch {
      // Ignore vibration errors
    }
  }, []);

  useEffect(() => {
    if (sessionMode === 'idle' || segments.length === 0 || takeoverDismissedInSession) return;
    if (rawAnalysis.hard_stop || rawAnalysis.risk_score >= 7) {
      triggerTakeover();
    }
  }, [sessionMode, segments.length, rawAnalysis.hard_stop, rawAnalysis.risk_score, takeoverDismissedInSession, triggerTakeover]);

  const stopSpeechRecognition = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }
  }, []);

  // Reset active session cleanly back to Idle ("--")
  const stopAndResetToIdle = useCallback(() => {
    stopSpeechRecognition();
    setSessionMode('idle');
    setSegments([]);
    setInterimTranscript('');
    setDemoIndex(0);
    setPressurePeak(0);
    setSessionStartedAt(null);
    setTakeoverDismissedInSession(false);
    setAiNextMove('');
    previousAnalysisRef.current = null;
    lastAiKeyRef.current = '';
  }, [stopSpeechRecognition]);

  // Start Live Microphone Listening
  const startListening = useCallback(async () => {
    stopSpeechRecognition();
    setSegments([]);
    setInterimTranscript('');
    setDemoIndex(0);
    setPressurePeak(0);
    setSessionStartedAt(Date.now());
    setTakeoverDismissedInSession(false);
    setAiNextMove('');

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechSupported(false);
      setMicPermission('unsupported');
      setMicUnavailableNote(true);
      setSessionMode('listening');
      return;
    }

    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
        setMicPermission('granted');
        setMicUnavailableNote(false);
      } catch {
        setMicPermission('denied');
        setMicUnavailableNote(true);
        setSessionMode('listening');
        return;
      }
    }

    setSessionMode('listening');
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = speechLang || 'en-IN';

    recognition.onresult = (event) => {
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
        setMicPermission('denied');
        setMicUnavailableNote(true);
      }
    };

    recognition.onend = () => {
      if (activeModeRef.current === 'listening') {
        try {
          recognition.start();
        } catch {
          // Ignore restart race
        }
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setMicUnavailableNote(true);
    }
  }, [speechLang, stopSpeechRecognition]);

  // Paste-text fallback check (activates Listening check mode without needing mic)
  const checkPastedText = useCallback(
    (rawText) => {
      const parsed = splitTextToSegments(rawText);
      if (parsed.length === 0) return;
      if (sessionMode === 'idle' || sessionMode === 'demo') {
        stopSpeechRecognition();
        setSessionStartedAt(Date.now());
        setPressurePeak(0);
        setTakeoverDismissedInSession(false);
        setDemoIndex(0);
        setSessionMode('listening');
        setSegments(parsed);
      } else {
        setSegments((prev) => [...prev, ...parsed]);
      }
    },
    [sessionMode, stopSpeechRecognition]
  );

  // Demo Call playback
  const startDemo = useCallback(() => {
    stopSpeechRecognition();
    setTakeoverDismissedInSession(false);
    setAiNextMove('');
    setPressurePeak(0);
    setSessionStartedAt(Date.now());
    setSessionMode('demo');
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
    setActiveTab(TABS.LISTEN);
  }, [stopSpeechRecognition]);

  useEffect(() => {
    if (sessionMode !== 'demo' || takeoverOpen) return;
    if (demoIndex >= DEMO_CALL_UTTERANCES.length) {
      return;
    }
    const timer = setTimeout(() => {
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
    }, 1800);

    return () => clearTimeout(timer);
  }, [sessionMode, demoIndex, takeoverOpen]);

  // Dismiss Takeover or finish Hang-up -> reset monitor to Idle, go to Act automatically
  const dismissTakeoverToAct = useCallback(() => {
    setTakeoverOpen(false);
    setTakeoverDismissedInSession(true);
    stopAndResetToIdle();
    setActiveTab(TABS.ACT);
  }, [stopAndResetToIdle]);

  // Family codeword helpers
  const setFamilyCodeword = useCallback((word) => {
    const clean = word.trim();
    saveFamilyCodeword(clean);
    setFamilyCodewordState(clean);
  }, []);

  const clearCodeword = useCallback(() => {
    clearFamilyCodeword();
    setFamilyCodewordState('');
  }, []);

  const setSpeechLang = useCallback((lang) => {
    saveSpeechLang(lang);
    setSpeechLangState(lang);
  }, []);

  const toggleCallbackStep = useCallback((stepId) => {
    setCheckedCallbackSteps((prev) =>
      prev.includes(stepId) ? prev.filter((id) => id !== stepId) : [...prev, stepId]
    );
  }, []);

  // Build plain-text emergency alert for WhatsApp family alert
  const buildFamilyAlertText = useCallback(() => {
    const tactics = lastReceipt?.tacticsDetected?.length
      ? lastReceipt.tacticsDetected.join(', ')
      : 'high-pressure tactics';
    return `HoldOn Live alert: I just got a suspicious call using ${tactics}. Please call me back on my regular number right now to check in.`;
  }, [lastReceipt]);

  useEffect(() => {
    return () => stopSpeechRecognition();
  }, [stopSpeechRecognition]);

  const value = {
    activeTab,
    setActiveTab,
    sessionMode,
    isIdle: sessionMode === 'idle',
    segments,
    interimTranscript,
    analysis: rawAnalysis,
    aiNextMove,
    speechLang,
    setSpeechLang,
    speechSupported,
    micPermission,
    micUnavailableNote,
    demoIndex,
    demoTotal: DEMO_CALL_UTTERANCES.length,
    startListening,
    stopAndResetToIdle,
    checkPastedText,
    startDemo,
    takeoverOpen,
    triggerTakeover,
    dismissTakeoverToAct,
    lastReceipt,
    callerNumber,
    setCallerNumber,
    familyCodeword,
    setFamilyCodeword,
    clearCodeword,
    calmSecondsLeft,
    calmRunning,
    setCalmRunning,
    resetCalmTimer: () => {
      setCalmRunning(false);
      setCalmSecondsLeft(600);
    },
    checkedCallbackSteps,
    toggleCallbackStep,
    buildFamilyAlertText,
    backendStatus,
  };

  return <HoldOnContext.Provider value={value}>{children}</HoldOnContext.Provider>;
}

export function useHoldOn() {
  const ctx = useContext(HoldOnContext);
  if (!ctx) throw new Error('useHoldOn must be used inside HoldOnProvider');
  return ctx;
}
