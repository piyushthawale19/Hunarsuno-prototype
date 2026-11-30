import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { AppState, ApiMode, Assessment, Lang } from '../../App';

interface Props {
  state: AppState;
  apiMode: ApiMode;
  onLanguageChange?: (lang: Lang) => void;
  onComplete: (assessment: Assessment, scenarioId: string, scenarioTitle: string) => void;
  onExit: () => void;
}

type AudioStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'completed' | 'error';
type RecognitionStatus = 'idle' | 'requesting' | 'listening' | 'processing' | 'completed' | 'error';

interface Question { en: string; hi: string; mr: string; hint: string; }
interface Criterion { id: string; title: string; terms: string[]; }
interface Scenario {
  id: string; title: string; description: string; difficulty: string;
  objectives: string[]; safety: string[];
  questions: Question[]; criteria: Criterion[];
}

const SCENARIOS: Record<string, Scenario> = {
  motor: {
    id: 'motor', title: 'Motor Overheating', difficulty: 'Foundation',
    description: 'A workshop motor has become unusually hot and is making a grinding noise.',
    objectives: ['Identify overheating signs', 'Apply safety isolation', 'Diagnose probable causes', 'Select correct inspection tools', 'Explain reasoning'],
    safety: ['Isolate power supply before inspection', 'Keep clear of moving parts', 'Verify equipment is safe to handle'],
    questions: [
      { en: 'A workshop motor has become unusually hot and is making a grinding noise. What is the first thing you would do?', hi: 'कार्यशाला की एक मोटर बहुत गर्म हो रही है और उससे घरघराहट की आवाज़ आ रही है। आप सबसे पहले क्या करेंगे?', mr: 'वर्कशॉपमधील एक मोटर खूप गरम झाली आहे आणि घरघर आवाज करत आहे. तुम्ही सर्वप्रथम काय कराल?', hint: 'Think about immediate safety and stopping the machine first.' },
      { en: 'Before anyone touches or opens the motor, how would you isolate the electrical supply and verify it is safe?', hi: 'मोटर को छूने या खोलने से पहले आप बिजली की सप्लाई को कैसे अलग करेंगे और कैसे पुष्टि करेंगे कि यह सुरक्षित है?', mr: 'मोटरला हात लावण्यापूर्वी तुम्ही वीज पुरवठा कसा वेगळा कराल आणि तो सुरक्षित असल्याची खात्री कशी कराल?', hint: 'Mention isolator, lockout/tagout, and voltage verification.' },
      { en: 'Once isolated, what mechanical or electrical causes could explain the overheating and grinding noise?', hi: 'सप्लाई बंद करने के बाद, मोटर गर्म होने और आवाज़ आने के कौन से संभावित कारण हो सकते हैं?', mr: 'वीज पुरवठा बंद केल्यानंतर, मोटर गरम होण्याची आणि आवाजाची कोणती कारणे असू शकतात?', hint: 'Consider bearings, ventilation fan, overload, or lubrication.' },
      { en: 'Which inspection tools or instruments would you use to check the motor safely?', hi: 'मोटर की सुरक्षित जाँच के लिए आप कौन से उपकरण या मीटर इस्तेमाल करेंगे?', mr: 'मोटरची सुरक्षित तपासणी करण्यासाठी तुम्ही कोणती साधने किंवा मीटर वापराल?', hint: 'Mention tools like multimeter, clamp meter, thermometer, or megger.' },
      { en: 'Finally, why is following this exact sequence important before restarting or reporting the motor?', hi: 'अंत में, मोटर को दोबारा चालू करने या रिपोर्ट करने से पहले इस सही क्रम का पालन करना क्यों ज़रूरी है?', mr: 'शेवटी, मोटर पुन्हा सुरू करण्यापूर्वी किंवा तक्रार नोंदवण्यापूर्वी या क्रमाचे पालन करणे का महत्त्वाचे आहे?', hint: 'Explain why each safety and diagnostic step protects people and equipment.' },
    ],
    criteria: [
      { id: 'stop',     title: 'Stops the machine and keeps people clear',      terms: ['stop', 'switch off', 'बंद', 'थांबवा', 'दूर', 'clear', 'halt', 'off'] },
      { id: 'isolate',  title: 'Isolates and verifies the electrical supply',   terms: ['isolate', 'isolator', 'lockout', 'lock out', 'tag out', 'power supply', 'voltage', 'verify', 'supply off', 'बिजली बंद', 'विद्युत', 'पुरवठा', 'तपास', 'व्होल्टेज', 'check power', 'breaker', 'mcb'] },
      { id: 'diagnose', title: 'Considers logical causes of overheating or noise', terms: ['overload', 'load', 'bearing', 'friction', 'ventilation', 'fan', 'lubrication', 'alignment', 'dust', 'cooling', 'लोड', 'बेअरिंग', 'घर्षण', 'हवा', 'पंखा', 'वंगण'] },
      { id: 'tools',    title: 'Mentions appropriate inspection tools',          terms: ['multimeter', 'clamp meter', 'thermal', 'thermometer', 'insulation tester', 'megger', 'tool', 'मीटर', 'मल्टीमीटर', 'क्लॅम्प', 'तापमान', 'ammeter', 'tester'] },
      { id: 'explain',  title: 'Explains the reason for the steps',             terms: ['because', 'so that', 'to prevent', 'reason', 'क्योंकि', 'ताकि', 'इसलिए', 'कारण', 'म्हणून', 'कारणाने', 'in order to', 'ensure', 'safety'] },
    ],
  },
  wiring: {
    id: 'wiring', title: 'Safe Wiring Inspection', difficulty: 'Foundation',
    description: 'A wall socket is sparking intermittently.',
    objectives: ['Prioritise people and fire safety', 'Isolate the circuit correctly', 'Inspect for damage or loose connections', 'Use suitable testing tools', 'Escalate unsafe work'],
    safety: ['Stop use of the socket immediately', 'Isolate the circuit at the breaker', 'Verify supply is off before inspection'],
    questions: [
      { en: 'A wall socket is sparking intermittently. What is your immediate response to keep everyone safe?', hi: 'दीवार के सॉकेट से रुक-रुककर चिंगारी निकल रही है। सभी को सुरक्षित रखने के लिए आपकी तुरंत क्या प्रतिक्रिया होगी?', mr: 'भिंतीवरील सॉकेटमधून मधूनमधून ठिणग्या निघत आहेत. सर्वांना सुरक्षित ठेवण्यासाठी तुम्ही त्वरित काय कराल?', hint: 'Prioritise stopping use and keeping people clear.' },
      { en: 'How would you isolate the circuit at the distribution board and verify the socket is dead?', hi: 'डिस्ट्रीब्यूशन बोर्ड से सर्किट को कैसे बंद करेंगे और कैसे जाँचेंगे कि सॉकेट में करंट नहीं है?', mr: 'डिस्ट्रिब्युशन बोर्डवरून सर्किट कसे बंद कराल आणि सॉकेटमध्ये वीज नाही याची खात्री कशी कराल?', hint: 'Think about MCB/breaker isolation and voltage testing.' },
      { en: 'After confirming isolation, what physical signs of damage or loose wiring would you look for?', hi: 'सप्लाई बंद होने की पुष्टि के बाद, आप तारों या सॉकेट में किस तरह के नुकसान या ढीले कनेक्शन देखेंगे?', mr: 'वीज बंद असल्याची खात्री केल्यानंतर, तुम्ही वायर किंवा सॉकेटमध्ये कोणते नुकसान किंवा सैल जोडण्या तपासाल?', hint: 'Mention burnt insulation, loose terminals, or scorch marks.' },
      { en: 'What insulated tools or testing instruments are appropriate for this inspection?', hi: 'इस जाँच के लिए कौन से इंसुलेटेड उपकरण या टेस्टिंग मीटर सही रहेंगे?', mr: 'या तपासणीसाठी कोणती इन्सुलेटेड साधने किंवा टेस्टिंग मीटर योग्य ठरतील?', hint: 'Mention multimeter, voltage tester, or insulated screwdrivers.' },
      { en: 'When should you stop and escalate this fault to a supervisor or qualified senior electrician?', hi: 'आपको यह काम रोककर सुपरवाइज़र या वरिष्ठ इलेक्ट्रीशियन को कब सूचित करना चाहिए?', mr: 'तुम्ही काम थांबवून पर्यवेक्षक किंवा वरिष्ठ इलेक्ट्रिशियनला कधी कळवावे?', hint: 'Explain escalation triggers such as hidden cable damage or uncertainty.' },
    ],
    criteria: [
      { id: 'stop',     title: 'Keeps people away and stops use of the socket', terms: ['stop', 'do not use', 'keep away', 'people', 'बंद', 'वापरू नका', 'दूर', 'थांबवा', 'keep clear', 'clear area', 'unplug'] },
      { id: 'isolate',  title: 'Safely isolates and verifies the circuit',      terms: ['isolate', 'breaker', 'mcb', 'switch off', 'voltage', 'verify', 'lockout', 'सर्किट', 'वीज', 'तपास', 'व्होल्टेज', 'circuit breaker', 'mains', 'board'] },
      { id: 'diagnose', title: 'Checks for damage or loose connections',         terms: ['insulation', 'wire', 'wiring', 'loose', 'connection', 'terminal', 'damage', 'burn', 'जोडणी', 'तार', 'इन्सुलेशन', 'नुकसान', 'जळ', 'scorch', 'melt'] },
      { id: 'tools',    title: 'Uses suitable testing and inspection tools',     terms: ['tester', 'multimeter', 'voltage tester', 'insulated', 'मीटर', 'टेस्टर', 'मल्टीमीटर', 'इन्सुलेटेड', 'test lamp', 'probe'] },
      { id: 'explain',  title: 'Escalates unsafe or uncertain work',             terms: ['supervisor', 'qualified', 'electrician', 'report', 'help', 'मदत', 'पर्यवेक्षक', 'तज्ञ', 'escalate', 'inform', 'notify', 'senior'] },
    ],
  },
};

