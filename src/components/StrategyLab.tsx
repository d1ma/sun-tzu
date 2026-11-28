import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  HAND_SIZE,
  SHIFT_AMOUNT,
  evaluatePermutationExact,
  getMirrorPermutation,
  getReversePermutation,
  getSlotLabel,
  getSunTzuPermutation,
  runSimulationBatch,
} from '../game/engine';

interface SimPoint {
  trials: number;
  sunTzuPct: number;
  mirrorPct: number;
  customPct: number;
}

export const StrategyLab: React.FC = () => {
  const [customPerm, setCustomPerm] = useState<number[]>(() =>
    getSunTzuPermutation(),
  );
  const [selectedKingSlot, setSelectedKingSlot] = useState<number | null>(null);

  const [simHistory, setSimHistory] = useState<SimPoint[]>([]);
  const [simRunning, setSimRunning] = useState(false);
  const simTotalsRef = useRef({
    trials: 0,
    sunTzu: 0,
    mirror: 0,
    custom: 0,
  });
  const rafRef = useRef<number | null>(null);

  const stopSimulation = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setSimRunning(false);
  };

  useEffect(() => {
    return () => stopSimulation();
  }, []);

  const sunTzuPerm = useMemo(() => getSunTzuPermutation(), []);
  const sunTzuStats = useMemo(
    () => evaluatePermutationExact(sunTzuPerm),
    [sunTzuPerm],
  );
  const customStats = useMemo(
    () => evaluatePermutationExact(customPerm),
    [customPerm],
  );

  const handleAssignPlayerSlot = (kingSlot: number, targetPlayerSlot: number) => {
    setCustomPerm((prev) => {
      const next = [...prev];
      const existingKingSlot = next.indexOf(targetPlayerSlot);
      if (existingKingSlot !== -1) {
        next[existingKingSlot] = next[kingSlot];
      }
      next[kingSlot] = targetPlayerSlot;
      return next;
    });
    setSelectedKingSlot(null);
  };

  const runMonteCarlo = (totalTarget: number) => {
    stopSimulation();
    simTotalsRef.current = { trials: 0, sunTzu: 0, mirror: 0, custom: 0 };
    setSimHistory([]);
    setSimRunning(true);

    const steps = 40;
    const batchSize = Math.max(10, Math.floor(totalTarget / steps));
    const permSnapshot = [...customPerm];
    const points: SimPoint[] = [];

    const tick = () => {
      const remaining = totalTarget - simTotalsRef.current.trials;
      if (remaining <= 0) {
        setSimRunning(false);
        rafRef.current = null;
        return;
      }

      const nBatch = Math.min(batchSize, remaining);
      const res = runSimulationBatch(permSnapshot, nBatch);
      simTotalsRef.current.trials += nBatch;
      simTotalsRef.current.sunTzu += res.sunTzuWins;
      simTotalsRef.current.mirror += res.mirrorWins;
      simTotalsRef.current.custom += res.customWins;

      const t = simTotalsRef.current.trials;
      points.push({
        trials: t,
        sunTzuPct: (simTotalsRef.current.sunTzu / t) * 100,
        mirrorPct: (simTotalsRef.current.mirror / t) * 100,
        customPct: (simTotalsRef.current.custom / t) * 100,
      });
      setSimHistory([...points]);

      if (t < totalTarget) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setSimRunning(false);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const customMatchesSunTzu =
    customStats.wins === sunTzuStats.wins && customStats.mirrorOnlyWin === 0;

  const latestSim = simHistory[simHistory.length - 1] ?? null;

  const chartW = 540;
  const chartH = 200;
  const padL = 42;
  const padR = 14;
  const padT = 14;
  const padB = 26;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const toX = (idx: number, total: number) =>
    padL + (total <= 1 ? 0 : (idx / (total - 1)) * plotW);
  const toY = (pct: number) => padT + ((100 - pct) / 100) * plotH;

  const buildPolyline = (getter: (p: SimPoint) => number) =>
    simHistory
      .map(
        (p, i) =>
          `${toX(i, simHistory.length).toFixed(1)},${toY(getter(p)).toFixed(1)}`,
      )
      .join(' ');

  return (
    <div className="lab-layout">
      {/* CONCISE HERO */}
      <section className="lab-hero">
        <div className="lab-hero-copy">
          <span className="lab-eyebrow">Master Sun&apos;s Problem · 7v7</span>
          <h2 className="lab-title">
            Sacrifice #1–#3 on the King&apos;s #5–#7. Shift #4–#7 onto #1–#4.
          </h2>
          <p className="lab-subtitle">
            Going second against a presorted hand beats the King regardless of
            what order he plays.
          </p>
        </div>

        <div className="size-stat-card active">
          <span className="size-card-n">Exact Win Rate</span>
          <span className="size-card-pct">
            {(sunTzuStats.winRate * 100).toFixed(1)}%
          </span>
          <span className="size-card-sub">
            {sunTzuStats.wins.toLocaleString()} / {sunTzuStats.total.toLocaleString()}
          </span>
        </div>
      </section>

      {/* SHIFT DIAGRAM + STRICT DOMINANCE PROOF */}
      <section className="lab-grid-two">
        <div className="lab-card">
          <div className="lab-card-header">
            <h3>Sun Tzu Shift</h3>
            <span className="lab-pill pill-gold">89.39%</span>
          </div>

          <div className="shift-diagram">
            {Array.from({ length: HAND_SIZE }, (_, kSlot) => {
              const pSlot = sunTzuPerm[kSlot];
              const isSac = kSlot >= HAND_SIZE - SHIFT_AMOUNT;
              return (
                <div
                  key={kSlot}
                  className={`shift-row ${isSac ? 'row-sacrifice' : 'row-overmatch'}`}
                >
                  <div className="shift-node king-node">
                    <span className="node-owner">King</span>
                    <strong>{getSlotLabel(kSlot)}</strong>
                  </div>
                  <div className="shift-arrow">
                    <span className="arrow-label">
                      {isSac ? 'Sacrifice' : 'Shift +3'}
                    </span>
                    <div className="arrow-bar" />
                  </div>
                  <div className="shift-node player-node">
                    <span className="node-owner">You</span>
                    <strong>{getSlotLabel(pSlot)}</strong>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lab-card proof-card">
          <div className="lab-card-header">
            <h3>Strict Dominance Over Mirror</h3>
            <span className="lab-pill pill-jade">0 Exceptions</span>
          </div>

          <div className="dominance-bars">
            <div className="dom-stat">
              <span className="dom-num jade">
                {sunTzuStats.bothWin.toLocaleString()}
              </span>
              <span className="dom-label">Both Win</span>
            </div>
            <div className="dom-stat highlight-miracle">
              <span className="dom-num gold">
                +{sunTzuStats.permOnlyWin.toLocaleString()}
              </span>
              <span className="dom-label">Miracle Flips</span>
            </div>
            <div className="dom-stat">
              <span className="dom-num muted">0</span>
              <span className="dom-label">Mirror Only</span>
            </div>
            <div className="dom-stat">
              <span className="dom-num red">
                {sunTzuStats.bothLose.toLocaleString()}
              </span>
              <span className="dom-label">Unwinnable</span>
            </div>
          </div>

          <div className="proof-box">
            <h4>3-Line Proof</h4>
            <ol>
              <li>
                Suppose Mirror wins 4 sorted slots{' '}
                <code>i₁ &lt; i₂ &lt; i₃ &lt; i₄</code> (so{' '}
                <code>P[iⱼ] &gt; K[iⱼ]</code>).
              </li>
              <li>
                Strictly increasing indices inside <code>1…7</code> force{' '}
                <code>j ≤ iⱼ ≤ j + 3</code>.
              </li>
              <li>
                By sorting, <code>P[j + 3] ≥ P[iⱼ] &gt; K[iⱼ] ≥ K[j]</code> for
                all <code>j = 1…4</code> — Sun Tzu wins every Mirror win, plus
                1,352 more.
              </li>
            </ol>
          </div>
        </div>
      </section>

      {/* STRATEGY TESTER + MONTE CARLO */}
      <section className="lab-grid-two">
        <div className="lab-card">
          <div className="lab-card-header">
            <h3>Strategy Tester</h3>
            <div className="preset-btn-row">
              <button
                type="button"
                className="mini-btn"
                onClick={() => setCustomPerm(getSunTzuPermutation())}
              >
                Sun Tzu
              </button>
              <button
                type="button"
                className="mini-btn"
                onClick={() => setCustomPerm(getMirrorPermutation())}
              >
                Mirror
              </button>
              <button
                type="button"
                className="mini-btn"
                onClick={() => setCustomPerm(getReversePermutation())}
              >
                Reverse
              </button>
            </div>
          </div>

          <div className="builder-list">
            {customPerm.map((pSlot, kSlot) => {
              const isEditing = selectedKingSlot === kSlot;
              return (
                <div key={kSlot} className="builder-row-wrap">
                  <button
                    type="button"
                    className={`builder-row ${isEditing ? 'is-editing' : ''}`}
                    onClick={() =>
                      setSelectedKingSlot(isEditing ? null : kSlot)
                    }
                  >
                    <span className="builder-king">
                      King {getSlotLabel(kSlot)}
                    </span>
                    <span className="builder-arrow">→</span>
                    <span className="builder-player">
                      You {getSlotLabel(pSlot)}
                    </span>
                    <span className="builder-edit-hint">
                      {isEditing ? 'Close' : 'Swap'}
                    </span>
                  </button>
                  {isEditing && (
                    <div className="builder-picker">
                      {Array.from({ length: HAND_SIZE }, (_, candidate) => (
                        <button
                          key={candidate}
                          type="button"
                          className={`picker-chip ${
                            candidate === pSlot ? 'active' : ''
                          }`}
                          onClick={() =>
                            handleAssignPlayerSlot(kSlot, candidate)
                          }
                        >
                          {getSlotLabel(candidate)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="exact-readout">
            <div>
              <span className="exact-label">Exact Odds</span>
              <div className="exact-big">
                {(customStats.winRate * 100).toFixed(2)}%
              </div>
            </div>
            <div className="exact-meta">
              <div>
                <strong>{customStats.wins.toLocaleString()}</strong> /{' '}
                {customStats.total.toLocaleString()}
              </div>
              <div className="exact-delta">
                {customMatchesSunTzu
                  ? '✦ Optimal'
                  : `${((customStats.winRate - sunTzuStats.winRate) * 100).toFixed(
                      2,
                    )}% vs Optimal`}
              </div>
            </div>
          </div>
        </div>

        <div className="lab-card">
          <div className="lab-card-header">
            <h3>Monte Carlo</h3>
            <div className="preset-btn-row">
              <button
                type="button"
                className="btn-primary btn-sm"
                disabled={simRunning}
                onClick={() => runMonteCarlo(1000)}
              >
                1,000 Deals
              </button>
              <button
                type="button"
                className="btn-secondary btn-sm"
                disabled={simRunning}
                onClick={() => runMonteCarlo(10000)}
              >
                10,000 Deals
              </button>
            </div>
          </div>

          <div className="sim-legend">
            <span className="legend-item">
              <i className="swatch swatch-gold" />
              Sun Tzu (89.4%)
              {latestSim && <strong> {latestSim.sunTzuPct.toFixed(1)}%</strong>}
            </span>
            <span className="legend-item">
              <i className="swatch swatch-red" />
              Mirror (50.0%)
              {latestSim && <strong> {latestSim.mirrorPct.toFixed(1)}%</strong>}
            </span>
            {!customMatchesSunTzu && (
              <span className="legend-item">
                <i className="swatch swatch-jade" />
                Custom ({(customStats.winRate * 100).toFixed(1)}%)
                {latestSim && (
                  <strong> {latestSim.customPct.toFixed(1)}%</strong>
                )}
              </span>
            )}
          </div>

          <div className="chart-wrap">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="sim-chart"
              role="img"
              aria-label="Monte Carlo win rate convergence chart"
            >
              {[25, 50, 75, 100].map((pct) => (
                <g key={pct}>
                  <line
                    x1={padL}
                    x2={chartW - padR}
                    y1={toY(pct)}
                    y2={toY(pct)}
                    className="chart-grid-line"
                  />
                  <text
                    x={padL - 8}
                    y={toY(pct) + 4}
                    textAnchor="end"
                    className="chart-axis-text"
                  >
                    {pct}%
                  </text>
                </g>
              ))}

              <line
                x1={padL}
                x2={chartW - padR}
                y1={toY(sunTzuStats.winRate * 100)}
                y2={toY(sunTzuStats.winRate * 100)}
                className="chart-ref-gold"
              />
              <line
                x1={padL}
                x2={chartW - padR}
                y1={toY(50)}
                y2={toY(50)}
                className="chart-ref-red"
              />

              {simHistory.length > 1 && (
                <>
                  <polyline
                    fill="none"
                    className="chart-line-red"
                    points={buildPolyline((p) => p.mirrorPct)}
                  />
                  {!customMatchesSunTzu && (
                    <polyline
                      fill="none"
                      className="chart-line-jade"
                      points={buildPolyline((p) => p.customPct)}
                    />
                  )}
                  <polyline
                    fill="none"
                    className="chart-line-gold"
                    points={buildPolyline((p) => p.sunTzuPct)}
                  />
                </>
              )}

              <text
                x={padL + plotW / 2}
                y={chartH - 4}
                textAnchor="middle"
                className="chart-axis-text"
              >
                {latestSim
                  ? `${latestSim.trials.toLocaleString()} deals`
                  : 'Run a simulation to watch convergence'}
              </text>
            </svg>
          </div>
        </div>
      </section>
    </div>
  );
};
