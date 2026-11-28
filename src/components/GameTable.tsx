import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  Card,
  Clash,
  HAND_SIZE,
  MatchAnalysis,
  RevealMode,
  SHIFT_AMOUNT,
  analyzeCompletedMatch,
  dealPresortedHands,
  generateKingOrder,
  getSlotLabel,
  suitSymbol,
} from '../game/engine';
import { sound } from '../game/sound';
import { PlayingCard } from './PlayingCard';

interface GameTableProps {
  onOpenStrategyLab: () => void;
}

type Phase = 'dealing' | 'sorting' | 'awaiting-player' | 'resolving' | 'showdown' | 'finished';

interface SessionStats {
  played: number;
  won: number;
  streak: number;
}

const INITIAL_STATS: SessionStats = {
  played: 0,
  won: 0,
  streak: 0,
};

export const GameTable: React.FC<GameTableProps> = ({ onOpenStrategyLab }) => {
  const [revealMode, setRevealMode] = useState<RevealMode>('pure-blind');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showCounterfactual, setShowCounterfactual] = useState(false);

  const [kingHand, setKingHand] = useState<Card[]>([]);
  const [playerHand, setPlayerHand] = useState<Card[]>([]);
  const [kingOrder, setKingOrder] = useState<number[]>([]);
  const [clashes, setClashes] = useState<Clash[]>([]);
  const [phase, setPhase] = useState<Phase>('dealing');
  const [revealedCount, setRevealedCount] = useState(0);
  const [stats, setStats] = useState<SessionStats>(INITIAL_STATS);

  const timersRef = useRef<number[]>([]);
  const mountedRef = useRef(false);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const startNewDeal = useCallback(
    (playAudio = true) => {
      clearTimers();
      setShowCounterfactual(false);

      const { kingHand: nextKing, playerHand: nextPlayer } = dealPresortedHands();

      setKingHand(nextKing);
      setPlayerHand(nextPlayer);
      setKingOrder(generateKingOrder());
      setClashes([]);
      setRevealedCount(0);
      setPhase('dealing');

      if (playAudio) sound.playDeal();

      schedule(() => {
        setPhase('sorting');
        if (playAudio) sound.playSortShimmer();
      }, 240);

      schedule(() => {
        setPhase('awaiting-player');
      }, 820);
    },
    [clearTimers, schedule],
  );

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      startNewDeal(false);
    }
    return () => {
      clearTimers();
      mountedRef.current = false;
    };
  }, [startNewDeal, clearTimers]);

  useEffect(() => {
    sound.enabled = soundEnabled;
  }, [soundEnabled]);

  const currentRound = clashes.length;
  const currentKingSlot =
    currentRound < kingOrder.length ? kingOrder[currentRound] : null;

  const usedPlayerSlots = useMemo(
    () => new Set(clashes.map((c) => c.playerSlot)),
    [clashes],
  );
  const usedKingSlots = useMemo(() => {
    const set = new Set(clashes.map((c) => c.kingSlot));
    if (phase === 'awaiting-player' && currentKingSlot !== null) {
      set.add(currentKingSlot);
    }
    return set;
  }, [clashes, phase, currentKingSlot]);

  const analysis: MatchAnalysis | null = useMemo(() => {
    if (phase !== 'finished' || clashes.length !== HAND_SIZE) return null;
    return analyzeCompletedMatch(kingHand, playerHand, clashes);
  }, [phase, clashes, kingHand, playerHand]);

  const finalizeMatch = useCallback(
    (finalClashes: Clash[]) => {
      const result = analyzeCompletedMatch(kingHand, playerHand, finalClashes);
      setPhase('finished');
      if (result.playerWon) {
        sound.playMatchVictory();
      } else {
        sound.playMatchDefeat();
      }
      setStats((prev) => ({
        played: prev.played + 1,
        won: prev.won + (result.playerWon ? 1 : 0),
        streak: result.playerWon ? prev.streak + 1 : 0,
      }));
    },
    [kingHand, playerHand],
  );

  const handlePlayPlayerCard = useCallback(
    (playerSlot: number) => {
      if (
        phase !== 'awaiting-player' ||
        currentKingSlot === null ||
        usedPlayerSlots.has(playerSlot)
      ) {
        return;
      }

      sound.playCardSnap();
      const kingCard = kingHand[currentKingSlot];
      const playerCard = playerHand[playerSlot];
      const isSacrificeSlot =
        currentKingSlot >= HAND_SIZE - SHIFT_AMOUNT && playerSlot < SHIFT_AMOUNT;

      const newClash: Clash = {
        round: currentRound + 1,
        kingSlot: currentKingSlot,
        kingCard,
        playerSlot,
        playerCard,
        playerWon: playerCard.rank > kingCard.rank,
        isSacrificeSlot,
      };

      const updatedClashes = [...clashes, newClash];
      setClashes(updatedClashes);

      const isLastRound = updatedClashes.length === HAND_SIZE;

      if (revealMode === 'per-clash') {
        setPhase('resolving');
        schedule(() => {
          setRevealedCount(updatedClashes.length);
          if (newClash.playerWon) sound.playClashWin();
          else sound.playClashLoss();
        }, 100);

        schedule(() => {
          if (isLastRound) {
            finalizeMatch(updatedClashes);
          } else {
            setPhase('awaiting-player');
          }
        }, isLastRound ? 560 : 380);
      } else {
        if (!isLastRound) {
          setPhase('resolving');
          schedule(() => {
            setPhase('awaiting-player');
          }, 160);
        } else {
          setPhase('showdown');
          updatedClashes.forEach((c, idx) => {
            schedule(() => {
              setRevealedCount(idx + 1);
              if (c.playerWon) sound.playClashWin();
              else sound.playClashLoss();
            }, 220 + idx * 240);
          });
          schedule(() => {
            finalizeMatch(updatedClashes);
          }, 220 + updatedClashes.length * 240 + 220);
        }
      }
    },
    [
      phase,
      currentKingSlot,
      usedPlayerSlots,
      kingHand,
      playerHand,
      currentRound,
      clashes,
      revealMode,
      schedule,
      finalizeMatch,
    ],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (phase === 'awaiting-player') {
        const num = Number(e.key);
        if (num >= 1 && num <= HAND_SIZE) {
          const slot = num - 1;
          if (!usedPlayerSlots.has(slot)) {
            e.preventDefault();
            handlePlayPlayerCard(slot);
          }
        }
      } else if (phase === 'finished' && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        startNewDeal(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, usedPlayerSlots, handlePlayPlayerCard, startNewDeal]);

  const revealedClashes = clashes.slice(0, revealedCount);
  const livePlayerWins = revealedClashes.filter((c) => c.playerWon).length;
  const liveKingWins = revealedClashes.filter((c) => !c.playerWon).length;

  const statusHeadline = (() => {
    if (phase === 'dealing') return 'Dealing blind hands…';
    if (phase === 'sorting') return 'Presorting Lowest → Highest…';
    if (phase === 'showdown') return 'Revealing all 7 clashes…';
    if (phase === 'awaiting-player' && currentKingSlot !== null) {
      return `Clash ${currentRound + 1}/7 · King leads ${getSlotLabel(currentKingSlot)}`;
    }
    if (phase === 'resolving') {
      return revealMode === 'per-clash' ? 'Revealing…' : 'Locked blind…';
    }
    if (phase === 'finished' && analysis) {
      return analysis.playerWon
        ? `Victory ${analysis.playerScore}–${analysis.kingScore}`
        : `Defeat ${analysis.playerScore}–${analysis.kingScore}`;
    }
    return '';
  })();

  const strategyBadgeLabel = (s: MatchAnalysis['detectedStrategy']) => {
    switch (s) {
      case 'sun-tzu':
        return 'Sun Tzu Shift';
      case 'mirror':
        return 'Mirror';
      case 'reverse':
        return 'Reverse';
      default:
        return 'Custom';
    }
  };

  return (
    <div className="table-layout">
      {/* MINIMAL CONTROL RIBBON */}
      <section className="control-ribbon" aria-label="Game controls and stats">
        <div className="control-groups">
          <div className="control-pill-group">
            <span className="control-label">Reveal</span>
            <button
              type="button"
              className={`pill-btn ${revealMode === 'pure-blind' ? 'active' : ''}`}
              onClick={() => setRevealMode('pure-blind')}
            >
              Blind
            </button>
            <button
              type="button"
              className={`pill-btn ${revealMode === 'per-clash' ? 'active' : ''}`}
              onClick={() => setRevealMode('per-clash')}
            >
              Each Clash
            </button>
          </div>

          <button
            type="button"
            className={`icon-chip ${soundEnabled ? 'is-on' : ''}`}
            onClick={() => setSoundEnabled((v) => !v)}
            title={soundEnabled ? 'Mute audio' : 'Enable audio'}
            aria-label={soundEnabled ? 'Mute audio' : 'Enable audio'}
          >
            {soundEnabled ? '🔊' : '🔇'}
          </button>
        </div>

        <div className="session-hud">
          <div className="hud-stat">
            <span className="hud-value">
              {stats.won}
              <span className="hud-muted">/{stats.played}</span>
            </span>
            <span className="hud-label">Won</span>
          </div>
          <div className="hud-divider" />
          <div className="hud-stat">
            <span className="hud-value accent-gold">
              {stats.played > 0
                ? `${Math.round((stats.won / stats.played) * 100)}%`
                : '—'}
            </span>
            <span className="hud-label">Rate</span>
          </div>
          <div className="hud-divider" />
          <div className="hud-stat">
            <span className="hud-value">{stats.streak}</span>
            <span className="hud-label">Streak</span>
          </div>
          {stats.played > 0 && (
            <button
              type="button"
              className="reset-stats-btn"
              onClick={() => setStats(INITIAL_STATS)}
              title="Reset score"
            >
              ↺
            </button>
          )}
        </div>
      </section>

      {/* MAIN TABLE */}
      <section className="felt-arena">
        {/* KING'S HAND */}
        <div className="hand-zone king-zone">
          <div className="hand-zone-header">
            <div className="player-identity">
              <span className="crest-badge king-crest">♛</span>
              <h2 className="player-name">King Wei</h2>
            </div>
            <div className="match-score-pill">
              <span className="score-side king-score">King {liveKingWins}</span>
              <span className="score-sep">:</span>
              <span className="score-side you-score">{livePlayerWins} You</span>
            </div>
          </div>

          <div className="sort-axis-row" aria-hidden="true">
            <span className="axis-tag">Lowest</span>
            <div className={`axis-line ${phase === 'sorting' ? 'is-sweeping' : ''}`} />
            <span className="axis-tag">Highest</span>
          </div>

          <div className="hand-cards hand-count-7">
            {kingHand.map((card, idx) => (
              <PlayingCard
                key={card.id}
                card={card}
                owner="king"
                slotLabel={getSlotLabel(idx)}
                isFaceUp={false}
                size="sm"
                isSorting={phase === 'sorting'}
                isPlayed={usedKingSlots.has(idx)}
              />
            ))}
          </div>
        </div>

        {/* BATTLEFIELD */}
        <div className="battlefield-zone">
          <div className="battlefield-banner">
            <div className="status-text">{statusHeadline}</div>
          </div>

          <div className="clash-grid clash-count-7">
            {Array.from({ length: HAND_SIZE }, (_, idx) => {
              const clash = clashes[idx];
              const isCurrent =
                idx === currentRound &&
                phase === 'awaiting-player' &&
                currentKingSlot !== null;
              const isRevealed = idx < revealedCount;

              if (clash) {
                const outcomeBadge = !isRevealed
                  ? { text: 'Blind', cls: 'badge-sealed' }
                  : clash.playerWon
                    ? { text: 'Win', cls: 'badge-win' }
                    : clash.isSacrificeSlot
                      ? { text: 'Sac', cls: 'badge-sacrifice' }
                      : { text: 'Loss', cls: 'badge-loss' };

                return (
                  <div
                    key={`clash-slot-${idx}`}
                    className={`clash-column ${
                      isRevealed
                        ? clash.playerWon
                          ? 'clash-won'
                          : 'clash-lost'
                        : 'clash-sealed'
                    }`}
                  >
                    <div className="clash-header">
                      <span className="clash-round-num">R{clash.round}</span>
                      <span className={`clash-badge ${outcomeBadge.cls}`}>
                        {outcomeBadge.text}
                      </span>
                    </div>
                    <div className="clash-pair">
                      <PlayingCard
                        card={clash.kingCard}
                        owner="king"
                        slotLabel={getSlotLabel(clash.kingSlot)}
                        isFaceUp={isRevealed}
                        size="sm"
                        outcome={
                          isRevealed ? (clash.playerWon ? 'loss' : 'win') : null
                        }
                      />
                      <span className="vs-divider">vs</span>
                      <PlayingCard
                        card={clash.playerCard}
                        owner="player"
                        slotLabel={getSlotLabel(clash.playerSlot)}
                        isFaceUp={isRevealed}
                        size="sm"
                        outcome={
                          isRevealed
                            ? clash.playerWon
                              ? 'win'
                              : clash.isSacrificeSlot
                                ? 'sacrifice'
                                : 'loss'
                            : null
                        }
                      />
                    </div>
                  </div>
                );
              }

              if (isCurrent && currentKingSlot !== null) {
                const committedCard = kingHand[currentKingSlot];
                return (
                  <div
                    key={`clash-slot-${idx}`}
                    className="clash-column clash-active"
                  >
                    <div className="clash-header">
                      <span className="clash-round-num">R{idx + 1}</span>
                      <span className="clash-badge badge-active">Leads</span>
                    </div>
                    <div className="clash-pair">
                      <PlayingCard
                        card={committedCard}
                        owner="king"
                        slotLabel={getSlotLabel(currentKingSlot)}
                        isFaceUp={false}
                        size="sm"
                      />
                      <span className="vs-divider active-vs">vs</span>
                      <div className="counter-drop-slot">
                        <span className="counter-drop-arrow">↑</span>
                        <span>Pick</span>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={`clash-slot-${idx}`}
                  className="clash-column clash-pending"
                >
                  <div className="clash-header">
                    <span className="clash-round-num">R{idx + 1}</span>
                    <span className="clash-badge badge-pending">—</span>
                  </div>
                  <div className="clash-pending-body">
                    <span className="pending-dot" />
                  </div>
                </div>
              );
            })}
          </div>

          {/* COMPACT VERDICT */}
          {phase === 'finished' && analysis && (
            <div
              className={`verdict-panel ${
                analysis.playerWon ? 'verdict-win' : 'verdict-loss'
              }`}
            >
              <div className="verdict-main">
                <div className="verdict-left">
                  <div className="verdict-title-row">
                    <span className="verdict-stamp">
                      {analysis.playerWon ? 'VICTORY' : 'DEFEAT'}
                    </span>
                    <span className="verdict-score">
                      {analysis.playerScore}–{analysis.kingScore}
                    </span>
                    <span
                      className={`strategy-tag tag-${analysis.detectedStrategy}`}
                    >
                      {strategyBadgeLabel(analysis.detectedStrategy)}
                    </span>
                  </div>

                  <p className="verdict-insight">
                    {analysis.detectedStrategy === 'sun-tzu' &&
                      analysis.isMiracleDeal && (
                        <>
                          <strong>Miracle Flip:</strong> Mirror lost{' '}
                          {analysis.mirrorScore}–{HAND_SIZE - analysis.mirrorScore}{' '}
                          on this hand.
                        </>
                      )}
                    {analysis.detectedStrategy === 'sun-tzu' &&
                      !analysis.isMiracleDeal &&
                      analysis.playerWon && <>Optimal line · 89.4% long-run edge.</>}
                    {analysis.detectedStrategy === 'sun-tzu' &&
                      !analysis.playerWon && <>Unwinnable draw (10.6% of deals).</>}
                    {analysis.detectedStrategy !== 'sun-tzu' &&
                      !analysis.playerWon &&
                      analysis.sunTzuWon && (
                        <>
                          Sun Tzu&apos;s Shift{' '}
                          <span className="highlight-win">
                            won {analysis.sunTzuScore}–
                            {HAND_SIZE - analysis.sunTzuScore}
                          </span>{' '}
                          on this exact deal.
                        </>
                      )}
                    {analysis.detectedStrategy !== 'sun-tzu' &&
                      analysis.playerWon && (
                        <>
                          Sun Tzu&apos;s Shift also won {analysis.sunTzuScore}–
                          {HAND_SIZE - analysis.sunTzuScore} (89.4% vs 50% Mirror).
                        </>
                      )}
                    {analysis.detectedStrategy !== 'sun-tzu' &&
                      !analysis.playerWon &&
                      !analysis.sunTzuWon && (
                        <>
                          Rough draw — Sun Tzu&apos;s Shift scored{' '}
                          {analysis.sunTzuScore}–{HAND_SIZE - analysis.sunTzuScore}.
                        </>
                      )}
                  </p>
                </div>

                <div className="verdict-actions">
                  {analysis.detectedStrategy !== 'sun-tzu' && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setShowCounterfactual((v) => !v)}
                    >
                      {showCounterfactual ? 'Hide Optimal' : 'Optimal Line'}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={onOpenStrategyLab}
                  >
                    Proof →
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => startNewDeal(true)}
                  >
                    Next Hand <span className="kbd-hint">Space</span>
                  </button>
                </div>
              </div>

              {showCounterfactual && analysis.detectedStrategy !== 'sun-tzu' && (
                <div className="counterfactual-strip">
                  <div className="cf-pairs">
                    {analysis.sunTzuClashes.map((c) => (
                      <div
                        key={c.kingSlot}
                        className={`cf-chip ${c.playerWon ? 'cf-win' : 'cf-loss'}`}
                      >
                        <span>
                          {getSlotLabel(c.playerSlot)} ({c.playerCard.label}
                          {c.playerCard.rank === 15
                            ? '★'
                            : suitSymbol(c.playerCard.suit)}
                          ) vs {getSlotLabel(c.kingSlot)} ({c.kingCard.label}
                          {c.kingCard.rank === 15
                            ? '★'
                            : suitSymbol(c.kingCard.suit)}
                          )
                        </span>
                        <strong>{c.playerWon ? 'W' : 'S'}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* PLAYER'S HAND */}
        <div className="hand-zone player-zone">
          <div className="sort-axis-row" aria-hidden="true">
            <span className="axis-tag">Lowest</span>
            <div className={`axis-line ${phase === 'sorting' ? 'is-sweeping' : ''}`} />
            <span className="axis-tag">Highest</span>
          </div>

          <div className="hand-cards hand-count-7">
            {playerHand.map((card, idx) => {
              const isUsed = usedPlayerSlots.has(idx);
              const canPlay = phase === 'awaiting-player' && !isUsed;

              return (
                <PlayingCard
                  key={card.id}
                  card={card}
                  owner="player"
                  slotLabel={getSlotLabel(idx)}
                  isFaceUp={false}
                  size="sm"
                  interactive={canPlay}
                  isSorting={phase === 'sorting'}
                  isPlayed={isUsed}
                  hotkey={String(idx + 1)}
                  onClick={() => handlePlayPlayerCard(idx)}
                />
              );
            })}
          </div>

          <div className="hand-zone-header bottom-header">
            <div className="player-identity">
              <span className="crest-badge player-crest">❖</span>
              <h2 className="player-name">You</h2>
            </div>

            {phase !== 'finished' && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => startNewDeal(true)}
              >
                ↻ Redeal
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
