import React, { useState, useEffect, useRef, useCallback } from 'react';

// Import components
import LandingPage from './components/landing/LandingPage';
import OnboardingPage from './components/onboarding/OnboardingPage';
import DashboardPage from './components/dashboard/DashboardPage';
import ExaminationPage from './components/examination/ExaminationPage';
import ResultsPage from './components/results/ResultsPage';
import ProgressPage from './components/progress/ProgressPage';
import TrainerPage from './components/trainer/TrainerPage';

// ---- Types ----
export type Lang   = 'en' | 'hi' | 'mr';
export type Trade  = 'electrician' | 'fitter' | 'mechanic';
export type View   = 'landing' | 'onboarding' | 'dashboard' | 'examination' | 'results' | 'progress' | 'trainer';
export type ApiMode = 'gemini' | 'demo';

export interface HistoryEntry {
  id: string;
  date: string;
  scenario: string;
  scenarioTitle: string;
  score: number;
  language: Lang;
}

export interface CheckResult {
  id: string;
  title: string;
  passed: boolean;
}

export interface Assessment {
  score: number;
  message: string;
  checks: CheckResult[];
  missedSafety: boolean;
  criticalSafetyMistakes: string[];
  strengths: string[];
  areasForImprovement: string[];
  recommendedNextScenario: string;
  instructorReview: string;
}

export interface AppState {
  view: View;
  studentName: string;
  skillLevel: 'beginner' | 'intermediate' | 'advanced';
  preferredLanguage: Lang;
  trade: Trade | null;
  selectedScenario: string | null;
  apiMode: ApiMode;
  score: number | null;
  assessment: Assessment | null;
  history: HistoryEntry[];
}

const DEFAULT_STATE: AppState = {
  view: 'landing',
  studentName: '',
  skillLevel: 'beginner',
  preferredLanguage: 'en',
  trade: null,
  selectedScenario: null,
  apiMode: 'demo',
  score: null,
  assessment: null,
  history: [],
};

// ---- Persistence helpers ----
function loadProfile(): Partial<AppState> {
  try {
    const name  = localStorage.getItem('hs_name')  || '';
    const lang  = (localStorage.getItem('hs_lang')  || 'en') as Lang;
    const trade = (localStorage.getItem('hs_trade') || null) as Trade | null;
    const level = (localStorage.getItem('hs_level') || 'beginner') as AppState['skillLevel'];
    const rawHistory = localStorage.getItem('hs_history');
    const history: HistoryEntry[] = rawHistory ? JSON.parse(rawHistory) : [];
    return { studentName: name, preferredLanguage: lang, trade, skillLevel: level, history: Array.isArray(history) ? history.slice(0, 50) : [] };
  } catch {
    return {};
  }
}

function saveProfile(state: AppState) {
  try {
    localStorage.setItem('hs_name',  state.studentName);
    localStorage.setItem('hs_lang',  state.preferredLanguage);
    localStorage.setItem('hs_trade', state.trade || '');
    localStorage.setItem('hs_level', state.skillLevel);
  } catch { /* ignore */ }
}

function saveHistory(history: HistoryEntry[]) {
  try {
    localStorage.setItem('hs_history', JSON.stringify(history.slice(0, 50)));
  } catch { /* ignore */ }
}

