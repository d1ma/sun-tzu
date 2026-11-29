import React from 'react';
import { Card, suitSymbol } from '../game/engine';
import { Translations } from '../i18n/translations';

interface PlayingCardProps {
  card: Card;
  owner: 'king' | 'player';
  slotLabel: string;
  isFaceUp: boolean;
  t: Translations;
  size?: 'sm' | 'md' | 'lg';
  interactive?: boolean;
  highlighted?: boolean;
  isSorting?: boolean;
  isPlayed?: boolean;
  outcome?: 'win' | 'loss' | 'sacrifice' | null;
  hotkey?: string;
  onClick?: () => void;
}

export const PlayingCard: React.FC<PlayingCardProps> = ({
  card,
  owner,
  slotLabel,
  isFaceUp,
  t,
  size = 'md',
  interactive = false,
  highlighted = false,
  isSorting = false,
  isPlayed = false,
  outcome = null,
  hotkey,
  onClick,
}) => {
  const symbol = card.rank === 15 ? '★' : suitSymbol(card.suit);
  const isEmperor = card.rank === 15;

  const classes = [
    'card-scene',
    `card-${size}`,
    `card-owner-${owner}`,
    isFaceUp ? 'is-flipped' : '',
    interactive ? 'is-interactive' : '',
    highlighted ? 'is-highlighted' : '',
    isSorting ? 'is-sorting' : '',
    isPlayed ? 'is-played-ghost' : '',
    outcome ? `outcome-${outcome}` : '',
  ]
    .filter(Boolean)
    .join(' ');

  if (isPlayed) {
    return (
      <div className={classes} aria-hidden="true">
        <div className="card-ghost-slot">
          <span className="card-ghost-label">{slotLabel}</span>
          <span className="card-ghost-status">{t.playedLabel}</span>
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      className={classes}
      onClick={interactive ? onClick : undefined}
      disabled={!interactive}
      aria-label={
        isFaceUp
          ? t.cardAriaFaceUp(owner, slotLabel, `${card.label}${symbol}`)
          : t.cardAriaFaceDown(owner, slotLabel)
      }
    >
      <div className="card-inner">
        {/* FACE-DOWN BACK */}
        <div className="card-face card-back">
          <div className="card-back-frame">
            <div className="card-back-corner top-left">
              {owner === 'king' ? '♛' : '❖'}
            </div>
            <div className="card-back-corner bottom-right">
              {owner === 'king' ? '♛' : '❖'}
            </div>
            <div className="card-back-emblem">
              {owner === 'king' ? (
                <svg viewBox="0 0 40 40" className="card-crest" aria-hidden="true">
                  <path
                    d="M8 28L5 14l9 6 6-10 6 10 9-6-3 14H8zm2 4h20v2H10v-2z"
                    fill="currentColor"
                  />
                </svg>
              ) : (
                <svg viewBox="0 0 40 40" className="card-crest" aria-hidden="true">
                  <circle
                    cx="20"
                    cy="20"
                    r="12"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M20 5l3 11 12 4-12 4-3 11-3-11-12-4 12-4 3-11z"
                    fill="currentColor"
                    opacity="0.88"
                  />
                </svg>
              )}
            </div>
            <div className="card-slot-pill">{slotLabel}</div>
            {hotkey && interactive && (
              <span className="card-hotkey" title={hotkey}>
                {hotkey}
              </span>
            )}
          </div>
        </div>

        {/* FACE-UP FRONT */}
        <div
          className={`card-face card-front ${
            isEmperor ? 'card-emperor' : card.isRed ? 'card-red' : 'card-black'
          }`}
        >
          <div className="card-front-corner top-left">
            <span className="card-rank">{card.label}</span>
            <span className="card-suit">{symbol}</span>
          </div>

          <div className="card-front-center">
            <span className="card-center-suit">{symbol}</span>
            {isEmperor && (
              <span className="card-emperor-tag">{t.emperorLabel}</span>
            )}
          </div>

          <div className="card-front-slot-tag">{slotLabel}</div>

          <div className="card-front-corner bottom-right">
            <span className="card-rank">{card.label}</span>
            <span className="card-suit">{symbol}</span>
          </div>
        </div>
      </div>
    </button>
  );
};
