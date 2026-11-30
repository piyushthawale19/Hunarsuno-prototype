const express = require('express');
const path = require('path');
const cors = require('cors');
const { TextToSpeechClient } = require('@google-cloud/text-to-speech');

// Load env early
require('dotenv').config();

// Initialize Text-to-Speech client (uses Application Default Credentials or GOOGLE_APPLICATION_CREDENTIALS)
const ttsClient = new TextToSpeechClient();

// Chirp 3 HD Marathi voice options
const MARATHI_CHIRP3_HD_VOICES = {
  female: {
    aoede: 'mr-IN-Chirp3-HD-Aoede',
    laomedeia: 'mr-IN-Chirp3-HD-Laomedeia',
  },
  male: {
    achird: 'mr-IN-Chirp3-HD-Achird',
    fenrir: 'mr-IN-Chirp3-HD-Fenrir',
  },
};

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
});

// ---- Scenario definitions (server-side) ----
const scenarios = {
  motor: {
    id: 'motor',
    title: 'Motor Overheating',
    difficulty: 'Foundation',
    description: 'A workshop motor has become unusually hot and is making a grinding noise.',
    objectives: ['Identify overheating signs', 'Apply safety isolation', 'Diagnose probable causes', 'Select correct inspection tools'],
    safety: ['Isolate power supply before inspection', 'Keep clear of moving parts', 'Verify equipment is safe to handle'],
    criteria: [
      { id: 'stop',     title: 'Stops the machine and keeps people clear',      terms: ['stop', 'switch off', 'halt', 'clear', 'isolate', 'isolate power'] },
      { id: 'isolate',  title: 'Isolates and verifies the electrical supply',   terms: ['isolate', 'lockout', 'lock out', 'tag out', 'power supply', 'voltage', 'verify', 'supply off', 'check power'] },
      { id: 'diagnose', title: 'Considers logical causes of overheating or noise', terms: ['overload', 'load', 'bearing', 'friction', 'ventilation', 'fan', 'lubrication', 'alignment', 'dust', 'cooling'] },
      { id: 'tools',    title: 'Mentions appropriate inspection tools',          terms: ['multimeter', 'clamp meter', 'thermal', 'thermometer', 'insulation tester', 'megger', 'ammeter'] },
      { id: 'explain',  title: 'Explains the reason for the steps',             terms: ['because', 'so that', 'to prevent', 'reason', 'in order to', 'ensure'] },
    ],
  },
  wiring: {
    id: 'wiring',
    title: 'Safe Wiring Inspection',
    difficulty: 'Foundation',
    description: 'A wall socket is sparking intermittently.',
    objectives: ['Prioritise people and fire safety', 'Isolate the circuit correctly', 'Inspect for damage or loose connections', 'Escalate unsafe work'],
    safety: ['Stop use of the socket immediately', 'Isolate the circuit at the breaker', 'Verify supply is off before inspection'],
    criteria: [
      { id: 'stop',     title: 'Keeps people away and stops use of the socket', terms: ['stop', 'do not use', 'keep away', 'keep clear', 'clear area'] },
      { id: 'isolate',  title: 'Safely isolates and verifies the circuit',      terms: ['isolate', 'breaker', 'mcb', 'switch off', 'voltage', 'verify', 'lockout', 'circuit breaker', 'mains'] },
      { id: 'diagnose', title: 'Checks for damage or loose connections',         terms: ['insulation', 'wire', 'wiring', 'loose', 'connection', 'terminal', 'damage', 'burn', 'scorch'] },
      { id: 'tools',    title: 'Uses suitable testing and inspection tools',     terms: ['tester', 'multimeter', 'voltage tester', 'insulated', 'test lamp', 'probe'] },
      { id: 'explain',  title: 'Escalates unsafe or uncertain work',             terms: ['supervisor', 'qualified', 'electrician', 'report', 'help', 'escalate', 'inform', 'notify'] },
    ],
  },
};

// ---- Health check ----
app.get('/api/health', (req, res) => {
  const geminiConnected = !!process.env.GEMINI_API_KEY;
  res.json({
    status: 'ok',
    application: 'HunarSuno',
    version: '2.0.0',
    geminiConnected,
    apiMode: geminiConnected ? 'gemini' : 'demo',
    timestamp: new Date().toISOString(),
  });
});

// ---- Scenarios ----
app.get('/api/scenarios', (req, res) => {
  res.json(Object.values(scenarios).map(s => ({
    id: s.id,
    title: s.title,
    difficulty: s.difficulty,
    description: s.description,
    objectives: s.objectives,
    safety: s.safety,
  })));
});

// ---- Session management ----
const sessions = {};

