# HunarSuno — Voice-First Practical Learning

HunarSuno is a voice-first practical learning and assessment platform for ITI and polytechnic students. Learners practise real trade workplace scenarios through natural spoken or typed conversations in **English**, **Hindi**, or **Marathi**, powered by **Google Gemini** (`@google/genai`) with a clearly labelled **Offline Demo Mode** when no API key is configured.

## Features

- **Voice-First Examination Room**: Browser Web Speech API (`en-IN`, `hi-IN`, `mr-IN`) speech-to-text with live waveform indicator, editable transcript, text-to-speech playback, and text-entry fallback.
- **5-Exchange Practical Assessment**: Evaluates learners across five skill categories (*Safety-First Action*, *Electrical Isolation & Verification*, *Fault Diagnosis*, *Inspection Tool Selection*, and *Reasoning & Escalation*).
- **Google Gemini AI Integration**: Server-side `@google/genai` integration with 15-second timeout, structured JSON validation, and automatic fallback to Offline Demo Mode.
- **Student Dashboard & Learning Progress**: Tracks session history, average/best scores, and score progression in `localStorage`.
- **Trainer Dashboard**: Displays learner performance overview, scenario averages, frequently missed safety steps, and one-click CSV export.
- **Responsive Minimalist Glass UI**: Built with Manrope & DM Sans typography, Double-Bezel glass cards, and mobile drawer navigation.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8 (`@vitejs/plugin-react`), CSS Design System
- **Backend**: Node.js, Express 5, CORS, dotenv
- **AI**: Google Gemini Developer API via `@google/genai`
- **Voice**: Web Speech API (`SpeechRecognition` & `SpeechSynthesis`)
- **Containerization**: Docker multi-stage build + Docker Compose

## Folder Structure

```text
hunarsuno-prototype/
├── server/
│   ├── index.js              # Express server, API routes, session & fallback evaluation
│   └── geminiService.js      # Server-only @google/genai client with timeout & JSON validation
├── src/
│   ├── components/
│   │   ├── common/           # ErrorBoundary, Navbar (responsive drawer)
│   │   ├── landing/          # LandingPage
│   │   ├── onboarding/       # OnboardingPage (3-step wizard)
│   │   ├── dashboard/        # DashboardPage
│   │   ├── examination/      # ExaminationPage (voice + Gemini 5-turn room)
│   │   ├── results/          # ResultsPage (score ring + 5-skill breakdown)
│   │   ├── progress/         # ProgressPage
│   │   └── trainer/          # TrainerPage + CSV export
│   ├── App.tsx               # Application state & routing
│   ├── main.tsx              # React entry point with ErrorBoundary
│   └── styles.css            # Centralized design tokens & responsive styles
├── tests/
│   └── api.test.js           # Automated API test suite (41 assertions)
├── Dockerfile                # Multi-stage frontend-build + runtime
├── docker-compose.yml        # One-command startup on port 3000
└── .env.example              # Environment configuration template
```

## Local Development

```bash
npm ci
npm run build
npm start
```

Open `http://localhost:3000`.

### Running Tests

Start the server (`npm start`) in one terminal, then run:

```bash
npm test
```

## Google Gemini Configuration & Offline Demo Mode

Copy `.env.example` to `.env`:

```env
GEMINI_API_KEY=your_api_key_here
GEMINI_MODEL=gemini-1.5-flash
PORT=3000
```

- When `GEMINI_API_KEY` is set, the UI displays **Gemini AI Connected** and uses `@google/genai` on the backend for dynamic follow-up questions and structured evaluation.
- When `GEMINI_API_KEY` is omitted, the application starts cleanly in **Offline Demo Mode** using scripted multilingual questions and local rubric scoring.

## Docker Instructions

```bash
docker compose up -d --build
```

The app runs on `http://localhost:3000` with a built-in `/api/health` check.

## API Routes

- `GET /api/health` — Server status and `geminiConnected` / `apiMode` state
- `GET /api/scenarios` — Available practical scenarios
- `POST /api/session/start` — Initialize a 5-exchange examination session
- `POST /api/session/turn` — Submit learner answer, receive follow-up or final assessment
- `POST /api/session/evaluate` — Evaluate an active session early

## Troubleshooting

- **Port 3000 already in use**: Stop any existing Node process or Docker container (`docker stop hunarsuno-prototype`) or set `PORT=3001`.
- **Microphone unavailable**: Chrome/Edge over `localhost` or HTTPS is required for `SpeechRecognition`; text input is always available as a fallback.