const DEMO_FOLLOWUPS: Record<Lang, string[]> = {
  en: [
    'Good. Now let us look at electrical isolation and verification before touching the equipment.',
    'Thank you. What technical causes or physical faults should you check next?',
    'Understood. Which specific tools or meters would help you confirm your diagnosis?',
    'Almost done. Explain why your sequence and escalation choices matter for safety.',
  ],
  hi: [
    'अच्छा। अब उपकरण छूने से पहले बिजली बंद करने और जाँचने की प्रक्रिया बताइए।',
    'धन्यवाद। आगे आप कौन से तकनीकी या भौतिक कारण जाँचेंगे?',
    'ठीक है। अपनी जाँच की पुष्टि करने के लिए आप कौन से उपकरण या मीटर इस्तेमाल करेंगे?',
    'अंतिम प्रश्न। सुरक्षा के लिए इस क्रम और रिपोर्टिंग का महत्व बताइए।',
  ],
  mr: [
    'छान. आता उपकरणाला हात लावण्यापूर्वी वीज पुरवठा बंद करून तपासण्याची पद्धत सांगा.',
    'धन्यवाद. पुढे तुम्ही कोणती तांत्रिक किंवा भौतिक कारणे तपासाल?',
    'ठीक आहे. तुमच्या तपासणीची खात्री करण्यासाठी तुम्ही कोणती साधने किंवा मीटर वापराल?',
    'शेवटचा प्रश्न. सुरक्षेसाठी या क्रमाचे आणि वरिष्ठांना कळवण्याचे महत्त्व स्पष्ट करा.',
  ],
};

function evaluateAnswers(allAnswers: string[], scenario: Scenario): Assessment {
  const combined = allAnswers.join(' ').toLowerCase();
  const checks = scenario.criteria.map(c => ({
    id: c.id,
    title: c.title,
    passed: c.terms.some(t => combined.includes(t.toLowerCase())),
  }));
  const passedCount = checks.filter(c => c.passed).length;
  const score = Math.round((passedCount / Math.max(checks.length, 1)) * 100);
  const missedSafety = !checks.find(c => c.id === 'isolate')?.passed;

  let message = 'Keep practising the basics';
  if (score >= 80) message = 'Strong practical thinking';
  else if (score >= 60) message = 'Good progress';
  else if (score >= 40) message = 'You are on the right track';

  return {
    score,
    message,
    checks,
    missedSafety,
    criticalSafetyMistakes: missedSafety ? ['Failed to mention electrical isolation / safety isolation procedure'] : [],
    strengths: checks.filter(c => c.passed).map(c => c.title),
    areasForImprovement: checks.filter(c => !c.passed).map(c => c.title),
    recommendedNextScenario: scenario.id === 'motor' ? 'wiring' : 'motor',
    instructorReview: missedSafety
      ? 'Review electrical isolation procedures with your trainer before the next attempt.'
      : 'You demonstrated good safety awareness. Continue practising to improve thoroughness.',
  };
}

async function fetchTurn(sessionId: string, answer: string, language: string) {
  const res = await fetch('/api/session/turn', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId, answer, language }),
  });
  if (!res.ok) throw new Error(`API error ${res.status}`);
  return res.json();
}

async function startSession(scenarioId: string, studentName: string, trade: string, language: string) {
  const res = await fetch('/api/session/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scenarioId, studentName, trade, language }),
  });
  if (!res.ok) throw new Error(`API error ${res.status}`);
  return res.json();
}