// ---- App ----
const App: React.FC = () => {
  const [state, setState] = useState<AppState>(() => ({
    ...DEFAULT_STATE,
    ...loadProfile(),
  }));

  // ---- Check API mode via health endpoint ----
  useEffect(() => {
    fetch('/api/health')
      .then(r => r.json())
      .then(data => {
        const mode: ApiMode = data.geminiConnected ? 'gemini' : 'demo';
        setState(prev => ({ ...prev, apiMode: mode }));
      })
      .catch(() => {
        setState(prev => ({ ...prev, apiMode: 'demo' }));
      });
  }, []);

  // ---- Helpers ----
  const setView = useCallback((view: View) => {
    setState(prev => ({ ...prev, view }));
  }, []);

  const handleOnboardingComplete = useCallback((
    name: string,
    trade: Trade,
    language: Lang,
    skillLevel: AppState['skillLevel']
  ) => {
    setState(prev => ({
      ...prev,
      studentName: name,
      trade,
      preferredLanguage: language,
      skillLevel,
      view: 'dashboard',
    }));
    // Persist immediately
    try {
      localStorage.setItem('hs_name',  name);
      localStorage.setItem('hs_lang',  language);
      localStorage.setItem('hs_trade', trade);
      localStorage.setItem('hs_level', skillLevel);
    } catch { /* ignore */ }
  }, []);

  const handleLandingStart = useCallback((
    name: string,
    trade: Trade,
    language: Lang,
    skillLevel: AppState['skillLevel']
  ) => {
    // If name filled in → go to dashboard, else onboarding
    if (name && name.trim().length > 1) {
      setState(prev => ({
        ...prev,
        studentName: name.trim(),
        trade,
        preferredLanguage: language,
        skillLevel,
        view: 'dashboard',
      }));
      try {
        localStorage.setItem('hs_name',  name.trim());
        localStorage.setItem('hs_lang',  language);
        localStorage.setItem('hs_trade', trade);
        localStorage.setItem('hs_level', skillLevel);
      } catch { /* ignore */ }
    } else {
      setState(prev => ({
        ...prev,
        preferredLanguage: language,
        trade,
        skillLevel,
        view: 'onboarding',
      }));
    }
  }, []);

  const handleScenarioStart = useCallback((scenarioId: string) => {
    setState(prev => ({
      ...prev,
      view: 'examination',
      selectedScenario: scenarioId,
      score: null,
      assessment: null,
    }));
  }, []);

  const handleExaminationComplete = useCallback((assessment: Assessment, scenarioId: string, scenarioTitle: string) => {
    const entry: HistoryEntry = {
      id: Date.now().toString(),
      date: new Date().toISOString(),
      scenario: scenarioId,
      scenarioTitle,
      score: assessment.score,
      language: state.preferredLanguage,
    };
    const newHistory = [entry, ...state.history].slice(0, 50);
    saveHistory(newHistory);
    setState(prev => ({
      ...prev,
      view: 'results',
      score: assessment.score,
      assessment,
      history: newHistory,
    }));
  }, [state.preferredLanguage, state.history]);

  const handleClearHistory = useCallback(() => {
    saveHistory([]);
    setState(prev => ({ ...prev, history: [] }));
  }, []);

  const handleUpdateProfile = useCallback((name: string, trade: Trade, language: Lang, skillLevel: AppState['skillLevel']) => {
    setState(prev => ({ ...prev, studentName: name, trade, preferredLanguage: language, skillLevel }));
    try {
      localStorage.setItem('hs_name',  name);
      localStorage.setItem('hs_lang',  language);
      localStorage.setItem('hs_trade', trade);
      localStorage.setItem('hs_level', skillLevel);
    } catch { /* ignore */ }
  }, []);

  const handleLanguageChange = useCallback((language: Lang) => {
    setState(prev => ({ ...prev, preferredLanguage: language }));
    try { localStorage.setItem('hs_lang', language); } catch { /* ignore */ }
  }, []);

  // ---- Render ----
  switch (state.view) {
    case 'landing':
      return (
        <LandingPage
          initialName={state.studentName}
          initialTrade={state.trade}
          initialLanguage={state.preferredLanguage}
          apiMode={state.apiMode}
          onStart={handleLandingStart}
          onGoToOnboarding={() => setView('onboarding')}
        />
      );

    case 'onboarding':
      return (
        <OnboardingPage
          initial={{ name: state.studentName, trade: state.trade, language: state.preferredLanguage, skillLevel: state.skillLevel }}
          onComplete={handleOnboardingComplete}
          onBack={() => setView('landing')}
        />
      );

    case 'dashboard':
      return (
        <DashboardPage
          state={state}
          apiMode={state.apiMode}
          onScenarioStart={handleScenarioStart}
          onNavigate={setView}
          onLanguageChange={handleLanguageChange}
          onGoToProgress={() => setView('progress')}
          onGoToTrainer={() => setView('trainer')}
          onGoToOnboarding={() => setView('onboarding')}
          onGoToLanding={() => setView('landing')}
          onUpdateProfile={handleUpdateProfile}
        />
      );

    case 'examination':
      return (
        <ExaminationPage
          state={state}
          apiMode={state.apiMode}
          onLanguageChange={handleLanguageChange}
          onComplete={handleExaminationComplete}
          onExit={() => setView('dashboard')}
        />
      );

    case 'results':
      return (
        <ResultsPage
          state={state}
          apiMode={state.apiMode}
          onRetry={() => setView('examination')}
          onDashboard={() => setView('dashboard')}
          onProgress={() => setView('progress')}
        />
      );

    case 'progress':
      return (
        <ProgressPage
          state={state}
          apiMode={state.apiMode}
          onNavigate={setView}
          onLanguageChange={handleLanguageChange}
          onEditProfile={() => setView('onboarding')}
          onDashboard={() => setView('dashboard')}
          onClearHistory={handleClearHistory}
          onScenarioStart={handleScenarioStart}
        />
      );

    case 'trainer':
      return (
        <TrainerPage
          state={state}
          apiMode={state.apiMode}
          onNavigate={setView}
          onLanguageChange={handleLanguageChange}
          onEditProfile={() => setView('onboarding')}
          onDashboard={() => setView('dashboard')}
        />
      );

    default:
      return <LandingPage
        initialName={state.studentName}
        initialTrade={state.trade}
        initialLanguage={state.preferredLanguage}
        apiMode={state.apiMode}
        onStart={handleLandingStart}
        onGoToOnboarding={() => setView('onboarding')}
      />;
  }
};

export default App;
