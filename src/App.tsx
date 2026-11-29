import React, { useEffect, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { GameTable } from './components/GameTable';
import { StrategyLab } from './components/StrategyLab';
import {
  LOCALES,
  Locale,
  TRANSLATIONS,
  getLocaleFromPathname,
  getPathForLocale,
} from './i18n/translations';

type ActiveTab = 'play' | 'strategy';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('play');
  const [showRules, setShowRules] = useState(false);
  const [locale, setLocale] = useState<Locale>(() =>
    getLocaleFromPathname(window.location.pathname),
  );

  const t = TRANSLATIONS[locale];

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = t.pageTitle;
  }, [locale, t.pageTitle]);

  useEffect(() => {
    const onPopState = () => {
      setLocale(getLocaleFromPathname(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (!showRules) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowRules(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showRules]);

  const handleSelectLocale = (next: Locale) => {
    if (next === locale) return;
    const nextPath = getPathForLocale(next);
    window.history.pushState({}, '', nextPath);
    setLocale(next);
  };

  return (
    <div className="app-shell">
      <header className="top-nav">
        <div className="brand-block">
          <div className="brand-seal" aria-hidden="true">
            孫
          </div>
          <div>
            <h1 className="brand-title">{t.brandTitle}</h1>
            <p className="brand-tagline">{t.brandTagline}</p>
          </div>
        </div>

        <div className="nav-right">
          <button
            type="button"
            className="how-to-btn"
            onClick={() => setShowRules(true)}
          >
            {t.howToPlayBtn}
          </button>

          <nav className="mode-tabs" aria-label={t.primaryViewAria}>
            <button
              type="button"
              className={`mode-tab ${activeTab === 'play' ? 'active' : ''}`}
              onClick={() => setActiveTab('play')}
            >
              {t.tabPlay}
            </button>
            <button
              type="button"
              className={`mode-tab ${activeTab === 'strategy' ? 'active' : ''}`}
              onClick={() => setActiveTab('strategy')}
            >
              {t.tabStrategy}
            </button>
          </nav>

          <div className="lang-switcher" role="group" aria-label={t.languageAria}>
            {LOCALES.map((code) => (
              <a
                key={code}
                href={getPathForLocale(code)}
                className={`lang-btn ${locale === code ? 'active' : ''}`}
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                    e.preventDefault();
                    handleSelectLocale(code);
                  }
                }}
              >
                {code.toUpperCase()}
              </a>
            ))}
          </div>
        </div>
      </header>

      <main className="main-stage">
        {activeTab === 'play' ? (
          <GameTable t={t} onOpenStrategyLab={() => setActiveTab('strategy')} />
        ) : (
          <StrategyLab t={t} locale={locale} />
        )}
      </main>

      <footer className="app-footer">
        <span>
          {t.footerBeforeBook}
          <em>Master Sun&apos;s Problem</em>
          {t.footerAfterBook}
        </span>
        <span className="footer-sep" aria-hidden="true">·</span>
        <a
          href="https://www.amazon.com/dp/0691277729"
          target="_blank"
          rel="noopener noreferrer"
          className="footer-link"
        >
          {t.footerAmazon}
        </a>
      </footer>

      {showRules && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={() => setShowRules(false)}
        >
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="rules-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2 id="rules-modal-title" className="modal-title">
                {t.howToPlayTitle}
              </h2>
              <button
                type="button"
                className="modal-close"
                aria-label={t.howToPlayClose}
                onClick={() => setShowRules(false)}
              >
                ✕
              </button>
            </div>

            <ol className="rules-list">
              {t.howToPlayRules.map((rule, i) => (
                <li key={i} className="rule-item">
                  <span className="rule-num">{i + 1}</span>
                  <div>
                    <strong className="rule-title">{rule.title}</strong>
                    <p className="rule-body">{rule.body}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="rules-rank-note">{t.howToPlayRankOrder}</div>
            <p className="rules-question">{t.howToPlayQuestion}</p>

            <div className="modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setShowRules(false);
                  setActiveTab('strategy');
                }}
              >
                {t.howToPlaySeeStrategy}
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setShowRules(false)}
              >
                {t.howToPlayGotIt}
              </button>
            </div>
          </div>
        </div>
      )}

      <Analytics />
    </div>
  );
};

export default App;
