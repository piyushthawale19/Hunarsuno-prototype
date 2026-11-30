import React, { useMemo } from 'react';
import type { AppState, ApiMode, Lang, View } from '../../App';
import Navbar from '../common/Navbar';

interface Props {
  state: AppState;
  apiMode: ApiMode;
  onScenarioStart: (scenarioId: string) => void;
  onNavigate: (view: View) => void;
  onLanguageChange: (lang: Lang) => void;
  onGoToProgress: () => void;
  onGoToTrainer: () => void;
  onGoToOnboarding: () => void;
  onGoToLanding: () => void;
  onUpdateProfile: (name: string, trade: any, language: any, skillLevel: any) => void;
}

const SCENARIOS = [
  {
    id: 'motor',
    tag: 'EL-01',
    trade: 'electrician',
    title: 'Motor Overheating',
    difficulty: 'Foundation',
    description: 'A workshop motor is running unusually hot and making a grinding noise. What do you do?',
    objectives: ['Identify overheating signs', 'Apply safety isolation', 'Diagnose probable causes', 'Recommend correct tools'],
    safety: true,
    available: true,
  },
  {
    id: 'wiring',
    tag: 'EL-02',
    trade: 'electrician',
    title: 'Safe Wiring Inspection',
    difficulty: 'Foundation',
    description: 'A wall socket is sparking intermittently. Walk through your complete response procedure.',
    objectives: ['Prioritise people safety', 'Isolate the circuit safely', 'Inspect for damage', 'Know when to escalate'],
    safety: true,
    available: true,
  },
  {
    id: 'fitter_scenario',
    tag: 'FT-01',
    trade: 'fitter',
    title: 'Bearing Inspection',
    difficulty: 'Foundation',
    description: 'A rotating shaft bearing is showing excessive vibration.',
    objectives: ['Coming soon'],
    safety: false,
    available: false,
  },
];

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch { return iso; }
}

function getInitials(name: string): string {
  return name.split(' ').slice(0, 2).map(w => w[0]?.toUpperCase() || '').join('') || '?';
}

function getScoreClass(score: number): string {
  if (score >= 75) return 'high';
  if (score >= 50) return 'mid';
  return 'low';
}

