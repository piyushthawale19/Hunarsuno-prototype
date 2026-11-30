import React, { useState } from 'react';
import type { Lang, Trade, ApiMode, AppState } from '../../App';

interface Props {
  initialName: string;
  initialTrade: Trade | null;
  initialLanguage: Lang;
  apiMode: ApiMode;
  onStart: (name: string, trade: Trade, language: Lang, skillLevel: AppState['skillLevel']) => void;
  onGoToOnboarding: () => void;
}

const FEATURES = [
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2a3 3 0 0 1 3 3v7a3 3 0 0 1-6 0V5a3 3 0 0 1 3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/>
      </svg>
    ),
    color: 'blue',
    title: 'Voice-First Examination',
    desc: 'Answer real trade questions by speaking in your own language — no writing required.',
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" y1="16" x2="8" y2="16"/><line x1="16" y1="16" x2="16" y2="16"/>
      </svg>
    ),
    color: 'green',
    title: 'AI-Powered Examiner',
    desc: 'Google Gemini asks contextual follow-up questions, listens carefully, and gives honest feedback.',
  },
  {
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
      </svg>
    ),
    color: 'violet',
    title: 'Three Language Support',
    desc: 'Practice in English, Hindi or Marathi — or mix them freely in a single session.',
  },
];

const STEPS = [
  { num: '01', title: 'Pick your trade', desc: 'Choose Electrician and select a real workplace scenario.' },
  { num: '02', title: 'Hear the question', desc: 'The AI examiner presents a scenario and asks what you would do.' },
  { num: '03', title: 'Speak your answer', desc: 'Tap the microphone, explain your approach, or type if voice is unavailable.' },
  { num: '04', title: 'Get instant feedback', desc: 'See a 5-skill breakdown and clear suggestions for your next attempt.' },
];

const LANGS = [
  { code: 'en', badge: 'EN', name: 'English', native: 'English', locale: 'en-IN' },
  { code: 'hi', badge: 'HI', name: 'Hindi',   native: 'हिन्दी',  locale: 'hi-IN' },
  { code: 'mr', badge: 'MR', name: 'Marathi', native: 'मराठी',   locale: 'mr-IN' },
];

