import React, { useMemo, useCallback } from 'react';
import type { AppState, ApiMode, Lang, View } from '../../App';
import Navbar from '../common/Navbar';

interface Props {
  state: AppState;
  apiMode: ApiMode;
  onNavigate: (view: View) => void;
  onLanguageChange: (lang: Lang) => void;
  onEditProfile: () => void;
  onDashboard: () => void;
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch { return iso; }
}

function getScoreClass(score: number): string {
  if (score >= 75) return 'high';
  if (score >= 50) return 'mid';
  return 'low';
}

const DEMO_SESSIONS = [
  { id: 'demo1', date: new Date(Date.now() - 3600000 * 48).toISOString(), studentName: 'Ramesh Pawar',    scenario: 'motor',  scenarioTitle: 'Motor Overheating',      score: 80,  language: 'en' },
  { id: 'demo2', date: new Date(Date.now() - 3600000 * 36).toISOString(), studentName: 'Priya Deshmukh',  scenario: 'wiring', scenarioTitle: 'Safe Wiring Inspection', score: 60,  language: 'hi' },
  { id: 'demo3', date: new Date(Date.now() - 3600000 * 24).toISOString(), studentName: 'Anil Kumar',      scenario: 'motor',  scenarioTitle: 'Motor Overheating',      score: 40,  language: 'mr' },
  { id: 'demo4', date: new Date(Date.now() - 3600000 * 12).toISOString(), studentName: 'Sunita Rao',      scenario: 'wiring', scenarioTitle: 'Safe Wiring Inspection', score: 100, language: 'en' },
];

const COMMONLY_MISSED = [
  'Isolates and verifies the electrical supply',
  'Mentions appropriate inspection tools',
  'Explains the reason for the steps',
];

function generateCSV(sessions: typeof DEMO_SESSIONS): string {
  const header = ['Date', 'Student Name', 'Scenario', 'Score (%)', 'Language'];
  const rows = sessions.map(s => [
    `"${formatDate(s.date)}"`,
    `"${s.studentName.replace(/"/g, '""')}"`,
    `"${s.scenarioTitle}"`,
    s.score.toString(),
    s.language === 'en' ? 'English' : s.language === 'hi' ? 'Hindi' : 'Marathi',
  ]);
  return [header, ...rows].map(r => r.join(',')).join('\n');
}

