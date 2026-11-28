export const HAND_SIZE = 7;
export const NEEDED_WINS = 4;
export const SHIFT_AMOUNT = 3;

export type RevealMode = 'pure-blind' | 'per-clash';
export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';

export interface Card {
  id: string;
  rank: number; // 2..14 (2..A), plus 15 (★ Emperor)
  label: string;
  suit: Suit;
  isRed: boolean;
}

export interface Clash {
  round: number;
  kingSlot: number;
  kingCard: Card;
  playerSlot: number;
  playerCard: Card;
  playerWon: boolean;
  isSacrificeSlot: boolean;
}

export interface ExactStats {
  wins: number;
  total: number;
  winRate: number;
  bothWin: number;
  permOnlyWin: number;
  mirrorOnlyWin: number;
  bothLose: number;
}

export type DetectedStrategy = 'sun-tzu' | 'mirror' | 'reverse' | 'custom';

export interface MatchAnalysis {
  playerScore: number;
  kingScore: number;
  playerWon: boolean;
  detectedStrategy: DetectedStrategy;
  sunTzuScore: number;
  sunTzuWon: boolean;
  mirrorScore: number;
  mirrorWon: boolean;
  isMiracleDeal: boolean;
  sunTzuClashes: Array<{
    kingSlot: number;
    playerSlot: number;
    kingCard: Card;
    playerCard: Card;
    playerWon: boolean;
  }>;
}

const RANK_LABELS: Record<number, string> = {
  2: '2',
  3: '3',
  4: '4',
  5: '5',
  6: '6',
  7: '7',
  8: '8',
  9: '9',
  10: '10',
  11: 'J',
  12: 'Q',
  13: 'K',
  14: 'A',
  15: '★',
};

const SUITS: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];

export function suitSymbol(suit: Suit): string {
  switch (suit) {
    case 'spades':
      return '♠';
    case 'hearts':
      return '♥';
    case 'diamonds':
      return '♦';
    case 'clubs':
      return '♣';
  }
}

export function getSlotLabel(slot: number): string {
  if (slot === 0) return '#1 Low';
  if (slot === HAND_SIZE - 1) return `#${HAND_SIZE} High`;
  return `#${slot + 1}`;
}

export function getSunTzuPermutation(): number[] {
  return Array.from({ length: HAND_SIZE }, (_, k) => (k + SHIFT_AMOUNT) % HAND_SIZE);
}

export function getMirrorPermutation(): number[] {
  return Array.from({ length: HAND_SIZE }, (_, k) => k);
}

