import React from 'react';
import type { AppState, ApiMode } from '../../App';

interface Props {
  state: AppState;
  apiMode: ApiMode;
  onRetry: () => void;
  onDashboard: () => void;
  onProgress: () => void;
}

function getScoreColor(score: number): string {
  if (score >= 75) return 'var(--green)';
  if (score >= 50) return 'var(--blue)';
  return 'var(--amber)';
}

function getScoreLabel(score: number): string {
  if (score >= 80) return 'STRONG PERFORMANCE';
  if (score >= 60) return 'GOOD PROGRESS';
  if (score >= 40) return 'KEEP PRACTISING';
  return 'REVIEW BASICS';
}

const CATEGORY_LABELS: Record<string, string> = {
  stop:     'Safety-First Action',
  isolate:  'Electrical Isolation & Verification',
  diagnose: 'Fault Diagnosis',
  tools:    'Inspection Tool Selection',
  explain:  'Reasoning & Escalation',
};

const ResultsPage: React.FC<Props> = ({ state, apiMode, onRetry, onDashboard, onProgress }) => {
  const { score, assessment, selectedScenario } = state;

  if (!assessment || score === null) {
    return (
      <div className="results-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <div style={{ textAlign: 'center' }}>
          <p style={{ color: 'var(--muted)', marginBottom: '1rem' }}>No assessment data found.</p>
          <button className="btn btn-primary" onClick={onDashboard}>Back to Dashboard</button>
        </div>
      </div>
    );
  }

  const scoreColor = getScoreColor(score);
  const scoreLabel = getScoreLabel(score);
  const scenarioName = selectedScenario === 'motor' ? 'Motor Overheating' : selectedScenario === 'wiring' ? 'Safe Wiring Inspection' : selectedScenario || '';

  return (
    <div className="results-page">
      <nav className="results-nav">
        <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div className="landing-logo" style={{ cursor: 'pointer' }} onClick={onDashboard}>
            <div className="logo-mark">HS</div>
            <span>HunarSuno</span>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <span className={`ai-mode-pill ${apiMode === 'gemini' ? 'gemini' : 'demo'}`}>
              <span className="status-dot" style={{ background: apiMode === 'gemini' ? 'var(--green)' : 'var(--amber)' }} />
              <span className="ai-mode-text">{apiMode === 'gemini' ? 'Gemini AI Connected' : 'Offline Demo Mode'}</span>
            </span>
            <button className="btn btn-secondary btn-sm" onClick={onDashboard}>← Dashboard</button>
          </div>
        </div>
      </nav>

      <div className="results-body">
        <div className="container">
          <div className="results-hero">
            <div className="results-eyebrow">
              Practice Complete · {scenarioName}
            </div>
            <h1 className="results-title">
              Every attempt makes <span>you stronger.</span>
            </h1>
            <p className="results-desc">
              Here's your practice report based on the answers you shared.
              {apiMode === 'demo' && ' (Offline Demo Mode — using local checklist scoring)'}
            </p>
          </div>

          <div className="results-grid">
            {/* Double-Bezel Score panel */}
            <div>
              <div className="double-bezel" style={{ position: 'sticky', top: 90 }}>
                <div className="double-bezel-core score-panel" style={{ position: 'static', border: 0 }}>
                  <div
                    className="score-circle"
                    style={{ '--pct': score } as React.CSSProperties}
                    role="img"
                    aria-label={`Score: ${score} out of 100`}
                  >
                    <div style={{ position: 'relative', zIndex: 1, textAlign: 'center' }}>
                      <div className="score-number" style={{ color: scoreColor }}>{score}</div>
                      <div className="score-denom">/ 100</div>
                    </div>
                  </div>

                  <div style={{ textAlign: 'center' }}>
                    <span className="label-tag" style={{ fontSize: '0.68rem', color: scoreColor, marginBottom: '0.4rem', justifyContent: 'center' }}>{scoreLabel}</span>
                    <div className="score-message">{assessment.message}</div>
                  </div>

                  <p className="score-note">
                    Practice checklist score. This is not an official trade assessment.
                  </p>

                  {assessment.missedSafety && (
                    <div className="safety-alert">
                      <div className="safety-alert-text">
                        <strong>Safety gap detected:</strong> Electrical isolation/lockout before inspection was not clearly mentioned.
                      </div>
                    </div>
                  )}

                  <div className="results-actions" style={{ flexDirection: 'column', width: '100%' }}>
                    <button className="btn btn-primary btn-full btn-island" onClick={onRetry}>
                      <span>Practise Again</span>
                      <span className="btn-island-circle">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-3.9"/></svg>
                      </span>
                    </button>
                    <button className="btn btn-secondary btn-full" onClick={onDashboard}>
                      ← Back to Dashboard
                    </button>
                    <button className="btn btn-ghost btn-full" onClick={onProgress}>
                      View Progress →
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Detailed feedback */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* Five Skill Categories Breakdown */}
              <div className="checks-panel">
                <div className="checks-title">Five Skill Categories</div>
                <div className="skill-bars">
                  {assessment.checks.map(check => (
                    <div key={check.id} className="skill-bar-row">
                      <div className="skill-bar-head">
                        <span>{CATEGORY_LABELS[check.id] || check.title}</span>
                        <span className={`badge ${check.passed ? 'badge-green' : 'badge-amber'}`}>
                          {check.passed ? 'Demonstrated' : 'Needs Review'}
                        </span>
                      </div>
                      <div className="progress-bar">
                        <div
                          className="progress-fill"
                          style={{
                            width: check.passed ? '100%' : '20%',
                            background: check.passed ? 'var(--green)' : 'var(--amber)',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Checklist */}
              <div className="checks-panel">
                <div className="checks-title">Detailed Assessment Checklist</div>
                {assessment.checks.map(check => (
                  <div key={check.id} className="check-item">
                    <div className={`check-icon ${check.passed ? 'pass' : 'fail'}`}>
                      {check.passed ? '✓' : '✗'}
                    </div>
                    <div>
                      <div className="check-label">{check.title}</div>
                      {!check.passed && (
                        <div style={{ fontSize: '0.775rem', color: 'var(--muted)', marginTop: 2 }}>
                          Not clearly mentioned in your answers.
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Strengths */}
              {assessment.strengths.length > 0 && (
                <div className="panel">
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--green)', marginBottom: '0.875rem' }}>
                    Strengths
                  </div>
                  <ul style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {assessment.strengths.map(s => (
                      <li key={s} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: '0.875rem', color: 'var(--navy)' }}>
                        <span style={{ color: 'var(--green)', flexShrink: 0 }}>✓</span>
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Areas for improvement */}
              {assessment.areasForImprovement.length > 0 && (
                <div className="panel">
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--amber)', marginBottom: '0.875rem' }}>
                    Missed Steps & Areas to Improve
                  </div>
                  <ul style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {assessment.areasForImprovement.map(a => (
                      <li key={a} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: '0.875rem', color: 'var(--navy)' }}>
                        <span style={{ color: 'var(--amber)', flexShrink: 0 }}>→</span>
                        {a}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Critical safety */}
              {assessment.criticalSafetyMistakes.length > 0 && (
                <div className="safety-alert">
                  <div>
                    <div className="safety-alert-text" style={{ fontWeight: 700, marginBottom: 4 }}>Critical Safety Issue</div>
                    <ul style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {assessment.criticalSafetyMistakes.map(m => (
                        <li key={m} className="safety-alert-text">• {m}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {/* Instructor note */}
              <div style={{ background: 'var(--blue-xs)', border: '1px solid rgba(53,89,216,0.15)', borderRadius: 'var(--r)', padding: '1.25rem 1.5rem' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--blue)', marginBottom: '0.5rem' }}>
                  Trainer Note
                </div>
                <p style={{ fontSize: '0.875rem', color: 'var(--navy)', marginBottom: 0 }}>{assessment.instructorReview}</p>
              </div>

              {/* Recommended next */}
              <div className="panel" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <span className="badge badge-blue">
                  {assessment.recommendedNextScenario === 'motor' ? 'EL-01' : 'EL-02'}
                </span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 4 }}>Recommended Next</div>
                  <div style={{ fontSize: '0.9375rem', fontWeight: 700, color: 'var(--navy)' }}>
                    {assessment.recommendedNextScenario === 'motor' ? 'Motor Overheating' : 'Safe Wiring Inspection'}
                  </div>
                </div>
                <button className="btn btn-secondary btn-sm" onClick={onDashboard}>
                  Try it →
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div id="toast" role="alert" aria-live="polite" />
    </div>
  );
};

export default ResultsPage;
