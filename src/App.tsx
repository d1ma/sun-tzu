import React, { useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { GameTable } from './components/GameTable';
import { StrategyLab } from './components/StrategyLab';

type ActiveTab = 'play' | 'strategy';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('play');

  return (
    <div className="app-shell">
      <header className="top-nav">
        <div className="brand-block">
          <div className="brand-seal" aria-hidden="true">
            孫
          </div>
          <div>
            <h1 className="brand-title">Sun Tzu&apos;s Blind Cards</h1>
            <p className="brand-tagline">
              7v7 blind presorted hands · King leads first
            </p>
          </div>
        </div>

        <nav className="mode-tabs" aria-label="Primary view">
          <button
            type="button"
            className={`mode-tab ${activeTab === 'play' ? 'active' : ''}`}
            onClick={() => setActiveTab('play')}
          >
            ⚔ Play
          </button>
          <button
            type="button"
            className={`mode-tab ${activeTab === 'strategy' ? 'active' : ''}`}
            onClick={() => setActiveTab('strategy')}
          >
            ✦ Strategy &amp; Proof
          </button>
        </nav>
      </header>

      <main className="main-stage">
        {activeTab === 'play' ? (
          <GameTable onOpenStrategyLab={() => setActiveTab('strategy')} />
        ) : (
          <StrategyLab />
        )}
      </main>

      <footer className="app-footer">
        <span>
          Inspired by <em>Master Sun&apos;s Problem</em> by Dana Mackenzie
        </span>
        <span className="footer-sep" aria-hidden="true">·</span>
        <a
          href="https://www.amazon.com/dp/0691277729"
          target="_blank"
          rel="noopener noreferrer"
          className="footer-link"
        >
          View on Amazon ↗
        </a>
      </footer>
      <Analytics />
    </div>
  );
};

export default App;