const LANG_CODE: Record<Lang, string> = { en: 'en-IN', hi: 'hi-IN', mr: 'mr-IN' };
const LANG_NAME: Record<Lang, string> = { en: 'English', hi: 'Hindi', mr: 'Marathi' };
const LANG_NATIVE: Record<Lang, string> = { en: 'English', hi: 'हिन्दी', mr: 'मराठी' };

/**
 * Normalize BCP-47 locale: replace underscores with hyphens, lower-case.
 */
function normalizeLocale(locale: string): string {
  return locale.toLowerCase().replace(/_/g, '-');
}

/**
 * Match a browser SpeechSynthesisVoice for the requested locale without
 * ever falling back to English when Hindi or Marathi is selected.
 * Priority:
 *  1. Exact locale match (case-insensitive, e.g. hi-IN, mr-IN, en-IN)
 *  2. Base-language match (e.g. hi, hi-*, mr, mr-*, en, en-*)
 *  3. Explicit language name in voice.name (e.g. "Hindi", "हिन्दी", "Marathi", "मराठी")
 */
function findMatchingVoice(voices: SpeechSynthesisVoice[], locale: string, lang: Lang): SpeechSynthesisVoice | null {
  const target = normalizeLocale(locale);
  const baseLang = target.split('-')[0];

  // 1. Exact locale match (case-insensitive, underscores normalized)
  const exact = voices.find(v => normalizeLocale(v.lang) === target);
  if (exact) return exact;

  // 2. Base-language match (e.g. mr-IN matches base lang "mr")
  const regional = voices.find(v => {
    const vLang = normalizeLocale(v.lang);
    return vLang === baseLang || vLang.startsWith(baseLang + '-');
  });
  if (regional) return regional;

  // 3. Explicit language name in voice.name (never fall back to English/Hindi for Marathi)
  const keywords: Record<Lang, string[]> = {
    en: ['english'],
    hi: ['hindi', 'हिन्दी', 'हिंदी'],
    mr: ['marathi', 'मराठी'],
  };
  // For Marathi: only accept Marathi name keywords, never Hindi/English
  const byName = voices.find(v =>
    keywords[lang].some(kw => v.name.toLowerCase().includes(kw))
  );
  return byName || null;
}

function getVoicesForLang(voices: SpeechSynthesisVoice[], lang: Lang): SpeechSynthesisVoice[] {
  const keywords: Record<Lang, string[]> = {
    en: ['english'],
    hi: ['hindi', 'हिन्दी', 'हिंदी'],
    mr: ['marathi', 'मराठी'],
  };
  return voices.filter(v => {
    const vLang = v.lang.toLowerCase().replace('_', '-');
    return (
      vLang === lang ||
      vLang.startsWith(`${lang}-`) ||
      keywords[lang].some(kw => v.name.toLowerCase().includes(kw))
    );
  });
}

function showToast(msg: string) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 3200);
}

