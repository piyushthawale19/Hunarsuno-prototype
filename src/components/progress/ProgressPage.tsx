import React, { useState } from 'react';
import type { AppState, ApiMode, Lang, View } from '../../App';
import Navbar from '../common/Navbar';

interface Props {
  state: AppState;
  apiMode: ApiMode;
  onNavigate: (view: View) => void;
  onLanguageChange: (lang: Lang) => void;
  onEditProfile: () => void;
  onDashboard: () => void;
  onClearHistory: () => void;
  onScenarioStart: (scenarioId: string) => void;
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch { return iso; }
}

function getScoreColor(score: number): string {
  if (score >= 75) return 'var(--green)';
  if (score >= 50) return 'var(--blue)';
  return 'var(--amber)';
}

function getScoreClass(score: number): string {
  if (score >= 75) return 'high';
  if (score >= 50) return 'mid';
  return 'low';
}

const LANG_LABEL: Record<string, string> = { en: 'English', hi: 'हिन्दी', mr: 'मराठी' };

const ProgressPage: React.FC<Props> = ({
  state,
  apiMode,
  onNavigate,
  onLanguageChange,
  onEditProfile,
  onClearHistory,
  onScenarioStart,
}) => {
  const { history, studentName, preferredLanguage } = state;
  const [confirmClear, setConfirmClear] = useState(false);

  const avgScore = history.length > 0
    ? Math.round(history.reduce((s, h) => s + h.score, 0) / history.length)
    : null;

  const bestScore = history.length > 0
    ? Math.max(...history.map(h => h.score))
    : null;

  const handleClear = () => {
    if (confirmClear) {
      onClearHistory();
      setConfirmClear(false);
    } else {
      setConfirmClear(true);
    }
  };

  return (
    <div className="progress-page">
      <Navbar
        activeView="progress"
        apiMode={apiMode}
        language={preferredLanguage}
        onLanguageChange={onLanguageChange}
        onNavigate={onNavigate}
        onEditProfile={onEditProfile}
      />

      <div className="progress-body">
        <div className="container">
          {/* Header */}
          <div className="progress-header">
            <p className="welcome-eyebrow">Your Learning Journey</p>
            <h1 className="welcome-name" style={{ fontSize: 'clamp(1.4rem, 2.5vw, 1.9rem)' }}>
              Practice Progress
            </h1>
            <p className="welcome-sub">{studentName || 'Student'} · {LANG_LABEL[preferredLanguage] || 'English'}</p>
          </div>

          {/* Summary stats */}
          <div className="stats-grid mb-6">
            <div className="stat-card">
              <div className="stat-label">Total Sessions</div>
              <div className="stat-value">{history.length}</div>
              <div className="stat-sub">Practice attempts</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Average Score</div>
              <div className="stat-value" style={{ color: avgScore !== null ? getScoreColor(avgScore) : 'var(--muted-light)' }}>
                {avgScore !== null ? `${avgScore}%` : '—'}
              </div>
              <div className="stat-sub">Across all sessions</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Best Score</div>
              <div className="stat-value" style={{ color: bestScore !== null ? getScoreColor(bestScore) : 'var(--muted-light)' }}>
                {bestScore !== null ? `${bestScore}%` : '—'}
              </div>
              <div className="stat-sub">Personal best</div>
            </div>
          </div>

          {/* Insight card */}
          {history.length >= 2 && (() => {
            const recent = history[0].score;
            const previous = history[1].score;
            const diff = recent - previous;
            return (
              <div className="insight-card mb-6">
                <div className="insight-text">
                  {diff >= 0
                    ? `Your score improved by ${diff} points since your last session. Consistent practice builds confidence.`
                    : `Your score changed by ${diff} points. Review the missed steps from your last session and try again.`
                  }
                </div>
              </div>
            );
          })()}

          {/* Practice quick-start */}
          {history.length > 0 && (
            <div style={{ background: 'var(--blue-xs)', border: '1px solid rgba(53,89,216,0.15)', borderRadius: 'var(--r)', padding: '1.25rem 1.5rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--blue)', marginBottom: 4 }}>Ready to practise again?</div>
                <div style={{ fontSize: '0.875rem', color: 'var(--navy)' }}>Jump straight into a scenario to improve your score.</div>
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button className="btn btn-primary btn-sm" onClick={() => onScenarioStart('motor')}>Motor Overheating</button>
                <button className="btn btn-secondary btn-sm" onClick={() => onScenarioStart('wiring')}>Wiring Inspection</button>
              </div>
            </div>
          )}

          {/* Session header */}
          <div className="section-header mb-4">
            <h2 style={{ fontSize: '1.0625rem' }}>All Practice Sessions</h2>
            {history.length > 0 && (
              <button
                className={`btn btn-sm ${confirmClear ? 'btn-danger' : 'btn-ghost'}`}
                onClick={handleClear}
              >
                {confirmClear ? 'Confirm Clear All' : 'Clear History'}
              </button>
            )}
          </div>

          {/* History list */}
          {history.length === 0 ? (
            <div className="empty-state" style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r)', padding: '3rem 2rem' }}>
              <div className="empty-state-icon">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              </div>
              <h3>No sessions yet</h3>
              <p>Your practice sessions appear here after you complete a scenario. Start with Motor Overheating.</p>
              <button className="btn btn-primary btn-sm mt-4" onClick={() => onScenarioStart('motor')}>
                Start First Session
              </button>
            </div>
          ) : (
            <div className="history-list">
              {history.map((entry, i) => (
                <div key={entry.id} className="history-entry">
                  <div className="history-entry-icon">
                    <span className="badge badge-blue">{entry.scenario === 'motor' ? 'EL-01' : 'EL-02'}</span>
                  </div>
                  <div className="history-entry-info">
                    <div className="history-entry-title">{entry.scenarioTitle}</div>
                    <div className="history-entry-meta">
                      {formatDate(entry.date)} · {LANG_LABEL[entry.language] || 'English'}
                      {i === 0 && (
                        <span className="badge badge-blue" style={{ marginLeft: 8, fontSize: '0.68rem' }}>Latest</span>
                      )}
                    </div>
                  </div>
                  <div className="history-score-col">
                    <div className={`score-chip ${getScoreClass(entry.score)}`} style={{ fontSize: '0.9rem', padding: '5px 14px' }}>
                      {entry.score}%
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--muted-light)' }}>
                      {entry.score >= 75 ? 'Strong' : entry.score >= 50 ? 'Progress' : 'Practise more'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {confirmClear && (
            <div style={{ marginTop: '1rem', padding: '1rem', background: 'var(--danger-soft)', border: '1px solid rgba(180,35,24,0.2)', borderRadius: 'var(--r-sm)', fontSize: '0.875rem', color: 'var(--danger)' }}>
              This will delete all {history.length} practice records stored on this device. This cannot be undone.
              <div style={{ marginTop: '0.75rem', display: 'flex', gap: 10 }}>
                <button className="btn btn-danger btn-sm" onClick={handleClear}>Yes, Clear All</button>
                <button className="btn btn-secondary btn-sm" onClick={() => setConfirmClear(false)}>Cancel</button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div id="toast" role="alert" aria-live="polite" />
    </div>
  );
};

export default ProgressPage;