const DashboardPage: React.FC<Props> = ({
  state,
  apiMode,
  onScenarioStart,
  onNavigate,
  onLanguageChange,
  onGoToProgress,
  onGoToOnboarding,
}) => {
  const { studentName, trade, preferredLanguage, skillLevel, history } = state;

  const stats = useMemo(() => {
    const sessions = history.length;
    const avg = sessions > 0 ? Math.round(history.reduce((s, h) => s + h.score, 0) / sessions) : null;
    const unique = new Set(history.map(h => h.scenario)).size;
    return { sessions, avg, unique };
  }, [history]);

  const tradeName = trade === 'electrician' ? 'Electrician' : trade === 'fitter' ? 'Fitter' : trade === 'mechanic' ? 'Mechanic' : 'Not set';
  const langName  = preferredLanguage === 'en' ? 'English' : preferredLanguage === 'hi' ? 'हिन्दी' : 'मराठी';

  const visibleScenarios = trade === 'electrician'
    ? SCENARIOS.filter(s => s.trade === 'electrician')
    : SCENARIOS;

  return (
    <div className="dashboard-page">
      <Navbar
        activeView="dashboard"
        apiMode={apiMode}
        language={preferredLanguage}
        onLanguageChange={onLanguageChange}
        onNavigate={onNavigate}
        onEditProfile={onGoToOnboarding}
      />

      <div className="dashboard-body">
        <div className="container">
          {/* Header row */}
          <div className="dashboard-header-row">
            <div>
              <p className="welcome-eyebrow">Welcome back</p>
              <h1 className="welcome-name">{studentName || 'Student Learner'}</h1>
              <p className="welcome-sub">Ready to practise? Pick a practical scenario below.</p>
            </div>

            {/* Profile card */}
            <div className="profile-glass-card" style={{ maxWidth: '320px', flexShrink: 0 }}>
              <div className="profile-avatar">{getInitials(studentName || 'SL')}</div>
              <div className="profile-info">
                <div className="profile-name">{studentName || 'Student Learner'}</div>
                <div className="profile-trade">{tradeName}</div>
                <div className="profile-badges">
                  <span className="badge badge-blue">{langName}</span>
                  <span className="badge badge-muted" style={{ textTransform: 'capitalize' }}>{skillLevel || 'beginner'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="stats-grid mb-6">
            <div className="stat-card">
              <div className="stat-label">Practice Sessions</div>
              <div className="stat-value">{stats.sessions}</div>
              <div className="stat-sub">{stats.sessions === 0 ? 'Start your first session' : `${stats.unique} unique scenario${stats.unique !== 1 ? 's' : ''}`}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Average Score</div>
              <div className="stat-value" style={{ color: stats.avg === null ? 'var(--muted-light)' : stats.avg >= 75 ? 'var(--green)' : stats.avg >= 50 ? 'var(--blue)' : 'var(--amber)' }}>
                {stats.avg !== null ? `${stats.avg}%` : '—'}
              </div>
              <div className="stat-sub">Checklist-based practice score</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Last Score</div>
              <div className="stat-value" style={{ color: history[0] ? (history[0].score >= 75 ? 'var(--green)' : history[0].score >= 50 ? 'var(--blue)' : 'var(--amber)') : 'var(--muted-light)' }}>
                {history[0] ? `${history[0].score}%` : '—'}
              </div>
              <div className="stat-sub">{history[0] ? history[0].scenarioTitle : 'No sessions yet'}</div>
            </div>
          </div>

          {/* Scenarios */}
          <div className="section-header mb-4">
            <h2 style={{ fontSize: '1.0625rem' }}>
              {trade === 'electrician' ? 'Electrician Scenarios' : 'Available Scenarios'}
            </h2>
            {trade !== 'electrician' && (
              <button className="btn btn-ghost btn-sm" onClick={onGoToOnboarding}>Change trade</button>
            )}
          </div>

          {!trade && (
            <div className="empty-state mb-6" style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r)', padding: '2rem' }}>
              <div className="empty-state-icon">EL</div>
              <h3>No trade selected</h3>
              <p>Set up your profile to see relevant scenarios.</p>
              <button className="btn btn-primary btn-sm mt-4" onClick={onGoToOnboarding}>Set up profile</button>
            </div>
          )}

          <div className="scenarios-grid mb-6">
            {visibleScenarios.map(scenario => (
              <div
                key={scenario.id}
                className={`scenario-card${!scenario.available ? ' coming-soon' : ''}`}
                onClick={() => scenario.available && onScenarioStart(scenario.id)}
                role={scenario.available ? 'button' : undefined}
                tabIndex={scenario.available ? 0 : -1}
                aria-disabled={!scenario.available}
                onKeyDown={e => e.key === 'Enter' && scenario.available && onScenarioStart(scenario.id)}
              >
                <div className="flex items-center justify-between">
                  <span className="badge badge-blue">{scenario.tag}</span>
                  {!scenario.available && <span className="badge badge-muted">Coming Soon</span>}
                  {scenario.available && scenario.safety && <span className="badge badge-amber badge-dot">Safety focus</span>}
                </div>
                <div>
                  <div className="scenario-difficulty">{scenario.difficulty}</div>
                  <div className="scenario-title">{scenario.title}</div>
                </div>
                <div className="scenario-desc">{scenario.description}</div>
                <div className="scenario-objectives">
                  {scenario.objectives.slice(0, 3).map(o => (
                    <div key={o} className="scenario-objective">{o}</div>
                  ))}
                </div>
                {scenario.available && (
                  <div className="scenario-footer">
                    <div className="scenario-cta">
                      Start scenario
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Recent history */}
          <div className="section-header mb-4">
            <h2 style={{ fontSize: '1.0625rem' }}>Recent Practice Sessions</h2>
            {history.length > 0 && (
              <button className="btn btn-ghost btn-sm" onClick={onGoToProgress}>View all</button>
            )}
          </div>

          {history.length === 0 ? (
            <div className="empty-state" style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r)', padding: '2rem' }}>
              <div className="empty-state-icon">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              </div>
              <h3>No sessions yet</h3>
              <p>Your practice sessions will appear here after you complete your first scenario.</p>
            </div>
          ) : (
            <div className="history-table">
              {history.slice(0, 5).map(entry => (
                <div key={entry.id} className="history-row">
                  <div>
                    <div className="history-title">{entry.scenarioTitle}</div>
                    <div className="history-date">{formatDate(entry.date)}</div>
                  </div>
                  <span className="badge badge-muted" style={{ fontSize: '0.72rem' }}>
                    {entry.language === 'en' ? 'EN' : entry.language === 'hi' ? 'HI' : 'MR'}
                  </span>
                  <div className={`score-chip ${getScoreClass(entry.score)}`}>
                    {entry.score}%
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div id="toast" role="alert" aria-live="polite" />
    </div>
  );
};

export default DashboardPage;
