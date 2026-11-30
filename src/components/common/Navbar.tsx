import React, { useState } from 'react';
import type { ApiMode, Lang, View } from '../../App';

interface NavbarProps {
  activeView: View;
  apiMode: ApiMode;
  language?: Lang;
  onLanguageChange?: (lang: Lang) => void;
  onNavigate: (view: View) => void;
  onEditProfile?: () => void;
}

const Navbar: React.FC<NavbarProps> = ({
  activeView,
  apiMode,
  language,
  onLanguageChange,
  onNavigate,
  onEditProfile,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems: Array<{ id: View; label: string }> = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'progress',  label: 'Progress' },
    { id: 'trainer',   label: 'Trainer' },
  ];

  const handleNav = (view: View) => {
    setMenuOpen(false);
    onNavigate(view);
  };

  return (
    <nav className="nav" aria-label="Primary navigation">
      <div className="container nav-inner">
        <button
          type="button"
          className="nav-logo"
          onClick={() => handleNav('landing')}
          style={{ background: 'none', border: 0, padding: 0 }}
          aria-label="HunarSuno Home"
        >
          <div className="nav-logo-mark">HS</div>
          <span>HunarSuno</span>
        </button>

        <div className="nav-links">
          {navItems.map(item => (
            <button
              key={item.id}
              type="button"
              className={`nav-link${activeView === item.id ? ' active' : ''}`}
              onClick={() => handleNav(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="nav-actions">
          {language && onLanguageChange && (
            <select
              aria-label="Select language"
              value={language}
              onChange={e => onLanguageChange(e.target.value as Lang)}
              className="nav-lang-select"
            >
              <option value="en">EN</option>
              <option value="hi">HI</option>
              <option value="mr">MR</option>
            </select>
          )}

          <span className={`ai-mode-pill ${apiMode === 'gemini' ? 'gemini' : 'demo'}`}>
            <span className="status-dot" style={{ background: apiMode === 'gemini' ? 'var(--green)' : 'var(--amber)' }} />
            <span className="ai-mode-text">{apiMode === 'gemini' ? 'Gemini AI Connected' : 'Offline Demo Mode'}</span>
          </span>

          {onEditProfile && (
            <button type="button" className="btn btn-secondary btn-sm nav-profile-btn" onClick={onEditProfile}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
              </svg>
              <span>Profile</span>
            </button>
          )}

          <button
            type="button"
            className={`nav-hamburger btn btn-ghost btn-icon${menuOpen ? ' open' : ''}`}
            onClick={() => setMenuOpen(o => !o)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            <span className="ham-line top" />
            <span className="ham-line bot" />
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="mobile-drawer">
          <div className="container mobile-drawer-inner">
            {navItems.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className={`mobile-drawer-link${activeView === item.id ? ' active' : ''}`}
                style={{ animationDelay: `${idx * 50}ms` }}
                onClick={() => handleNav(item.id)}
              >
                {item.label}
              </button>
            ))}
            {onEditProfile && (
              <button
                type="button"
                className="mobile-drawer-link"
                style={{ animationDelay: '150ms' }}
                onClick={() => { setMenuOpen(false); onEditProfile(); }}
              >
                Edit Profile
              </button>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;