const LandingPage: React.FC<Props> = ({ initialName, initialTrade, initialLanguage, apiMode, onStart, onGoToOnboarding }) => {
  const [name, setName]       = useState(initialName || '');
  const [lang, setLang]       = useState<Lang>(initialLanguage || 'en');
  const [trade, setTrade]     = useState<Trade>(initialTrade || 'electrician');
  const [level, setLevel]     = useState<AppState['skillLevel']>('beginner');
  const [nameError, setNameError] = useState('');
  const [mobileMenu, setMobileMenu] = useState(false);

  const handleStart = () => {
    if (!name.trim()) {
      setNameError('Please enter your name to continue.');
      return;
    }
    setNameError('');
    onStart(name.trim(), trade, lang, level);
  };

  return (
    <div className="landing-page">
      {/* Nav */}
      <nav className="landing-nav" aria-label="Landing navigation">
        <div className="container landing-nav-inner">
          <div className="landing-logo">
            <div className="logo-mark">HS</div>
            <span>HunarSuno</span>
          </div>

          <div className="nav-links">
            <a href="#how-it-works" className="nav-link">How It Works</a>
            <a href="#languages" className="nav-link">Languages</a>
          </div>

          <div className="nav-actions">
            <select
              aria-label="Header language selector"
              value={lang}
              onChange={e => setLang(e.target.value as Lang)}
              className="nav-lang-select"
            >
              <option value="en">EN</option>
              <option value="hi">HI</option>
              <option value="mr">MR</option>
            </select>

            <span className={`ai-mode-pill ${apiMode === 'gemini' ? 'gemini' : 'demo'}`}>
              <span className="status-dot" style={{ background: apiMode === 'gemini' ? 'var(--green)' : 'var(--amber)' }} />
              <span className="ai-mode-text">{apiMode === 'gemini' ? 'Gemini AI Connected' : 'Offline Demo Mode'}</span>
            </span>

            <button className="btn btn-secondary btn-sm nav-profile-btn" onClick={onGoToOnboarding}>
              <span>Get Started</span>
            </button>

            <button
              type="button"
              className={`nav-hamburger btn btn-ghost btn-icon${mobileMenu ? ' open' : ''}`}
              onClick={() => setMobileMenu(m => !m)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenu}
            >
              <span className="ham-line top" />
              <span className="ham-line bot" />
            </button>
          </div>
        </div>

        {mobileMenu && (
          <div className="mobile-drawer">
            <div className="container mobile-drawer-inner">
              <a href="#how-it-works" className="mobile-drawer-link" onClick={() => setMobileMenu(false)}>How It Works</a>
              <a href="#languages" className="mobile-drawer-link" onClick={() => setMobileMenu(false)}>Languages</a>
              <button type="button" className="mobile-drawer-link active" onClick={() => { setMobileMenu(false); onGoToOnboarding(); }}>
                Start Onboarding
              </button>
            </div>
          </div>
        )}
      </nav>

      {/* Hero */}
      <section style={{ padding: '0' }}>
        <div className="container">
          <div className="landing-hero">
            {/* Left */}
            <div>
              <div className="hero-eyebrow">Voice-First Practical Learning</div>
              <h1 className="hero-h1">
                Your Practical Skills<br />
                Deserve a <em>Voice.</em>
              </h1>
              <p className="hero-desc">
                HunarSuno helps ITI and polytechnic learners practice real trade scenarios with
                an AI voice examiner — in English, Hindi or Marathi. No pen. No paper. Just your knowledge.
              </p>
              <div className="hero-cta">
                <button className="btn btn-primary btn-xl btn-island" onClick={handleStart}>
                  <span>Start Practising</span>
                  <span className="btn-island-circle">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/>
                    </svg>
                  </span>
                </button>
                <a href="#how-it-works" className="btn btn-secondary btn-xl">
                  Explore How It Works
                </a>
              </div>
              <div className="hero-trust">
                <span>Voice stays on your device</span>
                <span className="hero-trust-dot" />
                <span>Works offline (Demo Mode)</span>
                <span className="hero-trust-dot" />
                <span>Free to practice</span>
              </div>
            </div>

            {/* Right — Double-Bezel quick start form */}
            <div className="hero-visual">
              <div className="double-bezel">
                <div className="double-bezel-core" style={{ padding: '1.75rem' }}>
                  <p className="hero-form-title" style={{ marginBottom: '1rem' }}>Quick start</p>

                  <div className="field-group mb-4">
                    <label className="field-label" htmlFor="hs-name">Your name</label>
                    <input
                      id="hs-name"
                      type="text"
                      placeholder="e.g. Ravi Kumar"
                      value={name}
                      onChange={e => { setName(e.target.value); setNameError(''); }}
                      onKeyDown={e => e.key === 'Enter' && handleStart()}
                      autoComplete="given-name"
                    />
                    {nameError && <span className="field-error">{nameError}</span>}
                  </div>

                  <div className="form-row mb-4">
                    <div className="field-group">
                      <label className="field-label" htmlFor="hs-lang">Language</label>
                      <select id="hs-lang" value={lang} onChange={e => setLang(e.target.value as Lang)}>
                        <option value="en">English</option>
                        <option value="hi">हिन्दी (Hindi)</option>
                        <option value="mr">मराठी (Marathi)</option>
                      </select>
                    </div>
                    <div className="field-group">
                      <label className="field-label" htmlFor="hs-level">Level</label>
                      <select id="hs-level" value={level} onChange={e => setLevel(e.target.value as AppState['skillLevel'])}>
                        <option value="beginner">Beginner</option>
                        <option value="intermediate">Intermediate</option>
                        <option value="advanced">Advanced</option>
                      </select>
                    </div>
                  </div>

                  <div className="field-group mb-4">
                    <label className="field-label">Trade</label>
                    <div className="trade-cards" style={{ gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                      {[
                        { id: 'electrician', label: 'EL', name: 'Electrician', available: true },
                        { id: 'fitter',      label: 'FT', name: 'Fitter',      available: false },
                        { id: 'mechanic',    label: 'MC', name: 'Mechanic',    available: false },
                      ].map(t => (
                        <div
                          key={t.id}
                          className={`trade-card${trade === t.id ? ' selected' : ''}${!t.available ? ' disabled' : ''}`}
                          onClick={() => t.available && setTrade(t.id as Trade)}
                          role="button"
                          tabIndex={t.available ? 0 : -1}
                          aria-pressed={trade === t.id}
                          aria-disabled={!t.available}
                          onKeyDown={e => e.key === 'Enter' && t.available && setTrade(t.id as Trade)}
                        >
                          <div className="badge badge-blue" style={{ fontSize: '0.7rem' }}>{t.label}</div>
                          <div className="trade-card-name">{t.name}</div>
                          {!t.available && <div className="trade-card-soon">Soon</div>}
                        </div>
                      ))}
                    </div>
                  </div>

                  <button className="btn btn-primary btn-full btn-island" onClick={handleStart}>
                    <span>Start Practising</span>
                    <span className="btn-island-circle">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <path d="M5 12h14M12 5l7 7-7 7"/>
                      </svg>
                    </span>
                  </button>
                </div>
              </div>

              {/* Stats */}
              <div className="hero-stats">
                <div className="hero-stat">
                  <div className="hero-stat-value">3</div>
                  <div className="hero-stat-label">Languages</div>
                </div>
                <div className="hero-stat">
                  <div className="hero-stat-value">5</div>
                  <div className="hero-stat-label">Exchanges / Session</div>
                </div>
                <div className="hero-stat">
                  <div className="hero-stat-value">AI</div>
                  <div className="hero-stat-label">Gemini Examiner</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="landing-features">
        <div className="container">
          <p className="section-label">Why HunarSuno?</p>
          <h2 className="section-title">Built for real ITI and polytechnic learners</h2>
          <p className="section-desc">Most practice tools require writing. HunarSuno lets you think and answer in your own voice, in your own language.</p>
          <div className="features-grid">
            {FEATURES.map(f => (
              <div key={f.title} className="feature-card">
                <div className={`feature-icon ${f.color}`}>{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="how-it-works-section" id="how-it-works">
        <div className="container">
          <p className="section-label">Process</p>
          <h2 className="section-title">How a session works</h2>
          <div className="steps-grid">
            {STEPS.map(s => (
              <div key={s.num} className="step-card">
                <div className="step-num">{s.num}</div>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Languages */}
      <section className="languages-section" id="languages">
        <div className="container">
          <p className="section-label">Multilingual support</p>
          <h2 className="section-title">Practice in the language you think in</h2>
          <p className="section-desc">Switch language at any point. Mix Hindi and English freely. The AI examiner adapts.</p>
          <div className="lang-grid">
            {LANGS.map(l => (
              <div key={l.code} className="lang-pill">
                <span className="badge badge-blue">{l.badge}</span>
                <div>
                  <div className="lang-pill-name">{l.name}</div>
                  <div className="lang-pill-code">{l.native} · {l.locale}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="glass-card" style={{ marginTop: '2rem', padding: '1.25rem 1.5rem' }}>
            <strong style={{ fontSize: '0.875rem', color: 'var(--navy)' }}>Privacy & safety</strong>
            <p style={{ fontSize: '0.8375rem', marginTop: '0.4rem', marginBottom: 0 }}>
              Your microphone is only active while you are recording. Voice data is processed in your browser using the Web Speech API — no audio is stored by HunarSuno. Your practice history is saved only on your own device.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="container landing-footer-inner">
          <div className="footer-text">HunarSuno — Voice-First Practical Learning</div>
          <div className="footer-text">Powered by Google Gemini AI</div>
        </div>
      </footer>

      <div id="toast" role="alert" aria-live="polite" />
    </div>
  );
};

export default LandingPage;
