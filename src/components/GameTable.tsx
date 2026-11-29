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
  suitSymbol,
} from '../game/engine';
import { sound } from '../game/sound';
import { Translations } from '../i18n/translations';
import { PlayingCard } from './PlayingCard';

interface GameTableProps {
  t: Translations;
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

export const GameTable: React.FC<GameTableProps> = ({
  t,
  onOpenStrategyLab,
}) => {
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
    if (phase === 'dealing') return t.statusDealing;
    if (phase === 'sorting') return t.statusSorting;
    if (phase === 'showdown') return t.statusShowdown;
    if (phase === 'awaiting-player' && currentKingSlot !== null) {
      return t.statusAwaiting(currentRound + 1, t.slotLabel(currentKingSlot));
    }
    if (phase === 'resolving') {
      return revealMode === 'per-clash'
        ? t.statusRevealing
        : t.statusLockedBlind;
    }
    if (phase === 'finished' && analysis) {
      return analysis.playerWon
        ? t.statusVictory(analysis.playerScore, analysis.kingScore)
        : t.statusDefeat(analysis.playerScore, analysis.kingScore);
    }
    return '';
  })();

  return (
    <div className="table-layout">
      {/* MINIMAL CONTROL RIBBON */}
      <section className="control-ribbon" aria-label={t.revealLabel}>
        <div className="control-groups">
          <div className="control-pill-group">
            <span className="control-label">{t.revealLabel}</span>
            <button
              type="button"
              className={`pill-btn ${revealMode === 'pure-blind' ? 'active' : ''}`}
              onClick={() => setRevealMode('pure-blind')}
            >
              {t.revealBlind}
            </button>
            <button
              type="button"
              className={`pill-btn ${revealMode === 'per-clash' ? 'active' : ''}`}
              onClick={() => setRevealMode('per-clash')}
            >
              {t.revealEachClash}
            </button>
          </div>

          <button
            type="button"
            className={`icon-chip ${soundEnabled ? 'is-on' : ''}`}
            onClick={() => setSoundEnabled((v) => !v)}
            title={soundEnabled ? t.muteAudio : t.enableAudio}
            aria-label={soundEnabled ? t.muteAudio : t.enableAudio}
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
            <span className="hud-label">{t.hudWon}</span>
          </div>
          <div className="hud-divider" />
          <div className="hud-stat">
            <span className="hud-value accent-gold">
              {stats.played > 0
                ? `${Math.round((stats.won / stats.played) * 100)}%`
                : '—'}
            </span>
            <span className="hud-label">{t.hudRate}</span>
          </div>
          <div className="hud-divider" />
          <div className="hud-stat">
            <span className="hud-value">{stats.streak}</span>
            <span className="hud-label">{t.hudStreak}</span>
          </div>
          {stats.played > 0 && (
            <button
              type="button"
              className="reset-stats-btn"
              onClick={() => setStats(INITIAL_STATS)}
              title={t.resetScore}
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
              <h2 className="player-name">{t.kingFullName}</h2>
            </div>
            <div className="match-score-pill">
              <span className="score-side king-score">
                {t.kingShort} {liveKingWins}
              </span>
              <span className="score-sep">:</span>
              <span className="score-side you-score">
                {livePlayerWins} {t.youShort}
              </span>
            </div>
          </div>

          <div className="sort-axis-row" aria-hidden="true">
            <span className="axis-tag">{t.axisLowest}</span>
            <div className={`axis-line ${phase === 'sorting' ? 'is-sweeping' : ''}`} />
            <span className="axis-tag">{t.axisHighest}</span>
          </div>

          <div className="hand-cards hand-count-7">
            {kingHand.map((card, idx) => (
              <PlayingCard
                key={card.id}
                card={card}
                owner="king"
                slotLabel={t.slotLabel(idx)}
                isFaceUp={false}
                t={t}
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
                  ? { text: t.badgeBlind, cls: 'badge-sealed' }
                  : clash.playerWon
                    ? { text: t.badgeWin, cls: 'badge-win' }
                    : clash.isSacrificeSlot
                      ? { text: t.badgeSac, cls: 'badge-sacrifice' }
                      : { text: t.badgeLoss, cls: 'badge-loss' };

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
                      <span className="clash-round-num">
                        {t.roundPrefix}
                        {clash.round}
                      </span>
                      <span className={`clash-badge ${outcomeBadge.cls}`}>
                        {outcomeBadge.text}
                      </span>
                    </div>
                    <div className="clash-pair">
                      <PlayingCard
                        card={clash.kingCard}
                        owner="king"
                        slotLabel={t.slotLabel(clash.kingSlot)}
                        isFaceUp={isRevealed}
                        t={t}
                        size="sm"
                        outcome={
                          isRevealed ? (clash.playerWon ? 'loss' : 'win') : null
                        }
                      />
                      <span className="vs-divider">{t.vs}</span>
                      <PlayingCard
                        card={clash.playerCard}
                        owner="player"
                        slotLabel={t.slotLabel(clash.playerSlot)}
                        isFaceUp={isRevealed}
                        t={t}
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
                      <span className="clash-round-num">
                        {t.roundPrefix}
                        {idx + 1}
                      </span>
                      <span className="clash-badge badge-active">
                        {t.badgeLeads}
                      </span>
                    </div>
                    <div className="clash-pair">
                      <PlayingCard
                        card={committedCard}
                        owner="king"
                        slotLabel={t.slotLabel(currentKingSlot)}
                        isFaceUp={false}
                        t={t}
                        size="sm"
                      />
                      <span className="vs-divider active-vs">{t.vs}</span>
                      <div className="counter-drop-slot">
                        <span className="counter-drop-arrow">↑</span>
                        <span>{t.pickCard}</span>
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
                    <span className="clash-round-num">
                      {t.roundPrefix}
                      {idx + 1}
                    </span>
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
                      {analysis.playerWon ? t.verdictVictory : t.verdictDefeat}
                    </span>
                    <span className="verdict-score">
                      {analysis.playerScore}–{analysis.kingScore}
                    </span>
                    <span
                      className={`strategy-tag tag-${analysis.detectedStrategy}`}
                    >
                      {t.strategyName(analysis.detectedStrategy)}
                    </span>
                  </div>

                  <p className="verdict-insight">
                    {analysis.detectedStrategy === 'sun-tzu' &&
                      analysis.isMiracleDeal && (
                        <>
                          <strong>{t.insightMiraclePrefix}</strong>{' '}
                          {t.insightMiracleBody(
                            analysis.mirrorScore,
                            HAND_SIZE - analysis.mirrorScore,
                          )}
                        </>
                      )}
                    {analysis.detectedStrategy === 'sun-tzu' &&
                      !analysis.isMiracleDeal &&
                      analysis.playerWon && <>{t.insightSunTzuWin}</>}
                    {analysis.detectedStrategy === 'sun-tzu' &&
                      !analysis.playerWon && <>{t.insightSunTzuLoss}</>}
                    {analysis.detectedStrategy !== 'sun-tzu' &&
                      !analysis.playerWon &&
                      analysis.sunTzuWon && (
                        <>
                          {t.insightCouldHaveWonBefore}
                          <span className="highlight-win">
                            {t.insightCouldHaveWonHighlight(
                              analysis.sunTzuScore,
                              HAND_SIZE - analysis.sunTzuScore,
                            )}
                          </span>
                          {t.insightCouldHaveWonAfter}
                        </>
                      )}
                    {analysis.detectedStrategy !== 'sun-tzu' &&
                      analysis.playerWon && (
                        <>
                          {t.insightAlsoWon(
                            analysis.sunTzuScore,
                            HAND_SIZE - analysis.sunTzuScore,
                          )}
                        </>
                      )}
                    {analysis.detectedStrategy !== 'sun-tzu' &&
                      !analysis.playerWon &&
                      !analysis.sunTzuWon && (
                        <>
                          {t.insightRoughDraw(
                            analysis.sunTzuScore,
                            HAND_SIZE - analysis.sunTzuScore,
                          )}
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
                      {showCounterfactual ? t.btnHideOptimal : t.btnOptimalLine}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={onOpenStrategyLab}
                  >
                    {t.btnProof}
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => startNewDeal(true)}
                  >
                    {t.btnNextHand} <span className="kbd-hint">Space</span>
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
                          {t.slotLabel(c.playerSlot)} ({c.playerCard.label}
                          {c.playerCard.rank === 15
                            ? '★'
                            : suitSymbol(c.playerCard.suit)}
                          ) {t.vs} {t.slotLabel(c.kingSlot)} ({c.kingCard.label}
                          {c.kingCard.rank === 15
                            ? '★'
                            : suitSymbol(c.kingCard.suit)}
                          )
                        </span>
                        <strong>{c.playerWon ? t.cfWinCode : t.cfSacCode}</strong>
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
            <span className="axis-tag">{t.axisLowest}</span>
            <div className={`axis-line ${phase === 'sorting' ? 'is-sweeping' : ''}`} />
            <span className="axis-tag">{t.axisHighest}</span>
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
                  slotLabel={t.slotLabel(idx)}
                  isFaceUp={false}
                  t={t}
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
              <h2 className="player-name">{t.youShort}</h2>
            </div>

            {phase !== 'finished' && (
              <button
                type="button"
                className="btn-ghost"
                onClick={() => startNewDeal(true)}
              >
                {t.redeal}
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
