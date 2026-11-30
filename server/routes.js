import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { generateStructured, MODEL_NAME } from './geminiService.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '1mb' }));

/**
 * Health check endpoint
 */
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

/**
 * Get available scenarios
 */
const scenarios = {
  motor: {
    id: 'motor',
    title: 'Motor overheating',
    difficulty: 'Foundation',
    description: 'A workshop motor has become unusually hot and is making an unusual noise.',
    objectives: [
      'Identify signs of overheating',
      'Apply appropriate safety precautions',
      'Diagnose potential causes',
      'Select correct inspection tools',
      'Follow correct procedural sequence'
    ],
    safety: [
      'Isolate power supply before inspection',
      'Keep clear of moving parts',
      'Verify equipment is safe to handle'
    ]
  },
  wiring: {
    id: 'wiring',
    title: 'Safe wiring inspection',
    difficulty: 'Foundation',
    description: 'A wall socket is sparking intermittently.',
    objectives: [
      'Prioritize people and fire safety',
      'Isolate the circuit correctly',
      'Inspect for damage or loose connections',
      'Use suitable testing tools',
      'Escalate unsafe work'
    ],
    safety: [
      'Stop use of the socket immediately',
      'Isolate the circuit at the breaker',
      'Verify supply is off before inspection'
    ]
  }
};

app.get('/api/scenarios', (req, res) => {
  res.json(Object.values(scenarios));
});

/**
 * Session management
 * In-Memory for MVP; persisting to localStorage on frontend for history
 */

// In-memory session store (keyed by sessionId)
const sessions = {};

app.post('/api/session/start', (req, res) => {
  const { studentName, trade, language, scenarioId } = req.body;

  if (!scenarios[scenarioId]) {
    return res.status(400).json({ error: 'Invalid scenario' });
  }

  const sessionId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  
  sessions[sessionId] = {
    id: sessionId,
    studentName: studentName || 'Student learner',
    trade: trade || 'electrician',
    language: language || 'en-IN',
    scenarioId: scenarioId,
    scenario: { ...scenarios[scenarioId] },
    step: 'introduction',
    questionsAsked: 0,
    maxQuestions: 7,
    answers: [],
    conversation: [],
    startedAt: new Date().toISOString(),
  };

  res.json({ sessionId, scenario: sessions[sessionId].scenario });
});

/**
 * Process a single turn of the examination
 */
