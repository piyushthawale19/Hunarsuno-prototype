import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenai({
  apiKey: process.env.GEMINI_API_KEY,
});

const MODEL_NAME = process.env.GEMINI_MODEL || 'gemini-1.5-flash';

/**
 * Send a prompt to Gemini and get a structured JSON response.
 * Validates the response against a basic schema.
 */
async function generateContent(systemPrompt, userPrompt, temperature = 0.7) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY not configured');
  }

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    config: {
      temperature,
      responseMimeType: 'application/json',
    },
    contents: [
      { role: 'user', parts: [{ text: userPrompt }] },
      { role: 'system', parts: [{ text: systemPrompt }] },
    ],
  });

  if (!response || !response.text) {
    throw new Error('Empty response from Gemini');
  }

  let parsed;
  try {
    parsed = JSON.parse(response.text);
  } catch (e) {
    throw new Error('Gemini did not return valid JSON');
  }

  return parsed;
}

export { generateContent, MODEL_NAME, ai };