const ExaminationPage: React.FC<Props> = ({ state, apiMode, onLanguageChange, onComplete, onExit }) => {
  const { studentName, preferredLanguage, trade, selectedScenario } = state;
  const lang = preferredLanguage;
  const scenario = SCENARIOS[selectedScenario || 'motor'] || SCENARIOS.motor;

  const [questionIdx, setQuestionIdx]         = useState(0);
  const [dynamicQuestion, setDynamicQuestion] = useState<string | null>(null);
  const [allAnswers, setAllAnswers]           = useState<string[]>([]);
  const [conversation, setConversation]       = useState<Array<{ role: 'examiner' | 'learner'; text: string }>>([]);
  const [transcript, setTranscript]           = useState('');
  const [submitting, setSubmitting]           = useState(false);
  const [sessionId, setSessionId]             = useState<string | null>(null);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [examinerTyping, setExaminerTyping]   = useState(false);

  // Audio playback state machine
  const [audioStatus, setAudioStatus]         = useState<AudioStatus>('idle');
  const [audioError, setAudioError]           = useState<string | null>(null);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceInfo, setSelectedVoiceInfo] = useState<{ name: string; lang: string } | null>(null);
  const [lastErrorDetail, setLastErrorDetail] = useState<string | null>(null);
  const utteranceRef                          = useRef<SpeechSynthesisUtterance | null>(null);
  const audioRequestIdRef                     = useRef(0);
  const watchdogRef                           = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Speech recognition state machine
  const [recognitionStatus, setRecognitionStatus] = useState<RecognitionStatus>('idle');
  const [recognitionError, setRecognitionError]   = useState<string | null>(null);
  const recognitionRef                            = useRef<any>(null);
  const baseTranscriptRef                         = useRef('');
  const latestTranscriptRef                       = useRef('');

  const convEndRef     = useRef<HTMLDivElement>(null);
  const hasInitSession = useRef(false);

  const totalQ = scenario.questions.length;
  const currentQ = scenario.questions[questionIdx];
  const fallbackQuestionText = currentQ ? (currentQ[lang] || currentQ.en) : '';
  const questionText = dynamicQuestion || fallbackQuestionText;
  const questionHint = dynamicQuestion ? '' : (currentQ?.hint || '');
  const isLast = questionIdx >= totalQ - 1;

  useEffect(() => {
    latestTranscriptRef.current = transcript;
  }, [transcript]);

  useEffect(() => {
    setSpeechSupported(!!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition));

    if ('speechSynthesis' in window) {
      const refreshVoices = () => {
        const list = window.speechSynthesis.getVoices();
        setAvailableVoices(list);
      };
      refreshVoices();
      window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
      return () => {
        window.speechSynthesis.removeEventListener('voiceschanged', refreshVoices);
      };
    }
  }, []);

  useEffect(() => {
    if (hasInitSession.current) return;
    hasInitSession.current = true;

    if (apiMode === 'gemini') {
      startSession(scenario.id, studentName || 'Student', trade || 'electrician', LANG_CODE[lang])
        .then(data => setSessionId(data.sessionId))
        .catch(() => showToast('Could not connect to AI examiner. Using local demo flow.'));
    }

    const openingMessages: Record<Lang, string> = {
      en: `Hello! I am your practical examiner for "${scenario.title}". We will go through ${totalQ} exchanges. Speak or type your response naturally.`,
      hi: `नमस्ते! मैं "${scenario.title}" के लिए आपका व्यावहारिक परीक्षक हूँ। हम ${totalQ} प्रश्नों पर चर्चा करेंगे।`,
      mr: `नमस्कार! मी "${scenario.title}" साठी तुमचा प्रात्यक्षिक परीक्षक आहे. आपण ${totalQ} टप्प्यांत संवाद साधू.`,
    };
    setConversation([{ role: 'examiner', text: openingMessages[lang] }]);
  }, []); // eslint-disable-line

  useEffect(() => {
    convEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation]);

  // Cancel active TTS & reset state helper
  const stopAudioPlayback = useCallback((reason = 'reset') => {
    audioRequestIdRef.current += 1;
    if (watchdogRef.current) {
      clearTimeout(watchdogRef.current);
      watchdogRef.current = null;
    }
    if (utteranceRef.current) {
      utteranceRef.current.onstart = null;
      utteranceRef.current.onend = null;
      utteranceRef.current.onerror = null;
      utteranceRef.current.onpause = null;
      utteranceRef.current.onresume = null;
      utteranceRef.current = null;
    }
    if ('speechSynthesis' in window) {
      const s = window.speechSynthesis;
      console.debug('[HunarSuno TTS] cancel', {
        reason,
        nextReqId: audioRequestIdRef.current,
        speaking: s.speaking,
        pending: s.pending,
        paused: s.paused,
      });
      if (s.speaking || s.pending || s.paused) {
        s.cancel();
      }
    }
    setAudioStatus('idle');
    setAudioError(null);
  }, []);

  // Cancel active STT helper
  const stopRecognition = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onstart = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch { /* ok */ }
      recognitionRef.current = null;
    }
    setRecognitionStatus('idle');
  }, []);

  // Reset audio and recognition when question or language changes
  useEffect(() => {
    stopAudioPlayback(`change:${lang}:q${questionIdx}`);
    stopRecognition();
    setRecognitionError(null);
  }, [questionIdx, lang, stopAudioPlayback, stopRecognition]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      stopAudioPlayback('unmount');
      stopRecognition();
    };
  }, [stopAudioPlayback, stopRecognition]);

  // ---- Text-to-Speech State Machine (matches standalone diagnostic) ----
  const handleAudioAction = useCallback(() => {
    // ---- Premium Marathi TTS via Google Cloud Text-to-Speech ----
    // If Marathi is selected and a Chirp3 HD voice is configured in localStorage,
    // use the server-side /api/tts endpoint for high-quality playback.
    if (lang === 'mr') {
      const savedVoice = localStorage.getItem('marathiTtsVoice');
      const isChirp3HdVoice = savedVoice && /^mr-IN-Chirp3-HD-.+$/.test(savedVoice);

      if (isChirp3HdVoice && 'fetch' in window) {
        // Use premium Cloud TTS playback
        handlePremiumMarathiTts(savedVoice);
        return;
      }
      // Fall through to browser-native TTS if no premium voice configured
    }

    // ---- Original browser-native TTS State Machine ----
    if (!('speechSynthesis' in window)) {
      const msg = 'Speech synthesis is not supported in this browser.';
      setLastErrorDetail(msg);
      setAudioStatus('error');
      setAudioError(msg);
      return;
    }

    const synth = window.speechSynthesis;

    if (audioStatus === 'loading') {
      return;
    }

    if (audioStatus === 'playing') {
      synth.pause();
      setAudioStatus('paused');
      return;
    }

    if (audioStatus === 'paused') {
      synth.resume();
      setAudioStatus('playing');
      return;
    }

    // Idle, Completed, or Error -> Start fresh playback synchronously inside click handler
    const reqId = ++audioRequestIdRef.current;
    if (watchdogRef.current) {
      clearTimeout(watchdogRef.current);
      watchdogRef.current = null;
    }

    setAudioStatus('loading');
    setAudioError(null);
    setLastErrorDetail(null);

    if (utteranceRef.current) {
      utteranceRef.current.onstart = null;
      utteranceRef.current.onend = null;
      utteranceRef.current.onerror = null;
      utteranceRef.current.onpause = null;
      utteranceRef.current.onresume = null;
      utteranceRef.current = null;
    }

    if (synth.speaking || synth.pending || synth.paused) {
      synth.cancel();
    }

    const locale = LANG_CODE[lang];
    const voices = synth.getVoices();

    // Update voice list if it changed; also trigger refresh if initially empty
    if (voices.length > 0 && voices.length !== availableVoices.length) {
      setAvailableVoices(voices);
    }

    // If voice list is still empty after initial getVoices, we must wait for voiceschanged.
    // Do NOT show "no voice" error yet — Chrome may populate voices asynchronously.
    const voicesReady = voices.length > 0;

    const matchedVoice = voicesReady
      ? findMatchingVoice(voices, locale, lang)
      : null;

    setSelectedVoiceInfo(matchedVoice ? { name: matchedVoice.name, lang: matchedVoice.lang } : null);

    console.debug('[HunarSuno TTS] click', {
      reqId,
      lang,
      locale,
      text: questionText,
      voiceName: matchedVoice?.name || 'browser-default',
      voiceURI: matchedVoice?.voiceURI || 'none',
      voiceLang: matchedVoice?.lang || 'none',
      speaking: synth.speaking,
      pending: synth.pending,
      paused: synth.paused,
    });

    if (!questionText || !questionText.trim()) {
      setAudioStatus('error');
      setAudioError('No question text available to speak.');
      return;
    }

    // If no compatible voice is found yet (voices still loading), do NOT immediately error.
    // For Hindi/Marathi: wait for voiceschanged to fire and refresh the list.
    // For English: proceed with browser default even if no explicit voice matched.
    if (lang !== 'en' && !matchedVoice && !voicesReady) {
      // Voice list is still loading — do not show error. Proceed with speak() and
      // let the browser attempt default voice; onerror will report real issues.
      // We still create the utterance below; the browser will use its default if no voice matches.
    }

    const utt = new SpeechSynthesisUtterance(questionText);
    utt.lang = locale;
    utt.volume = 1.0;
    utt.rate = 1.0;
    utt.pitch = 1.0;
    if (matchedVoice) {
      utt.voice = matchedVoice;
    }

    // Watchdog: if browser never fires onstart within 8s, exit loading state cleanly
    watchdogRef.current = setTimeout(() => {
      if (reqId !== audioRequestIdRef.current) return;
      watchdogRef.current = null;
      setAudioStatus(prev => {
        if (prev !== 'loading') return prev;
        setLastErrorDetail(`Watchdog timeout (reqId=${reqId}, onstart did not fire within 8000ms)`);
        setAudioError(`Speech playback did not start for ${locale}. Please try again.`);
        return 'error';
      });
    }, 8000);

    utt.onstart = () => {
      if (reqId !== audioRequestIdRef.current) return;
      if (watchdogRef.current) {
        clearTimeout(watchdogRef.current);
        watchdogRef.current = null;
      }
      console.debug('[HunarSuno TTS] onstart', {
        reqId,
        lang,
        locale: utt.lang,
        voiceName: utt.voice?.name || 'browser-default',
        speaking: synth.speaking,
        pending: synth.pending,
        paused: synth.paused,
      });
      setAudioStatus('playing');
    };
    utt.onpause = () => {
      if (reqId !== audioRequestIdRef.current) return;
      setAudioStatus('paused');
    };
    utt.onresume = () => {
      if (reqId !== audioRequestIdRef.current) return;
      setAudioStatus('playing');
    };
    utt.onend = () => {
      if (reqId !== audioRequestIdRef.current) return;
      if (watchdogRef.current) {
        clearTimeout(watchdogRef.current);
        watchdogRef.current = null;
      }
      console.debug('[HunarSuno TTS] onend', { reqId, lang, locale: utt.lang });
      utteranceRef.current = null;
      setAudioStatus('completed');
    };
    utt.onerror = (e: SpeechSynthesisErrorEvent) => {
      if (reqId !== audioRequestIdRef.current) return;
      if (watchdogRef.current) {
        clearTimeout(watchdogRef.current);
        watchdogRef.current = null;
      }
      if (e.error === 'canceled') return;

      console.error('[HunarSuno TTS] onerror', {
        reqId,
        error: e.error,
        lang,
        locale: utt.lang,
        text: utt.text,
        voiceName: utt.voice?.name || 'browser-default',
        voiceURI: utt.voice?.voiceURI || 'none',
        voiceLang: utt.voice?.lang || 'none',
        speaking: synth.speaking,
        pending: synth.pending,
        paused: synth.paused,
      });

      utteranceRef.current = null;
      setLastErrorDetail(`reqId=${reqId}: ${e.error || 'unknown'} (locale: ${utt.lang}, voice: ${utt.voice?.name || 'default'})`);

      const errorMessages: Record<string, string> = {
        'interrupted': 'Playback was interrupted.',
        'language-unavailable': `No compatible ${LANG_NAME[lang]} (${locale}) voice is available on this device.`,
        'voice-unavailable': `Selected ${LANG_NAME[lang]} voice is unavailable.`,
        'network': 'Browser speech service unavailable due to a network error.',
        'not-allowed': 'Audio playback was blocked by the browser. Please click Listen to Question again.',
        'synthesis-failed': `Speech synthesis failed for ${LANG_NAME[lang]} (${locale}).`,
        'synthesis-unavailable': 'Browser speech synthesis service is unavailable.',
      };

      setAudioStatus('error');
      setAudioError(errorMessages[e.error] || `Speech synthesis failed (${e.error || 'unknown error'}).`);
    };

    utteranceRef.current = utt;
    console.debug('[HunarSuno TTS] before speak()', {
      reqId,
      locale: utt.lang,
      voiceName: utt.voice?.name || 'browser-default',
      speaking: synth.speaking,
      pending: synth.pending,
      paused: synth.paused,
    });
    synth.speak(utt);
  }, [audioStatus, lang, questionText, availableVoices]);

  // ---- Premium Marathi TTS via Google Cloud ----
  const handlePremiumMarathiTts = useCallback((voiceName: string) => {
    setAudioStatus('loading');
    setAudioError(null);
    setLastErrorDetail(null);

    fetch('/api/tts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text: questionText,
        languageCode: 'mr-IN',
        voiceName,
        speakingRate: 0.95,
      }),
    })
      .then(async (res) => {
        if (!res.ok) {
          const errTxt = await res.text().catch(() => 'Unknown error');
          throw new Error(`TTS API error ${res.status}: ${errTxt}`);
        }
        return res.json();
      })
      .then((data) => {
        if (!data.audioBase64) {
          throw new Error('No audio content from TTS API');
        }

        // Create audio blob from base64 and play
        const audioBytes = Uint8Array.from(atob(data.audioBase64), (c) => c.charCodeAt(0));
        const blob = new Blob([audioBytes], { type: 'audio/mp3' });
        const url = URL.createObjectURL(blob);

        const audioElem = document.createElement('audio');
        audioElem.src = url;
        audioElem.type = 'audio/mp3';
        audioElem.volume = 1.0;

        // Audio event handlers
        audioElem.oncanplaythrough = () => {
          // Don't auto-play; user click initiated it
          setAudioStatus('playing');
          URL.revokeObjectURL(url);
        };

        audioElem.onplay = () => {
          setAudioStatus('playing');
        };

        audioElem.onpause = () => {
          setAudioStatus('paused');
        };

        audioElem.onresume = () => {
          // No onresume on HTMLAudioElement; onpause handles pause
          setAudioStatus('paused');
        };

        audioElem.onended = () => {
          setAudioStatus('completed');
          utteranceRef.current = null;
          URL.revokeObjectURL(url);
        };

        audioElem.onerror = (e) => {
          setAudioStatus('error');
          setAudioError('Failed to play TTS audio.');
          URL.revokeObjectURL(url);
        };

        // Play the audio
        const playPromise = audioElem.play();
        if (playPromise !== undefined) {
          playPromise.then(() => {
            setAudioStatus('playing');
          }).catch((e) => {
            setAudioStatus('error');
            setAudioError('Playback was blocked or failed.');
          });
        } else {
          setAudioStatus('playing');
        }

        // Store reference for potential pause/resume control
        // We'll use the audio element's native pause/play
      })
      .catch((err) => {
        console.error('[HunarSuno TTS] Premium TTS error:', err);
        setAudioStatus('error');
        setAudioError(err.message || 'Premium TTS synthesis failed.');
      });
  }, [questionText]);

  // ---- Speech Recognition State Machine ----
  const handleMicAction = useCallback(() => {
    const Recognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Recognition) {
      setRecognitionStatus('error');
      setRecognitionError('Speech recognition is not supported in this browser. Please type your answer.');
      return;
    }

    // Prevent duplicate starts and handle active states — order matters
    if (recognitionStatus === 'listening') {
      setRecognitionStatus('processing');
      try {
        recognitionRef.current?.stop();
      } catch {
        setRecognitionStatus('idle');
      }
      return;
    }

    if (recognitionStatus === 'requesting' || recognitionStatus === 'processing') {
      return;
    }

    // Start new recognition session
    setRecognitionError(null);
    setRecognitionStatus('requesting');
    baseTranscriptRef.current = latestTranscriptRef.current.trim();

    const rec = new Recognition();
    recognitionRef.current = rec;
    rec.lang = LANG_CODE[lang];
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    let sessionFinal = '';

    rec.onstart = () => {
      setRecognitionStatus('listening');
    };

    rec.onresult = (e: any) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const piece = e.results[i][0]?.transcript || '';
        if (e.results[i].isFinal) {
          sessionFinal += (sessionFinal ? ' ' : '') + piece.trim();
        } else {
          interim += piece;
        }
      }
      // Preserve existing typed answer — only merge recognition results if they have content
      const prefix = baseTranscriptRef.current;
      const finalWithPrefix = sessionFinal.trim()
        ? [prefix, sessionFinal].filter(Boolean).join(' ')
        : prefix || '';
      const fullText = interim.trim()
        ? [finalWithPrefix, interim].filter(Boolean).join(' ')
        : finalWithPrefix || '';
      setTranscript(fullText);
    };

    rec.onspeechend = () => {
      setRecognitionStatus(prev => (prev === 'listening' ? 'processing' : prev));
    };

    rec.onerror = (e: any) => {
      recognitionRef.current = null;
      setRecognitionStatus('error');
      if (e.error === 'not-allowed' || e.error === 'denied') {
        setRecognitionError('Microphone permission denied. Please allow microphone access in your browser settings or type your answer.');
      } else if (e.error === 'no-speech') {
        setRecognitionError('No speech detected. Please speak clearly and try again, or type your answer.');
      } else if (e.error === 'audio-capture') {
        setRecognitionError('No microphone found. Connect a microphone or type your answer.');
      } else if (e.error === 'network') {
        setRecognitionError('Speech recognition network error. Check your connection or type your answer.');
      } else if (e.error === 'invalid-state') {
        setRecognitionError('Could not start microphone. The recognition session may have been terminated.');
      } else {
        setRecognitionError('Voice input stopped. Please try again or type your answer.');
      }
    };

    rec.onend = () => {
      recognitionRef.current = null;
      setRecognitionStatus(prev => {
        if (prev === 'error') return 'error';
        return latestTranscriptRef.current.trim() ? 'completed' : 'idle';
      });
    };

    try {
      rec.start();
    } catch (e) {
      recognitionRef.current = null;
      setRecognitionStatus('error');
      if ((e as any).error === 'invalid-state' || (e as any).error === 'InvalidStateError') {
        setRecognitionError('Could not start microphone. The recognition session may have been terminated.');
      } else {
        setRecognitionError('Could not start the microphone. Please try again or type your answer.');
      }
    }
  }, [recognitionStatus, lang]);

  const clearAnswer = () => {
    stopRecognition();
    setTranscript('');
    setRecognitionError(null);
  };

  const handleExit = () => {
    stopAudioPlayback();
    stopRecognition();
    onExit();
  };

  const submitAnswer = useCallback(async () => {
    const answer = transcript.trim();
    if (answer.length < 3) {
      showToast('Please speak or type a little more before submitting.');
      return;
    }
    if (submitting) return;

    stopAudioPlayback();
    stopRecognition();
    setSubmitting(true);

    const newAnswers = [...allAnswers, answer];
    setAllAnswers(newAnswers);
    setTranscript('');
    setRecognitionError(null);
    setConversation(prev => [...prev, { role: 'learner', text: answer }]);
    setExaminerTyping(true);

    const isLastQuestion = questionIdx >= totalQ - 1;

    if (!isLastQuestion) {
      let examinerReply = '';
      let usedGemini = false;

      if (apiMode === 'gemini' && sessionId) {
        try {
          const result = await fetchTurn(sessionId, answer, LANG_CODE[lang]);
          if (result?.response) {
            examinerReply = result.response;
            usedGemini = true;
          }
        } catch {
          examinerReply = DEMO_FOLLOWUPS[lang][questionIdx % DEMO_FOLLOWUPS[lang].length];
        }
      } else {
        await new Promise(r => setTimeout(r, 650));
        examinerReply = DEMO_FOLLOWUPS[lang][questionIdx % DEMO_FOLLOWUPS[lang].length];
      }

      setExaminerTyping(false);
      setConversation(prev => [...prev, { role: 'examiner', text: examinerReply }]);
      setDynamicQuestion(usedGemini ? examinerReply : null);
      setQuestionIdx(prev => prev + 1);
      setSubmitting(false);
    } else {
      let assessment: Assessment;

      if (apiMode === 'gemini' && sessionId) {
        try {
          const result = await fetchTurn(sessionId, answer, LANG_CODE[lang]);
          if (result?.assessment) {
            const a = result.assessment;
            assessment = {
              score: a.score,
              message: a.message || 'Practice complete',
              checks: a.checks || [],
              missedSafety: a.missedSafety || false,
              criticalSafetyMistakes: a.criticalSafetyMistakes || [],
              strengths: a.strengths || [],
              areasForImprovement: a.areasForImprovement || [],
              recommendedNextScenario: a.recommendedNextScenario || scenario.id,
              instructorReview: a.instructorReview || '',
            };
          } else {
            assessment = evaluateAnswers(newAnswers, scenario);
          }
        } catch {
          assessment = evaluateAnswers(newAnswers, scenario);
        }
      } else {
        await new Promise(r => setTimeout(r, 900));
        assessment = evaluateAnswers(newAnswers, scenario);
      }

      const closingMessages: Record<Lang, string> = {
        en: `Thank you for completing this practice session. Your score is ${assessment.score}%. ${assessment.message}.`,
        hi: `इस अभ्यास सत्र को पूरा करने के लिए धन्यवाद। आपका स्कोर ${assessment.score}% है। ${assessment.message}.`,
        mr: `हे अभ्यास सत्र पूर्ण केल्याबद्दल धन्यवाद. तुमचा स्कोर ${assessment.score}% आहे. ${assessment.message}.`,
      };

      setExaminerTyping(false);
      setConversation(prev => [...prev, { role: 'examiner', text: closingMessages[lang] }]);
      setSubmitting(false);

      await new Promise(r => setTimeout(r, 900));
      onComplete(assessment, scenario.id, scenario.title);
    }
  }, [transcript, submitting, allAnswers, questionIdx, totalQ, apiMode, sessionId, lang, scenario, onComplete, stopAudioPlayback, stopRecognition]);

  const progressPct = Math.round(((questionIdx + 1) / totalQ) * 100);

  // Audio button label & status text
  const audioLabel: Record<AudioStatus, string> = {
    idle:      'Listen to Question',
    loading:   'Preparing audio...',
    playing:   'Pause Audio',
    paused:    'Resume Audio',
    completed: 'Replay Question',
    error:     'Retry Audio',
  };

  const audioStatusText: Record<AudioStatus, string> = {
    idle:      `Ready · ${LANG_NAME[lang]} (${LANG_CODE[lang]})`,
    loading:   'Preparing voice playback',
    playing:   'Speaking...',
    paused:    'Audio paused',
    completed: 'Audio completed',
    error:     'Audio playback unavailable',
  };

  // Mic button label & status text
  const micLabel: Record<RecognitionStatus, string> = {
    idle:       'Speak Answer',
    requesting: 'Starting microphone...',
    listening:  'Listening...',
    processing: 'Processing speech...',
    completed:  'Speak Answer',
    error:      'Speak Answer',
  };

  const micStatusText: Record<RecognitionStatus, string> = {
    idle:       speechSupported ? `Ready (${LANG_CODE[lang]})` : 'Voice unavailable',
    requesting: 'Starting microphone...',
    listening:  `Listening (${LANG_NAME[lang]})...`,
    processing: 'Processing speech...',
    completed:  'Transcript ready — edit or submit',
    error:      'Microphone error',
  };

  return (
    <div className="exam-page">
      <header className="exam-header">
        <div className="container exam-header-inner">
          <div className="exam-title-block">
            <div className="exam-eyebrow">
              {apiMode === 'gemini' ? 'Gemini AI Practice Room' : 'Offline Demo Practice Room'} · {trade || 'Electrician'}
            </div>
            <div className="exam-scenario-name">{scenario.title}</div>
          </div>

          <div className="exam-progress-block">
            {onLanguageChange && (
              <select
                aria-label="Examination language"
                value={lang}
                onChange={e => onLanguageChange(e.target.value as Lang)}
                className="nav-lang-select"
              >
                <option value="en">EN</option>
                <option value="hi">HI</option>
                <option value="mr">MR</option>
              </select>
            )}
            <span className="exam-q-label">Exchange {questionIdx + 1} / {totalQ}</span>
            <div style={{ width: 110 }}>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${progressPct}%` }} />
              </div>
            </div>
            <span className={`ai-mode-pill ${apiMode === 'gemini' ? 'gemini' : 'demo'}`}>
              <span className="status-dot" style={{ background: apiMode === 'gemini' ? 'var(--green)' : 'var(--amber)' }} />
              <span className="ai-mode-text">{apiMode === 'gemini' ? 'Gemini AI Connected' : 'Offline Demo Mode'}</span>
            </span>
            <button className="btn btn-ghost btn-sm" onClick={handleExit} aria-label="Exit practice">
              Exit
            </button>
          </div>
        </div>
      </header>

      <div className="exam-body">
        <div className="container">
          <div className="exam-layout">
            {/* Main column */}
            <div className="conv-col">
              {/* Double-Bezel Examiner card */}
              <div className="double-bezel">
                <div className="double-bezel-core" style={{ padding: '1.5rem' }}>
                  <div className="examiner-row">
                    <div className="examiner-avatar">HS</div>
                    <div className="examiner-info">
                      <div className="examiner-name">HunarSuno Examiner</div>
                      <div className="examiner-lang">{LANG_NAME[lang]} · {apiMode === 'gemini' ? 'Powered by Google Gemini' : 'Offline Demo Flow'}</div>
                    </div>
                    <div className="examiner-status">
                      <span className="status-dot" />
                      Ready
                    </div>
                  </div>

                  <div>
                    <div className="question-tag-pill">QUESTION {questionIdx + 1} OF {totalQ}</div>
                    <p className="question-text">{questionText}</p>
                    {questionHint && <p className="question-hint">{questionHint}</p>}
                  </div>

                  <div className="question-actions" style={{ flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className={`btn btn-sm audio-action-btn ${audioStatus}`}
                      onClick={handleAudioAction}
                      disabled={audioStatus === 'loading'}
                      aria-label={audioLabel[audioStatus]}
                    >
                      {audioStatus === 'loading' && (
                        <span className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} aria-hidden="true" />
                      )}
                      {audioStatus === 'playing' && (
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                          <rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>
                        </svg>
                      )}
                      {(audioStatus === 'idle' || audioStatus === 'paused' || audioStatus === 'completed' || audioStatus === 'error') && (
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                          <polygon points="5 3 19 12 5 21 5 3"/>
                        </svg>
                      )}
                      <span>{audioLabel[audioStatus]}</span>
                    </button>

                    <div className={`audio-status-badge ${audioStatus}`} aria-live="polite">
                      {audioStatus === 'playing' && (
                        <span className="voice-wave" aria-hidden="true"><span /><span /><span /><span /></span>
                      )}
                      <span>{audioStatusText[audioStatus]}</span>
                    </div>
                  </div>

                  {audioStatus === 'error' && audioError && (
                    <div className="voice-inline-error" role="alert">
                      <span>{audioError}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Voice / answer card */}
              <div className="voice-card">
                <div className="voice-label-row">
                  <div className="voice-label">Your Answer</div>
                  <div className={`voice-rec-indicator ${recognitionStatus}`} aria-live="polite">
                    {recognitionStatus === 'listening' && (
                      <span className="voice-wave" aria-hidden="true"><span /><span /><span /><span /></span>
                    )}
                    {(recognitionStatus === 'requesting' || recognitionStatus === 'processing') && (
                      <span className="spinner" style={{ width: 12, height: 12, borderWidth: 2 }} aria-hidden="true" />
                    )}
                    {(recognitionStatus === 'idle' || recognitionStatus === 'completed' || recognitionStatus === 'error') && (
                      <div className="rec-pulse" />
                    )}
                    <span>{micStatusText[recognitionStatus]}</span>
                  </div>
                </div>

                <textarea
                  className="voice-textarea"
                  id="answer-input"
                  placeholder={
                    recognitionStatus === 'listening'
                      ? `Listening in ${LANG_NAME[lang]}… speak your answer…`
                      : speechSupported
                      ? 'Tap Speak Answer to record, or type your answer here…'
                      : 'Type your answer here…'
                  }
                  value={transcript}
                  onChange={e => setTranscript(e.target.value)}
                  aria-label="Your answer"
                  rows={4}
                />

                <div className="voice-controls">
                  {speechSupported ? (
                    <button
                      type="button"
                      className={`mic-btn ${recognitionStatus === 'listening' ? 'listening' : recognitionStatus === 'requesting' || recognitionStatus === 'processing' ? 'busy' : 'idle'}`}
                      onClick={handleMicAction}
                      disabled={recognitionStatus === 'requesting' || recognitionStatus === 'processing'}
                      aria-label={micLabel[recognitionStatus]}
                      aria-pressed={recognitionStatus === 'listening'}
                    >
                      {(recognitionStatus === 'requesting' || recognitionStatus === 'processing') ? (
                        <span className="spinner" style={{ width: 15, height: 15, borderWidth: 2 }} aria-hidden="true" />
                      ) : (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M12 2a3 3 0 0 1 3 3v7a3 3 0 0 1-6 0V5a3 3 0 0 1 3-3z"/>
                          <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
                          <line x1="12" x2="12" y1="19" y2="22"/>
                        </svg>
                      )}
                      <span>{micLabel[recognitionStatus]}</span>
                    </button>
                  ) : (
                    <span className="mic-btn unsupported" title="Speech recognition unsupported">
                      Voice unavailable
                    </span>
                  )}
                  <span className="or-divider">or type above</span>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={clearAnswer} disabled={!transcript && !recognitionError}>
                    Clear
                  </button>
                </div>

                {recognitionError && (
                  <div className="voice-inline-error" role="alert">
                    <span>{recognitionError}</span>
                  </div>
                )}

                {transcript && (
                  <div style={{ marginTop: '0.75rem', fontSize: '0.775rem', color: 'var(--muted)' }}>
                    You can edit your transcript before submitting.
                  </div>
                )}

                <hr className="divider" />

                <div className="conv-footer">
                  <div className="conv-privacy">
                    <span>Your practice stays on this device</span>
                  </div>
                  <button
                    className="btn btn-primary btn-island"
                    onClick={submitAnswer}
                    disabled={submitting || transcript.trim().length < 3}
                    aria-label={isLast ? 'Submit and get feedback' : 'Submit and next question'}
                  >
                    {submitting ? (
                      <>
                        <div className="spinner" style={{ width: 16, height: 16, borderWidth: 2, borderTopColor: '#fff' }} />
                        <span>Processing…</span>
                      </>
                    ) : (
                      <>
                        <span>{isLast ? 'See My Feedback' : 'Next Question'}</span>
                        <span className="btn-island-circle">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Conversation history */}
              {conversation.length > 0 && (
                <div>
                  <p style={{ fontSize: '0.8rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--muted)', marginBottom: '0.75rem' }}>
                    Session conversation
                  </p>
                  <div className="conv-history">
                    {conversation.map((msg, i) => (
                      <div key={i} className={`conv-bubble ${msg.role}`}>
                        <div className="conv-bubble-avatar">
                          {msg.role === 'examiner' ? 'HS' : (studentName || 'You').slice(0, 2).toUpperCase()}
                        </div>
                        <div className="conv-bubble-text">{msg.text}</div>
                      </div>
                    ))}
                    {examinerTyping && (
                      <div className="conv-bubble examiner">
                        <div className="conv-bubble-avatar">HS</div>
                        <div className="conv-bubble-text" style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                          <span style={{ animation: 'pulse-rec 0.8s ease infinite 0s', display: 'inline-block', width: 7, height: 7, borderRadius: '50%', background: 'var(--blue)' }} />
                          <span style={{ animation: 'pulse-rec 0.8s ease infinite 0.2s', display: 'inline-block', width: 7, height: 7, borderRadius: '50%', background: 'var(--blue)' }} />
                          <span style={{ animation: 'pulse-rec 0.8s ease infinite 0.4s', display: 'inline-block', width: 7, height: 7, borderRadius: '50%', background: 'var(--blue)' }} />
                        </div>
                      </div>
                    )}
                    <div ref={convEndRef} />
                  </div>
                </div>
              )}
            </div>

            {/* Coach column */}
            <aside className="coach-col">
              <div className="coach-card">
                <h3>Think out loud</h3>
                <p>Good technicians explain not just <em>what</em> they do, but <em>why</em>. Mention safety steps, tools and the order of your actions.</p>
              </div>

              <div className="coach-card checklist-card">
                <h3>What we're listening for</h3>
                <ul>
                  <li><span className="checklist-num">01</span>Safety-first thinking</li>
                  <li><span className="checklist-num">02</span>Correct isolation steps</li>
                  <li><span className="checklist-num">03</span>Logical diagnosis</li>
                  <li><span className="checklist-num">04</span>Suitable tools and checks</li>
                  <li><span className="checklist-num">05</span>Clear explanation</li>
                </ul>
                <p style={{ fontSize: '0.775rem', color: 'var(--muted)', marginTop: '0.75rem' }}>Practice criteria only — not an official trade certification rubric.</p>
              </div>

              <div className="scenario-info-card">
                <div className="scenario-info-title">Scenario</div>
                <p style={{ fontSize: '0.8375rem', color: 'var(--navy)', fontWeight: 600, marginBottom: '0.5rem' }}>{scenario.title}</p>
                <p style={{ fontSize: '0.8rem', color: 'var(--muted)', marginBottom: '0.875rem' }}>{scenario.description}</p>
                <div className="scenario-info-title" style={{ marginBottom: '0.5rem' }}>Safety reminders</div>
                <div className="safety-list">
                  {scenario.safety.map(s => (
                    <div key={s} className="safety-item">{s}</div>
                  ))}
                </div>
              </div>

              <div style={{ background: 'var(--line-soft)', borderRadius: 'var(--r)', padding: '1rem 1.1rem', fontSize: '0.775rem', color: 'var(--muted)' }}>
                Microphone access is optional. If voice input is unavailable, type your answer instead. No audio is stored by HunarSuno.
              </div>

              {/* Collapsible Voice Diagnostics Panel */}
              <details className="coach-card" style={{ fontSize: '0.775rem' }}>
                <summary style={{ cursor: 'pointer', fontWeight: 700, color: 'var(--navy)', userSelect: 'none' }}>
                  Voice Diagnostics
                </summary>
                <div style={{ marginTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '6px', color: 'var(--muted)' }}>
                  <div><strong>Language:</strong> {LANG_NAME[lang]} ({LANG_NATIVE[lang]})</div>
                  <div><strong>Requested locale:</strong> {LANG_CODE[lang]}</div>
                  <div><strong>TTS supported:</strong> {'speechSynthesis' in window ? 'Yes' : 'No'}</div>
                  <div><strong>STT supported:</strong> {speechSupported ? 'Yes' : 'No'}</div>
                  <div><strong>Available voices:</strong> {availableVoices.length}</div>
                  <div>
                    <strong>Hindi voices:</strong>{' '}
                    {getVoicesForLang(availableVoices, 'hi').map(v => `${v.name} (${v.lang})`).join(', ') || 'None detected'}
                  </div>
                  <div>
                    <strong>Marathi voices:</strong>{' '}
                    {getVoicesForLang(availableVoices, 'mr').map(v => `${v.name} (${v.lang})`).join(', ') || 'None detected'}
                  </div>
                  <div>
                    <strong>Selected voice:</strong>{' '}
                    {selectedVoiceInfo ? `${selectedVoiceInfo.name} (${selectedVoiceInfo.lang})` : 'Browser default'}
                  </div>
                  <div><strong>Audio state:</strong> {audioStatus}</div>
                  <div><strong>Mic state:</strong> {recognitionStatus}</div>
                  <div><strong>Last error:</strong> {lastErrorDetail || 'None'}</div>
                </div>
              </details>
            </aside>
          </div>
        </div>
      </div>

      <div id="toast" role="alert" aria-live="polite" />
    </div>
  );
};

export default ExaminationPage;