const TrainerPage: React.FC<Props> = ({
  state,
  apiMode,
  onNavigate,
  onLanguageChange,
  onEditProfile,
}) => {
  const { history, preferredLanguage } = state;

  const isDemo = history.length === 0;
  const sessions = isDemo
    ? DEMO_SESSIONS
    : history.map(h => ({
        id: h.id,
        date: h.date,
        studentName: state.studentName || 'Student Learner',
        scenario: h.scenario,
        scenarioTitle: h.scenarioTitle,
        score: h.score,
        language: h.language,
      }));

  const stats = useMemo(() => {
    const avg = sessions.length > 0 ? Math.round(sessions.reduce((s, h) => s + h.score, 0) / sessions.length) : 0;
    const motorSessions = sessions.filter(s => s.scenario === 'motor');
    const wiringSessions = sessions.filter(s => s.scenario === 'wiring');
    const motorAvg = motorSessions.length > 0 ? Math.round(motorSessions.reduce((s, h) => s + h.score, 0) / motorSessions.length) : 0;
    const wiringAvg = wiringSessions.length > 0 ? Math.round(wiringSessions.reduce((s, h) => s + h.score, 0) / wiringSessions.length) : 0;
    return { avg, total: sessions.length, motorAvg, wiringAvg, motor: motorSessions.length, wiring: wiringSessions.length };
  }, [sessions]);

  const handleExportCSV = useCallback(() => {
    const csv = generateCSV(sessions);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hunarsuno-sessions-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [sessions]);

  return (
    <div className="trainer-page">
      <Navbar
        activeView="trainer"
        apiMode={apiMode}
        language={preferredLanguage}
        onLanguageChange={onLanguageChange}
        onNavigate={onNavigate}
        onEditProfile={onEditProfile}
      />

      <div className="trainer-body">
        <div className="container">
          {/* Header */}
          <div className="trainer-header">
            <div>
              <p className="trainer-eyebrow">Trainer Dashboard</p>
              <h1 style={{ fontSize: 'clamp(1.4rem, 2.5vw, 1.9rem)' }}>Learner Performance Overview</h1>
              <p style={{ fontSize: '0.9rem', color: 'var(--muted)', marginTop: 4 }}>
                Review practice session results and export reports.
              </p>
            </div>
            <button className="btn btn-primary" onClick={handleExportCSV}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
              Export CSV
            </button>
          </div>

          {isDemo && (
            <div className="demo-banner">
              <span>
                <strong>Demo Data</strong> — Example learner records shown to demonstrate the trainer dashboard.
                Complete practice sessions on this device to view live learner reports.
              </span>
            </div>
          )}

          {/* Stats grid */}
          <div className="trainer-grid mb-6">
            <div className="trainer-stat">
              <div className="trainer-stat-label">Total Sessions</div>
              <div className="trainer-stat-value">{stats.total}</div>
            </div>
            <div className="trainer-stat">
              <div className="trainer-stat-label">Average Score</div>
              <div className="trainer-stat-value" style={{ color: stats.avg >= 70 ? 'var(--green)' : stats.avg >= 50 ? 'var(--blue)' : 'var(--amber)' }}>
                {stats.avg}%
              </div>
            </div>
            <div className="trainer-stat">
              <div className="trainer-stat-label">Motor Overheating Avg</div>
              <div className="trainer-stat-value" style={{ color: 'var(--blue)' }}>{stats.motorAvg}%</div>
            </div>
            <div className="trainer-stat">
              <div className="trainer-stat-label">Wiring Inspection Avg</div>
              <div className="trainer-stat-value" style={{ color: 'var(--blue)' }}>{stats.wiringAvg}%</div>
            </div>
          </div>

          {/* Sessions table */}
          <div className="section-header mb-4">
            <h2 style={{ fontSize: '1.0625rem' }}>Practice Sessions</h2>
          </div>
          <div className="table-wrapper mb-6" style={{ overflowX: 'auto' }}>
            <div style={{ minWidth: 560 }}>
              <div className="table-header" style={{ gridTemplateColumns: '1fr 1.5fr 1fr auto auto' }}>
                <div className="table-cell">Date</div>
                <div className="table-cell">Scenario</div>
                <div className="table-cell">Student</div>
                <div className="table-cell">Language</div>
                <div className="table-cell">Score</div>
              </div>
              {sessions.map(s => (
                <div key={s.id} className="table-row" style={{ gridTemplateColumns: '1fr 1.5fr 1fr auto auto' }}>
                  <div className="table-cell" style={{ color: 'var(--muted)', fontSize: '0.8125rem' }}>{formatDate(s.date)}</div>
                  <div className="table-cell" style={{ gap: 8 }}>
                    <span className="badge badge-blue" style={{ fontSize: '0.68rem' }}>{s.scenario === 'motor' ? 'EL-01' : 'EL-02'}</span>
                    <span style={{ fontWeight: 500 }}>{s.scenarioTitle}</span>
                  </div>
                  <div className="table-cell">{s.studentName}</div>
                  <div className="table-cell">
                    <span className="badge badge-muted" style={{ fontSize: '0.72rem' }}>
                      {s.language === 'en' ? 'EN' : s.language === 'hi' ? 'HI' : 'MR'}
                    </span>
                  </div>
                  <div className="table-cell">
                    <div className={`score-chip ${getScoreClass(s.score)}`}>{s.score}%</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Scenario-wise performance */}
          <div className="section-header mb-4">
            <h2 style={{ fontSize: '1.0625rem' }}>Scenario Performance</h2>
          </div>
          <div className="stats-grid mb-6">
            {[
              { id: 'motor', tag: 'EL-01', name: 'Motor Overheating', count: stats.motor, avg: stats.motorAvg },
              { id: 'wiring', tag: 'EL-02', name: 'Safe Wiring Inspection', count: stats.wiring, avg: stats.wiringAvg },
            ].map(s => (
              <div key={s.id} className="stat-card" style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                <span className="badge badge-blue">{s.tag}</span>
                <div style={{ flex: 1 }}>
                  <div className="stat-label">{s.name}</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: s.avg >= 70 ? 'var(--green)' : s.avg >= 50 ? 'var(--blue)' : 'var(--amber)' }}>
                    {s.avg}%
                  </div>
                  <div className="stat-sub">{s.count} session{s.count !== 1 ? 's' : ''}</div>
                </div>
                <div style={{ width: 64 }}>
                  <div className="progress-bar" style={{ height: 8 }}>
                    <div className="progress-fill" style={{ width: `${s.avg}%`, background: s.avg >= 70 ? 'var(--green)' : s.avg >= 50 ? 'var(--blue)' : 'var(--amber)' }} />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Commonly missed steps */}
          <div className="section-header mb-4">
            <h2 style={{ fontSize: '1.0625rem' }}>Frequently Missed Steps</h2>
          </div>
          <div className="panel mb-6">
            <p style={{ fontSize: '0.875rem', color: 'var(--muted)', marginBottom: '1rem' }}>
              These assessment criteria were most commonly not addressed in practice answers:
            </p>
            <div className="missed-tags">
              {COMMONLY_MISSED.map(m => (
                <span key={m} className="missed-tag">{m}</span>
              ))}
            </div>
            <div style={{ marginTop: '1rem', padding: '0.875rem 1rem', background: 'var(--blue-xs)', border: '1px solid rgba(53,89,216,0.15)', borderRadius: 'var(--r-sm)', fontSize: '0.8375rem', color: 'var(--blue)' }}>
              Trainer tip: Review electrical isolation and lockout-tagout procedures with learners who miss the isolation step — it is the highest safety risk.
            </div>
          </div>
        </div>
      </div>

      <div id="toast" role="alert" aria-live="polite" />
    </div>
  );
};

export default TrainerPage;
