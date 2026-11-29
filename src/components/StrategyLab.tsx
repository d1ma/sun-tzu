import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  HAND_SIZE,
  SHIFT_AMOUNT,
  evaluatePermutationExact,
  getMirrorPermutation,
  getReversePermutation,
  getSunTzuPermutation,
  runSimulationBatch,
} from '../game/engine';
import { Locale, Translations } from '../i18n/translations';

interface StrategyLabProps {
  t: Translations;
  locale: Locale;
}

interface SimPoint {
  trials: number;
  sunTzuPct: number;
  mirrorPct: number;
  customPct: number;
}

export const StrategyLab: React.FC<StrategyLabProps> = ({ t, locale }) => {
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

  const numLocale = locale === 'ru' ? 'ru-RU' : locale === 'es' ? 'es-ES' : 'en-US';
  const fmtInt = (n: number) => n.toLocaleString(numLocale);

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

      const tr = simTotalsRef.current.trials;
      points.push({
        trials: tr,
        sunTzuPct: (simTotalsRef.current.sunTzu / tr) * 100,
        mirrorPct: (simTotalsRef.current.mirror / tr) * 100,
        customPct: (simTotalsRef.current.custom / tr) * 100,
      });
      setSimHistory([...points]);

      if (tr < totalTarget) {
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
          <span className="lab-eyebrow">{t.labEyebrow}</span>
          <h2 className="lab-title">{t.labTitle}</h2>
          <p className="lab-subtitle">{t.labSubtitle}</p>
        </div>

        <div className="size-stat-card active">
          <span className="size-card-n">{t.exactWinRateLabel}</span>
          <span className="size-card-pct">
            {(sunTzuStats.winRate * 100).toFixed(1)}%
          </span>
          <span className="size-card-sub">
            {fmtInt(sunTzuStats.wins)} / {fmtInt(sunTzuStats.total)}
          </span>
        </div>
      </section>

      {/* SHIFT DIAGRAM + STRICT DOMINANCE PROOF */}
      <section className="lab-grid-two">
        <div className="lab-card">
          <div className="lab-card-header">
            <h3>{t.shiftCardTitle}</h3>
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
                    <span className="node-owner">{t.kingShort}</span>
                    <strong>{t.slotLabel(kSlot)}</strong>
                  </div>
                  <div className="shift-arrow">
                    <span className="arrow-label">
                      {isSac ? t.arrowSacrifice : t.arrowShift}
                    </span>
                    <div className="arrow-bar" />
                  </div>
                  <div className="shift-node player-node">
                    <span className="node-owner">{t.youShort}</span>
                    <strong>{t.slotLabel(pSlot)}</strong>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lab-card proof-card">
          <div className="lab-card-header">
            <h3>{t.dominanceTitle}</h3>
            <span className="lab-pill pill-jade">{t.zeroExceptions}</span>
          </div>

          <div className="dominance-bars">
            <div className="dom-stat">
              <span className="dom-num jade">{fmtInt(sunTzuStats.bothWin)}</span>
              <span className="dom-label">{t.domBothWin}</span>
            </div>
            <div className="dom-stat highlight-miracle">
              <span className="dom-num gold">
                +{fmtInt(sunTzuStats.permOnlyWin)}
              </span>
              <span className="dom-label">{t.domMiracleFlips}</span>
            </div>
            <div className="dom-stat">
              <span className="dom-num muted">0</span>
              <span className="dom-label">{t.domMirrorOnly}</span>
            </div>
            <div className="dom-stat">
              <span className="dom-num red">{fmtInt(sunTzuStats.bothLose)}</span>
              <span className="dom-label">{t.domUnwinnable}</span>
            </div>
          </div>

          <div className="proof-box">
            <h4>{t.proofTitle}</h4>
            <ol>
              <li>
                {t.proofStep1Before}
                <code>i₁ &lt; i₂ &lt; i₃ &lt; i₄</code>
                {t.proofStep1Mid}
                <code>P[iⱼ] &gt; K[iⱼ]</code>
                {t.proofStep1After}
              </li>
              <li>
                {t.proofStep2Before}
                <code>1…7</code>
                {t.proofStep2Mid}
                <code>j ≤ iⱼ ≤ j + 3</code>
                {t.proofStep2After}
              </li>
              <li>
                {t.proofStep3Before}
                <code>P[j + 3] ≥ P[iⱼ] &gt; K[iⱼ] ≥ K[j]</code>
                {t.proofStep3Mid}
                <code>j = 1…4</code>
                {t.proofStep3After}
              </li>
            </ol>
          </div>
        </div>
      </section>

      {/* STRATEGY TESTER + MONTE CARLO */}
      <section className="lab-grid-two">
        <div className="lab-card">
          <div className="lab-card-header">
            <h3>{t.testerTitle}</h3>
            <div className="preset-btn-row">
              <button
                type="button"
                className="mini-btn"
                onClick={() => setCustomPerm(getSunTzuPermutation())}
              >
                {t.presetSunTzu}
              </button>
              <button
                type="button"
                className="mini-btn"
                onClick={() => setCustomPerm(getMirrorPermutation())}
              >
                {t.presetMirror}
              </button>
              <button
                type="button"
                className="mini-btn"
                onClick={() => setCustomPerm(getReversePermutation())}
              >
                {t.presetReverse}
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
                      {t.kingShort} {t.slotLabel(kSlot)}
                    </span>
                    <span className="builder-arrow">→</span>
                    <span className="builder-player">
                      {t.youShort} {t.slotLabel(pSlot)}
                    </span>
                    <span className="builder-edit-hint">
                      {isEditing ? t.closeLabel : t.swapLabel}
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
                          {t.slotLabel(candidate)}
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
              <span className="exact-label">{t.exactOddsLabel}</span>
              <div className="exact-big">
                {(customStats.winRate * 100).toFixed(2)}%
              </div>
            </div>
            <div className="exact-meta">
              <div>
                <strong>{fmtInt(customStats.wins)}</strong> /{' '}
                {fmtInt(customStats.total)}
              </div>
              <div className="exact-delta">
                {customMatchesSunTzu
                  ? t.optimalBadge
                  : `${((customStats.winRate - sunTzuStats.winRate) * 100).toFixed(
                      2,
                    )}% ${t.vsOptimalSuffix}`}
              </div>
            </div>
          </div>
        </div>

        <div className="lab-card">
          <div className="lab-card-header">
            <h3>{t.monteCarloTitle}</h3>
            <div className="preset-btn-row">
              <button
                type="button"
                className="btn-primary btn-sm"
                disabled={simRunning}
                onClick={() => runMonteCarlo(1000)}
              >
                {t.deals1k}
              </button>
              <button
                type="button"
                className="btn-secondary btn-sm"
                disabled={simRunning}
                onClick={() => runMonteCarlo(10000)}
              >
                {t.deals10k}
              </button>
            </div>
          </div>

          <div className="sim-legend">
            <span className="legend-item">
              <i className="swatch swatch-gold" />
              {t.legendSunTzu}
              {latestSim && <strong> {latestSim.sunTzuPct.toFixed(1)}%</strong>}
            </span>
            <span className="legend-item">
              <i className="swatch swatch-red" />
              {t.legendMirror}
              {latestSim && <strong> {latestSim.mirrorPct.toFixed(1)}%</strong>}
            </span>
            {!customMatchesSunTzu && (
              <span className="legend-item">
                <i className="swatch swatch-jade" />
                {t.legendCustom((customStats.winRate * 100).toFixed(1))}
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
              aria-label={t.chartAria}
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
                  ? t.chartTrialsLabel(fmtInt(latestSim.trials))
                  : t.chartEmptyPrompt}
              </text>
            </svg>
          </div>
        </div>
      </section>
    </div>
  );
};