app.post('/api/session/turn', (req, res) => {
  const { sessionId, answer, language } = req.body;

  const session = sessions[sessionId];
  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }

  // Add the learner's answer to conversation
  session.answers.push(answer);
  session.conversation.push({ role: 'learner', text: answer });
  session.questionsAsked += 1;

  // Generate the next examiner response using Gemini
  const systemPrompt = buildExaminerPrompt(session);

  let userPrompt = `Session state:\n- Step: ${session.step}\n- Trade: ${session.trade}\n- Language: ${language}\n- Scenario: ${session.scenario.title}\n- Scenario description: ${session.scenario.description}\n- Questions asked: ${session.questionsAsked}/${session.maxQuestions}\n- Answers so far:\n${session.answers.map((a, i) => `${i + 1}. ${a}`).join('\n')}\n\nCONTEXT: The examiner is a vocational practical instructor conducting a voice-based practical examination. The learner is an ITI/polytechnic student in the ${session.trade} trade. The scenario is: "${session.scenario.description}". `;

  // Add answers context
  if (session.answers.length > 0) {
    userPrompt += `The learner's most recent answer was: "${answer}". `;
  }

  userPrompt += `\nBased on the learner's answer, ${session.questionsAsked >= session.maxQuestions ? 'provide the final assessment and report.' : 'ask one focused follow-up question that advances the learner\'s technical reasoning. Keep it concise and natural. Adapt to the learner\'s prior answers. Language: ${language}.}`;

  try {
    const geminiResponse = await generateStructured(systemPrompt, userPrompt, 0.7);

    // Process the Gemini response
    let responseText = geminiResponse.responseText || geminiResponse.text || 'Thank you for your explanation.';
    let nextStep = geminiResponse.nextStep || 'continue';
    let assessment = geminiResponse.assessment;

    session.conversation.push({ role: 'examiner', text: responseText });

    const response = {
      response: responseText,
      step: session.step,
      questionsAsked: session.questionsAsked,
      maxQuestions: session.maxQuestions,
      finished: session.questionsAsked >= session.maxQuestions,
    };

    if (session.questionsAsked >= session.maxQuestions && assessment) {
      response.assessment = {
        score: assessment.score || 70,
        categories: {
          safety_awareness: assessment.safety_awareness !== undefined ? assessment.safety_awareness : 70,
          technical understanding: assessment.technical understanding !== undefined ? assessment.technical understanding : 70,
          troubleshooting_reasoning: assessment.troubleshooting_reasoning !== undefined ? assessment.troubleshooting_reasoning : 70,
          correct_procedural_sequence: assessment.correct_procedural_sequence !== undefined ? assessment.correct_procedural_sequence : 70,
          appropriate_tool_selection: assessment.appropriate_tool_selection !== undefined ? assessment.appropriate_tool_selection : 70,
        },
        correctlyIdentified: assessment.correctlyIdentified || [],
        missingSteps: assessment.missingSteps || [],
        criticalSafetyMistakes: assessment.criticalSafetyMistakes || [],
        strengths: assessment.strengths || [],
        areasForImprovement: assessment.areasForImprovement || [],
        recommendedNextScenario: assessment.recommendedNextScenario || 'motor',
        instructorReview: assessment.instructorReview || 'Continue practice with instructor guidance.',
      };
      session.step = 'evaluation';
    } else {
      response.nextQuestion = responseText;
      session.step = 'follow-up';
    }

    res.json(response);
  } catch (error) {
    console.error('Gemini error:', error.message);

    // Fallback: scripted response when Gemini is unavailable
    let fallbackResponse;
    if (session.questionsAsked >= session.maxQuestions) {
      fallbackResponse = {
        response: 'Thank you for participating in this practice session. Here is a summary of your responses.',
        finished: true,
        assessment: {
          score: 70,
          categories: {
            safety_awareness: 70,
            technical understanding: 70,
            troubleshooting_reasoning: 70,
            correct_procedural_sequence: 70,
            appropriate_tool_selection: 70,
          },
          correctlyIdentified: [],
          missingSteps: [],
          criticalSafetyMistakes: [],
          strengths: ['Completed practice session'],
          areasForImprovement: ['Review safety procedures with instructor'],
          recommendedNextScenario: session.scenarioId,
          instructorReview: 'Discuss results with your instructor.',
        },
      };
    } else {
      const followups = [
        'Can you tell me more about why you chose that approach?',
        'What safety considerations did you keep in mind?',
        'Are there other possible causes you should investigate?',
        'Which tools would help you verify the issue?',
        'What would you check before returning the equipment to service?',
      ];
      const fallback = followups[session.questionsAsked % followups.length];
      fallbackResponse = {
        response: fallback,
        finished: false,
        nextQuestion: fallback,
      };
    }

    res.json(fallbackResponse);
  }
});

/**
 * Session evaluation endpoint
 */
app.post('/api/session/evaluate', (req, res) => {
  const { sessionId } = req.body;

  const session = sessions[sessionId];
  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }

  // Build assessment from the answers and conversation
  const assessment = buildAssessment(session);

  // Remove the session from memory (or keep for a while)
  delete sessions[sessionId];

  res.json({
    sessionId,
    assessment,
    completedAt: new Date().toISOString(),
  });
});

/**
 * Build structured assessment from session data
 */