app.post('/api/session/start', (req, res) => {
  const { studentName, trade, language, scenarioId } = req.body;

  if (!scenarios[scenarioId]) {
    return res.status(400).json({ error: 'Invalid scenario ID', validScenarios: Object.keys(scenarios) });
  }

  const sessionId = Date.now() + '-' + Math.random().toString(36).substr(2, 9);

  sessions[sessionId] = {
    id: sessionId,
    studentName: studentName || 'Student',
    trade: trade || 'electrician',
    language: language || 'en-IN',
    scenarioId,
    scenario: scenarios[scenarioId],
    questionsAsked: 0,
    maxQuestions: 5,
    answers: [],
    conversation: [],
    startedAt: new Date().toISOString(),
  };

  res.json({
    sessionId,
    scenario: {
      id: scenarios[scenarioId].id,
      title: scenarios[scenarioId].title,
      description: scenarios[scenarioId].description,
    },
  });
});

// Follow-up questions per language
const FOLLOWUPS = {
  'en-IN': [
    'Can you tell me more about why you chose that approach?',
    'What safety considerations did you keep in mind?',
    'What other possible causes should you investigate?',
    'Which tools would help you verify the issue?',
  ],
  'hi-IN': [
    'आपने यह तरीका क्यों चुना, क्या आप और बता सकते हैं?',
    'आपने किन सुरक्षा बातों का ध्यान रखा?',
    'और कौन से संभावित कारण जाँचे जाने चाहिए?',
    'समस्या सत्यापित करने के लिए कौन से उपकरण उपयुक्त होंगे?',
  ],
  'mr-IN': [
    'तुम्ही हा दृष्टिकोन का निवडला हे अधिक सांगता का?',
    'तुम्ही कोणती सुरक्षा बाबी लक्षात ठेवल्या?',
    'आणखी कोणती संभाव्य कारणे तपासली पाहिजेत?',
    'समस्या सत्यापित करण्यासाठी कोणती साधने उपयुक्त ठरतील?',
  ],
};

