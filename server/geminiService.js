// geminiService.js — Server-side Gemini integration for HunarSuno
// Uses @google/genai v3.x with timeout and structured validation

const { GoogleGenAI } = require('@google/genai');

let ai = null;

function getClient() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured');
  }
  if (!ai) {
    ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return ai;
}

const MODEL = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
const REQUEST_TIMEOUT_MS = 15000;

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`Gemini request timed out after ${ms}ms`)), ms)
    ),
  ]);
}

/**
 * Generate an examiner response from Gemini.
 * @param {object} session - The current session object
 * @param {'followup'|'evaluate'} mode - What kind of response to generate
 * @returns {Promise<string|object>}
 */
async function generateExaminerResponse(session, mode = 'followup') {
  const client = getClient();

  const langMap = { 'en-IN': 'English', 'hi-IN': 'Hindi', 'mr-IN': 'Marathi' };
  const langName = langMap[session.language] || 'English';

  const conversationSummary = session.conversation
    .map(m => `${m.role === 'examiner' ? 'Examiner' : 'Learner'}: ${m.text}`)
    .join('\n');

  const criteriaList = (session.scenario.criteria || [])
    .map(c => `- ${c.id}: ${c.title}`)
    .join('\n');

  if (mode === 'followup') {
    const systemPrompt = `You are a supportive but rigorous vocational practical examiner for Indian ITI and polytechnic students.
Scenario: ${session.scenario.title} — ${session.scenario.description}
Language: Respond in ${langName}. Accept mixed Hindi-English (Hinglish) or Marathi-English answers without penalising grammar or accent.
Criteria being assessed:
${criteriaList}

Rules:
- Ask ONE focused follow-up question based on the student's previous answer and remaining uncovered criteria.
- Keep it concise and natural to speak aloud (1-2 sentences).
- Never repeat a question already asked.
- If the student missed a critical safety step (like isolating power), gently probe for it.
- Do NOT give a numeric score yet.`;

    const userPrompt = `Conversation so far:\n${conversationSummary}\n\nAsk the next follow-up question in ${langName}.`;

    const response = await withTimeout(
      client.models.generateContent({
        model: MODEL,
        contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
        config: { temperature: 0.7, maxOutputTokens: 220 },
      }),
      REQUEST_TIMEOUT_MS
    );

    const text = response?.text || '';
    if (!text.trim()) throw new Error('Empty response from Gemini');
    return text.trim();
  }

  if (mode === 'evaluate') {
    const systemPrompt = `You are a vocational trade assessor evaluating a practical voice examination.
Scenario: ${session.scenario.title} — ${session.scenario.description}
Student: ${session.studentName}
Language: ${langName}

Evaluate all of the student's answers against these 5 criteria:
${criteriaList}

Return ONLY a valid JSON object with this exact structure:
{
  "score": <0-100 integer>,
  "message": "<encouraging one-line summary in ${langName}>",
  "checks": [{"id": "<criterion id>", "title": "<criterion title>", "passed": <true|false>}],
  "missedSafety": <true if isolate criterion not passed>,
  "criticalSafetyMistakes": ["<string>" or empty array],
  "strengths": ["<title of passed criteria>"],
  "areasForImprovement": ["<title of failed criteria>"],
  "recommendedNextScenario": "${session.scenarioId === 'motor' ? 'wiring' : 'motor'}",
  "instructorReview": "<one practical sentence for the trainer>"
}`;

    const userPrompt = `Full conversation:\n${conversationSummary}\n\nCombined student answers:\n${session.answers.join(' ')}\n\nReturn only the JSON object.`;

    const response = await withTimeout(
      client.models.generateContent({
        model: MODEL,
        contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
        config: { temperature: 0.2, maxOutputTokens: 900, responseMimeType: 'application/json' },
      }),
      REQUEST_TIMEOUT_MS
    );

    const text = response?.text || '';
    if (!text.trim()) throw new Error('Empty response from Gemini');

    const cleaned = text.replace(/^```json?\s*/i, '').replace(/\s*```$/i, '').trim();
    const parsed = JSON.parse(cleaned);

    if (typeof parsed.score !== 'number') throw new Error('Gemini response missing score');
    if (!Array.isArray(parsed.checks)) throw new Error('Gemini response missing checks');

    parsed.score = Math.max(0, Math.min(100, Math.round(parsed.score)));
    return parsed;
  }

  throw new Error(`Unknown mode: ${mode}`);
}

module.exports = { generateExaminerResponse, MODEL };