function buildAssessment(session) {
  const answers = session.answers.join(' ').toLowerCase();
  const criteria = session.scenario.criteria || [];

  const checks = criteria.map(item => ({
    id: item.id,
    title: item.title,
    passed: item.terms.some(term => answers.includes(term.toLowerCase())),
  }));

  const passed = checks.filter(c => c.passed).length;
  const score = Math.round((passed / Math.max(checks.length, 1)) * 100);

  const missedSafety = !checks.find(c => c.id === 'isolate')?.passed;

  let message = 'Practice session completed';
  if (score >= 80) message = 'Strong practical thinking demonstrated';
  else if (score >= 60) message = 'Good progress';
  else if (score >= 40) message = 'Keep practising the basics';
  else message = 'Review the fundamentals with your instructor';

  return {
    score,
    message,
    checks,
    missedSafety,
    correctlyIdentified: checks.filter(c => c.passed).map(c => c.id),
    missingSteps: checks.filter(c => !c.passed).map(c => c.id),
    criticalSafetyMistakes: missedSafety ? ['Failed to isolate power supply'] : [],
    strengths: checks.filter(c => c.passed).map(c => c.title),
    areasForImprovement: checks.filter(c => !c.passed).map(c => c.title),
    recommendedNextScenario: session.scenarioId,
    instructorReview: missedSafety 
      ? 'Review electrical isolation procedures with your trainer before continuing'
      : 'Continue practicing related scenarios',
  };
}

/**
 * Build the system prompt for the Gemini examiner
 */
function buildExaminerPrompt(session) {
  const language = session.language || 'en-IN';
  const trade = session.trade || 'electrician';
  const scenario = session.scenario;

  return `You are an experienced vocational practical examiner and instructor for Indian trade students (ITI/polytechnic). 

You are examining a ${trade} student. The scenario is: "${scenario.title}" - ${scenario.description}.

The student speaks Hindi, Marathi, or English (language setting: ${language}). The student may code-switch between languages (e.g., Hindi + English technical terms). 

Your role:
- Act as a practical examiner and instructor
- Understand Hindi, Marathi and English (including code-switching)
- Understand natural Indian conversational language
- Interpret technical explanations even when terminology is informal
- Ask natural follow-up questions that advance technical reasoning
- Identify missing technical steps and safety risks
- Provide explanations in the learner's chosen language
- Encourage students without unnecessarily praising incorrect answers
- Never score English fluency; never penalize accent or grammar when technical understanding is clear
- Treat code-switching naturally (Hindi-English, Marathi-English)

The examination should have approximately 5-7 meaningful exchanges, then produce a structured assessment.

SCENARIO DETAILS:
- Title: ${scenario.title}
- Description: ${scenario.description}
- Learning objectives: ${scenario.objectives?.join(', ') || 'N/A'}
- Safety requirements: ${scenario.safety?.join(', ') || 'N/A'}

ASSESSMENT CRITERIA (you must evaluate across these 5 categories):
1. Safety awareness - Does the student prioritize safety?
2. Technical understanding - Does the student understand the technical concepts?
3. Troubleshooting reasoning - Does the student reason logically about causes?
4. Correct procedural sequence - Does the student follow the correct order of steps?
5. Appropriate tool selection - Does the student mention suitable tools?

RESPONSE FORMAT (REQUIRED - valid JSON):
{
  "responseText": "The text to speak to the student as the next question or feedback",
  "nextStep": "continue" | "final_evaluation",
  "assessment": optional - only when nextStep === "final_evaluation", contain these fields:
    "score": number (0-100),
    "safety_awareness": number (0-100),
    "technical understanding": number (0-100),
    "troubleshooting_reasoning": number (0-100),
    "correct_procedural_sequence": number (0-100),
    "appropriate_tool_selection": number (0-100),
    "correctlyIdentified": [array of step ids identified correctly],
    "missingSteps": [array of step ids missed],
    "criticalSafetyMistakes": [array of critical safety mistakes],
    "strengths": [array of strengths],
    "areasForImprovement": [array of areas for improvement],
    "recommendedNextScenario": "scenario id",
    "instructorReview": "string recommendation for instructor"
}

IMPORTANT RULES:
- Do NOT invent facts about the learner's practical performance
- Do NOT give a passing certification or claim official qualification
- Flag critical electrical safety failures prominently
- When the student's answer is genuinely unclear, ask for clarification
- Bound the session to approximately 5-7 total questions/turns
- When nextStep is "final_evaluation", provide the full assessment object
- When nextStep is "continue", only include "responseText" and "nextStep", no "assessment"
- Use the learner's language for responses when possible
- Be natural and adaptive - don't ask all questions at once
- Understand mixed-language responses (Hindi+English, Marathi+English technical terms)
`;
}

app.get('/', (req, res) => {
  res.json({ message: 'HunarSuno API is running' });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`HunarSuno server running on port ${PORT}`);
});