function evaluateSession(session) {
  const combined = session.answers.join(' ').toLowerCase();
  const criteria = session.scenario.criteria || [];

  const checks = criteria.map(c => ({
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
    criticalSafetyMistakes: missedSafety ? ['Failed to mention electrical isolation / lockout procedure'] : [],
    strengths: checks.filter(c => c.passed).map(c => c.title),
    areasForImprovement: checks.filter(c => !c.passed).map(c => c.title),
    recommendedNextScenario: session.scenarioId === 'motor' ? 'wiring' : 'motor',
    instructorReview: missedSafety
      ? 'Review electrical isolation and lockout-tagout procedures with your trainer before the next attempt.'
      : 'You demonstrated good safety awareness. Continue practising to improve thoroughness.',
  };
}

app.post('/api/session/turn', async (req, res) => {
  const { sessionId, answer, language } = req.body;

  const session = sessions[sessionId];
  if (!session) {
    return res.status(404).json({ error: 'Session not found or expired' });
  }

  if (!answer || typeof answer !== 'string' || answer.trim().length < 2) {
    return res.status(400).json({ error: 'Answer is too short' });
  }

  session.answers.push(answer.trim());
  session.conversation.push({ role: 'learner', text: answer.trim() });
  session.questionsAsked += 1;

  const isFinished = session.questionsAsked >= session.maxQuestions;

  if (isFinished) {
    // Attempt Gemini evaluation if key present
    let assessment = null;

    if (process.env.GEMINI_API_KEY) {
      try {
        const { generateExaminerResponse } = require('./geminiService');
        assessment = await generateExaminerResponse(session, 'evaluate');
      } catch (err) {
        console.warn('[HunarSuno] Gemini evaluation failed, falling back to local scoring:', err.message);
      }
    }

    if (!assessment) {
      assessment = evaluateSession(session);
    }

    const closingText = `Thank you for completing this practice session. Your score is ${assessment.score}%. ${assessment.message}.`;
    session.conversation.push({ role: 'examiner', text: closingText });

    res.json({
      response: closingText,
      finished: true,
      assessment,
      questionsAsked: session.questionsAsked,
      maxQuestions: session.maxQuestions,
    });

    // Clean up session after a delay
    setTimeout(() => { delete sessions[sessionId]; }, 60000);
    return;
  }

  // Not finished — provide follow-up
  let responseText = null;

  if (process.env.GEMINI_API_KEY) {
    try {
      const { generateExaminerResponse } = require('./geminiService');
      responseText = await generateExaminerResponse(session, 'followup');
    } catch (err) {
      console.warn('[HunarSuno] Gemini follow-up failed, using scripted response:', err.message);
    }
  }

  if (!responseText) {
    const lang = language || session.language || 'en-IN';
    const followups = FOLLOWUPS[lang] || FOLLOWUPS['en-IN'];
    responseText = followups[(session.questionsAsked - 1) % followups.length];
  }

  session.conversation.push({ role: 'examiner', text: responseText });

  res.json({
    response: responseText,
    finished: false,
    questionsAsked: session.questionsAsked,
    maxQuestions: session.maxQuestions,
  });
});

app.post('/api/session/evaluate', (req, res) => {
  const { sessionId } = req.body;

  const session = sessions[sessionId];
  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }

  const assessment = evaluateSession(session);
  delete sessions[sessionId];

  res.json({
    sessionId,
    assessment,
    completedAt: new Date().toISOString(),
  });
});

/**
 * ---- Text-to-Speech (Google Cloud Chirp 3 HD) ----
 * POST /api/tts
 * Body: { text, languageCode, voiceName, speakingRate? }
 * Returns: { audioBase64, audioContentType }
 */
app.post('/api/tts', async (req, res) => {
  try {
    const { text, languageCode, voiceName, speakingRate = 0.95 } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'Text is required' });
    }

    if (!languageCode) {
      return res.status(400).json({ error: 'languageCode is required' });
    }

    if (!voiceName) {
      return res.status(400).json({ error: 'voiceName is required' });
    }

    // Validate language code
    const supportedLanguages = ['en-IN', 'hi-IN', 'mr-IN'];
    if (!supportedLanguages.includes(languageCode)) {
      return res.status(400).json({ error: `Unsupported language code: ${languageCode}` });
    }

    // Validate voice name format (must be a Chirp 3 HD voice)
    const validMarathiVoices = Object.values(MARATHI_CHIRP3_HD_VOICES.female)
      .concat(Object.values(MARATHI_CHIRP3_HD_VOICES.male));
    const isValidVoice = validMarathiVoices.includes(voiceName);

    // For English and Hindi, allow any voice name (browser default behavior)
    const isEnHindi = ['en-IN', 'hi-IN'].includes(languageCode);
    const voiceIsValid = isValidVoice || isEnHindi;

    if (!voiceIsValid) {
      return res.status(400).json({ error: `Invalid voice name: ${voiceName}` });
    }

    // Determine SSML voice gender profile for logging
    const voiceGender = voiceName.includes('Aoede') || voiceName.includes('Laomedeia')
      ? 'female'
      : voiceName.includes('Achird') || voiceName.includes('Fenrir')
        ? 'male'
        : 'unknown';

    console.log('[HunarSuno TTS] Synthesizing', {
      text: text.substring(0, 50) + (text.length > 50 ? '...' : ''),
      languageCode,
      voiceName,
      speakingRate,
      gender: voiceGender,
    });

    // Build the request for Google Cloud Text-to-Speech
    const request = {
      input: { text: text.trim() },
      voice: {
        languageCode: languageCode,
        name: voiceName,
      },
      audioConfig: {
        speakingRate: speakingRate,
        // Use MP3 encoding for efficient audio delivery
        audioEncoding: 'MP3',
      },
    };

    // Synthesize speech
    const [response] = await ttsClient.synthesizeSpeech(request);

    if (!response.audioContent) {
      return res.status(500).json({ error: 'No audio content generated' });
    }

    // Encode as base64 for JSON transport
    const audioBase64 = response.audioContent.toString('base64');

    console.log('[HunarSuno TTS] Synthesis complete', {
      audioBytes: response.audioContent.length,
      voiceName,
    });

    res.json({
      audioBase64,
      audioContentType: 'audio/mp3',
      voiceName,
      speakingRate,
      languageCode,
    });
  } catch (error) {
    console.error('[HunarSuno TTS] Error:', error.message);
    const statusCode = error.code === 4 || error.code === 7 ? 400 : 500;
    res.status(statusCode).json({ error: error.message || 'TTS synthesis failed' });
  }
});

// ---- Static assets ----
app.use(express.static(path.join(__dirname, '..', 'dist')));

// ---- SPA fallback ----
app.use(function (req, res) {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API endpoint not found' });
  }
  const indexPath = path.join(__dirname, '..', 'dist', 'index.html');
  res.sendFile(indexPath, err => {
    if (err) {
      res.status(500).json({ error: 'Could not serve application. Run npm run build first.' });
    }
  });
});

// ---- Start ----
app.listen(PORT, '0.0.0.0', function () {
  const mode = process.env.GEMINI_API_KEY ? '🤖 Gemini AI Connected' : '📋 Offline Demo Mode';
  console.log(`HunarSuno v2.0 running on port ${PORT} · ${mode}`);
});