export function getReversePermutation(): number[] {
  return Array.from({ length: HAND_SIZE }, (_, k) => HAND_SIZE - 1 - k);
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

let cardUid = 0;

/**
 * Deals 14 distinct-rank cards randomly (7 King, 7 Player),
 * then presorts both hands strictly Lowest -> Highest.
 */
export function dealPresortedHands(): {
  kingHand: Card[];
  playerHand: Card[];
} {
  const rankPool: number[] = [];
  for (let r = 2; r <= 15; r++) rankPool.push(r);

  const selectedRanks = shuffle(rankPool);
  const cards: Card[] = selectedRanks.map((rank) => {
    const suit = SUITS[Math.floor(Math.random() * SUITS.length)];
    return {
      id: `card-${++cardUid}`,
      rank,
      label: RANK_LABELS[rank],
      suit,
      isRed: suit === 'hearts' || suit === 'diamonds',
    };
  });

  const kingHand = cards.slice(0, HAND_SIZE).sort((a, b) => a.rank - b.rank);
  const playerHand = cards.slice(HAND_SIZE, 2 * HAND_SIZE).sort((a, b) => a.rank - b.rank);

  return { kingHand, playerHand };
}

/**
 * King's play order is unknown — randomly selects among his remaining sorted slots.
 */
export function generateKingOrder(): number[] {
  return shuffle(Array.from({ length: HAND_SIZE }, (_, i) => i));
}

export function detectStrategy(clashes: Clash[]): DetectedStrategy {
  const isSunTzu = clashes.every((c) => {
    if (c.kingSlot >= HAND_SIZE - SHIFT_AMOUNT) {
      return c.playerSlot < SHIFT_AMOUNT;
    }
    return c.playerSlot === c.kingSlot + SHIFT_AMOUNT;
  });
  if (isSunTzu) return 'sun-tzu';

  const isMirror = clashes.every((c) => c.playerSlot === c.kingSlot);
  if (isMirror) return 'mirror';

  const isReverse = clashes.every((c) => c.playerSlot === HAND_SIZE - 1 - c.kingSlot);
  if (isReverse) return 'reverse';

  return 'custom';
}

export function analyzeCompletedMatch(
  kingHand: Card[],
  playerHand: Card[],
  clashes: Clash[],
): MatchAnalysis {
  const playerScore = clashes.filter((c) => c.playerWon).length;
  const kingScore = HAND_SIZE - playerScore;
  const playerWon = playerScore >= NEEDED_WINS;

  const sunTzuPerm = getSunTzuPermutation();
  const sunTzuClashes = sunTzuPerm.map((pSlot, kSlot) => {
    const kingCard = kingHand[kSlot];
    const playerCard = playerHand[pSlot];
    return {
      kingSlot: kSlot,
      playerSlot: pSlot,
      kingCard,
      playerCard,
      playerWon: playerCard.rank > kingCard.rank,
    };
  });
  const sunTzuScore = sunTzuClashes.filter((c) => c.playerWon).length;
  const sunTzuWon = sunTzuScore >= NEEDED_WINS;

  let mirrorScore = 0;
  for (let i = 0; i < HAND_SIZE; i++) {
    if (playerHand[i].rank > kingHand[i].rank) mirrorScore++;
  }
  const mirrorWon = mirrorScore >= NEEDED_WINS;

  return {
    playerScore,
    kingScore,
    playerWon,
    detectedStrategy: detectStrategy(clashes),
    sunTzuScore,
    sunTzuWon,
    mirrorScore,
    mirrorWon,
    isMiracleDeal: !mirrorWon && sunTzuWon,
    sunTzuClashes,
  };
}

let cachedDeals7: number[][] | null = null;

function getAllSevenCardDeals(): number[][] {
  if (cachedDeals7) return cachedDeals7;

  const totalItems = 2 * HAND_SIZE;
  const result: number[][] = [];
  const current: number[] = [];

  function backtrack(start: number) {
    if (current.length === HAND_SIZE) {
      result.push([...current]);
      return;
    }
    const remainingNeeded = HAND_SIZE - current.length;
    for (let i = start; i <= totalItems - remainingNeeded + 1; i++) {
      current.push(i);
      backtrack(i + 1);
      current.pop();
    }
  }

  backtrack(1);
  cachedDeals7 = result;
  return result;
}

/**
 * Evaluates any 7-slot strategy permutation perm[kingSlot] = playerSlot
 * across all C(14, 7) = 3,432 equally likely blind presorted deals.
 */
export function evaluatePermutationExact(perm: number[]): ExactStats {
  const allPlayerHands = getAllSevenCardDeals();
  const total = allPlayerHands.length;

  let wins = 0;
  let bothWin = 0;
  let permOnlyWin = 0;
  let mirrorOnlyWin = 0;
  let bothLose = 0;

  const isPlayer = new Uint8Array(2 * HAND_SIZE + 1);
  const kingHand = new Int32Array(HAND_SIZE);

  for (let d = 0; d < total; d++) {
    const pHand = allPlayerHands[d];
    isPlayer.fill(0);
    for (let i = 0; i < HAND_SIZE; i++) isPlayer[pHand[i]] = 1;

    let kIdx = 0;
    for (let c = 1; c <= 2 * HAND_SIZE; c++) {
      if (!isPlayer[c]) kingHand[kIdx++] = c;
    }

    let permScore = 0;
    let mirrorScore = 0;
    for (let i = 0; i < HAND_SIZE; i++) {
      if (pHand[perm[i]] > kingHand[i]) permScore++;
      if (pHand[i] > kingHand[i]) mirrorScore++;
    }

    const pWon = permScore >= NEEDED_WINS;
    const mWon = mirrorScore >= NEEDED_WINS;
    if (pWon) wins++;
    if (pWon && mWon) bothWin++;
    else if (pWon && !mWon) permOnlyWin++;
    else if (!pWon && mWon) mirrorOnlyWin++;
    else bothLose++;
  }

  return {
    wins,
    total,
    winRate: wins / total,
    bothWin,
    permOnlyWin,
    mirrorOnlyWin,
    bothLose,
  };
}

export function runSimulationBatch(
  customPerm: number[],
  count: number,
): { sunTzuWins: number; mirrorWins: number; customWins: number } {
  const sunTzuPerm = getSunTzuPermutation();
  const deck = Array.from({ length: 2 * HAND_SIZE }, (_, i) => i + 1);

  let sunTzuWins = 0;
  let mirrorWins = 0;
  let customWins = 0;

  for (let t = 0; t < count; t++) {
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = deck[i];
      deck[i] = deck[j];
      deck[j] = tmp;
    }

    const pHand = deck.slice(0, HAND_SIZE).sort((a, b) => a - b);
    const kHand = deck.slice(HAND_SIZE, 2 * HAND_SIZE).sort((a, b) => a - b);

    let st = 0;
    let mi = 0;
    let cu = 0;
    for (let i = 0; i < HAND_SIZE; i++) {
      if (pHand[sunTzuPerm[i]] > kHand[i]) st++;
      if (pHand[i] > kHand[i]) mi++;
      if (pHand[customPerm[i]] > kHand[i]) cu++;
    }
    if (st >= NEEDED_WINS) sunTzuWins++;
    if (mi >= NEEDED_WINS) mirrorWins++;
    if (cu >= NEEDED_WINS) customWins++;
  }

  return { sunTzuWins, mirrorWins, customWins };
}
