import React, { useState } from 'react';
import type { Lang, Trade, AppState } from '../../App';

interface Props {
  initial: {
    name: string;
    trade: Trade | null;
    language: Lang;
    skillLevel: AppState['skillLevel'];
  };
  onComplete: (name: string, trade: Trade, language: Lang, skillLevel: AppState['skillLevel']) => void;
  onBack: () => void;
}

type Step = 1 | 2 | 3;

const OnboardingPage: React.FC<Props> = ({ initial, onComplete, onBack }) => {
  const [step, setStep] = useState<Step>(1);
  const [name, setName]       = useState(initial.name || '');
  const [trade, setTrade]     = useState<Trade>(initial.trade || 'electrician');
  const [lang, setLang]       = useState<Lang>(initial.language || 'en');
  const [level, setLevel]     = useState<AppState['skillLevel']>(initial.skillLevel || 'beginner');
  const [nameError, setNameError] = useState('');

  const goNext = () => {
    if (step === 1) {
      if (!name.trim() || name.trim().length < 2) {
        setNameError('Please enter at least 2 characters.');
        return;
      }
      setNameError('');
    }
    setStep(prev => Math.min(prev + 1, 3) as Step);
  };

  const goBack = () => {
    if (step === 1) { onBack(); return; }
    setStep(prev => Math.max(prev - 1, 1) as Step);
  };

  const handleFinish = () => {
    onComplete(name.trim(), trade, lang, level);
  };

  const dots = [1, 2, 3] as Step[];

  return (
    <div className="onboarding-page">
      {/* Nav */}
      <nav className="onboarding-nav">
        <div className="container onboarding-nav-inner">
          <div className="landing-logo" style={{ cursor: 'pointer' }} onClick={onBack}>
            <div className="logo-mark">HS</div>
            HunarSuno
          </div>
          <span style={{ fontSize: '0.8125rem', color: 'var(--muted)' }}>Step {step} of 3</span>
        </div>
      </nav>

      <div className="onboarding-body">
        <div className="onboarding-card">
          {/* Step dots */}
          <div className="onboarding-step-nav" aria-label="Progress">
            {dots.map(d => (
              <div
                key={d}
                className={`onboarding-step-dot${d === step ? ' active' : d < step ? ' done' : ''}`}
                aria-current={d === step ? 'step' : undefined}
              />
            ))}
          </div>

          {/* Step 1 — Name */}
          {step === 1 && (
            <>
              <p className="onboarding-eyebrow">Step 1 of 3 — Your Profile</p>
              <h2 className="onboarding-title">What should we call you?</h2>
              <p className="onboarding-subtitle">Your name appears on the dashboard and practice reports.</p>

              <div className="field-group">
                <label className="field-label" htmlFor="ob-name">Full name</label>
                <input
                  id="ob-name"
                  type="text"
                  placeholder="e.g. Ramesh Pawar"
                  value={name}
                  onChange={e => { setName(e.target.value); setNameError(''); }}
                  onKeyDown={e => e.key === 'Enter' && goNext()}
                  autoFocus
                  autoComplete="name"
                />
                {nameError && <span className="field-error">{nameError}</span>}
              </div>

              <div className="field-group mt-4">
                <label className="field-label">Skill level</label>
                <div className="pill-group">
                  {(['beginner', 'intermediate', 'advanced'] as AppState['skillLevel'][]).map(l => (
                    <div key={l} className="pill-option">
                      <input
                        type="radio"
                        id={`level-${l}`}
                        name="level"
                        value={l}
                        checked={level === l}
                        onChange={() => setLevel(l)}
                      />
                      <label htmlFor={`level-${l}`}>
                        {l === 'beginner' ? '🌱 Beginner' : l === 'intermediate' ? '📈 Intermediate' : '⭐ Advanced'}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Step 2 — Trade */}
          {step === 2 && (
            <>
              <p className="onboarding-eyebrow">Step 2 of 3 — Trade Selection</p>
              <h2 className="onboarding-title">Which trade are you studying?</h2>
              <p className="onboarding-subtitle">Scenarios and assessment criteria are tailored to your trade.</p>

              <div className="trade-cards" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
                {[
                  { id: 'electrician', icon: '⚡', name: 'Electrician', desc: '2 scenarios available', available: true },
                  { id: 'fitter',      icon: '🔧', name: 'Fitter',      desc: 'Coming soon', available: false },
                  { id: 'mechanic',    icon: '⚙',  name: 'Mechanic',    desc: 'Coming soon', available: false },
                ].map(t => (
                  <div
                    key={t.id}
                    className={`trade-card${trade === t.id ? ' selected' : ''}${!t.available ? ' disabled' : ''}`}
                    onClick={() => t.available && setTrade(t.id as Trade)}
                    role="button"
                    tabIndex={t.available ? 0 : -1}
                    aria-pressed={trade === t.id}
                    onKeyDown={e => e.key === 'Enter' && t.available && setTrade(t.id as Trade)}
                  >
                    <div className="trade-card-icon" style={{ fontSize: '2rem' }}>{t.icon}</div>
                    <div className="trade-card-name">{t.name}</div>
                    <div className="trade-card-soon" style={t.available ? { background: 'var(--green-soft)', color: 'var(--green)' } : {}}>
                      {t.available ? '✓ Ready' : 'Soon'}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Step 3 — Language */}
          {step === 3 && (
            <>
              <p className="onboarding-eyebrow">Step 3 of 3 — Language</p>
              <h2 className="onboarding-title">Preferred practice language?</h2>
              <p className="onboarding-subtitle">You can mix languages freely during a session. Choose the one you're most comfortable with.</p>

              <div className="lang-cards" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
                {[
                  { code: 'en', flag: '🇮🇳', name: 'English',  native: 'English' },
                  { code: 'hi', flag: '🇮🇳', name: 'Hindi',    native: 'हिन्दी' },
                  { code: 'mr', flag: '🇮🇳', name: 'Marathi',  native: 'मराठी' },
                ].map(l => (
                  <div
                    key={l.code}
                    className={`lang-card${lang === l.code ? ' selected' : ''}`}
                    onClick={() => setLang(l.code as Lang)}
                    role="button"
                    tabIndex={0}
                    aria-pressed={lang === l.code}
                    onKeyDown={e => e.key === 'Enter' && setLang(l.code as Lang)}
                  >
                    <div style={{ fontSize: '1.75rem' }}>{l.flag}</div>
                    <div className="lang-card-name">{l.name}</div>
                    <div className="lang-card-native">{l.native}</div>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: '1.25rem', background: 'var(--blue-xs)', border: '1px solid rgba(53,89,216,0.15)', borderRadius: 'var(--r-sm)', padding: '0.875rem 1rem', fontSize: '0.825rem', color: 'var(--blue)' }}>
                💡 You can say answers in mixed Hindi-English (Hinglish) or Marathi-English. The AI examiner understands both.
              </div>
            </>
          )}

          {/* Actions */}
          <div className="onboarding-actions">
            <button className="btn btn-secondary" onClick={goBack}>
              {step === 1 ? '← Back' : '← Previous'}
            </button>
            {step < 3 ? (
              <button className="btn btn-primary" onClick={goNext}>
                Next →
              </button>
            ) : (
              <button className="btn btn-primary" onClick={handleFinish}>
                Go to Dashboard →
              </button>
            )}
          </div>
        </div>
      </div>

      <div id="toast" role="alert" aria-live="polite"></div>
    </div>
  );
};

export default OnboardingPage;
