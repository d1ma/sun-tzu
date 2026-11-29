import { DetectedStrategy, HAND_SIZE } from '../game/engine';

export type Locale = 'en' | 'ru' | 'es';

export const LOCALES: readonly Locale[] = ['en', 'ru', 'es'] as const;

export function getLocaleFromPathname(pathname: string): Locale {
  const normalized = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  if (normalized === '/ru' || normalized.startsWith('/ru/')) return 'ru';
  if (normalized === '/es' || normalized.startsWith('/es/')) return 'es';
  return 'en';
}

export function getPathForLocale(locale: Locale): string {
  if (locale === 'ru') return '/ru';
  if (locale === 'es') return '/es';
  return '/';
}

export interface Translations {
  pageTitle: string;
  brandTitle: string;
  brandTagline: string;
  tabPlay: string;
  tabStrategy: string;
  howToPlayBtn: string;
  howToPlayTitle: string;
  howToPlayClose: string;
  howToPlayGotIt: string;
  howToPlaySeeStrategy: string;
  howToPlayRankOrder: string;
  howToPlayRules: Array<{ title: string; body: string }>;
  howToPlayQuestion: string;
  primaryViewAria: string;
  languageAria: string;

  // Controls & HUD
  revealLabel: string;
  revealBlind: string;
  revealEachClash: string;
  muteAudio: string;
  enableAudio: string;
  hudWon: string;
  hudRate: string;
  hudStreak: string;
  resetScore: string;

  // Tabletop
  kingFullName: string;
  kingShort: string;
  youShort: string;
  axisLowest: string;
  axisHighest: string;
  redeal: string;
  slotLabel: (slot: number) => string;
  playedLabel: string;
  emperorLabel: string;
  cardAriaFaceUp: (owner: 'king' | 'player', slot: string, card: string) => string;
  cardAriaFaceDown: (owner: 'king' | 'player', slot: string) => string;

  // Clash statuses & badges
  statusDealing: string;
  statusSorting: string;
  statusShowdown: string;
  statusAwaiting: (round: number, kingSlotLabel: string) => string;
  statusRevealing: string;
  statusLockedBlind: string;
  statusVictory: (p: number, k: number) => string;
  statusDefeat: (p: number, k: number) => string;
  roundPrefix: string;
  badgeLeads: string;
  badgeBlind: string;
  badgeWin: string;
  badgeSac: string;
  badgeLoss: string;
  pickCard: string;
  vs: string;

  // Verdict
  verdictVictory: string;
  verdictDefeat: string;
  strategyName: (s: DetectedStrategy) => string;
  insightMiraclePrefix: string;
  insightMiracleBody: (mirrorScore: number, mirrorLoss: number) => string;
  insightSunTzuWin: string;
  insightSunTzuLoss: string;
  insightCouldHaveWonBefore: string;
  insightCouldHaveWonHighlight: (stScore: number, stLoss: number) => string;
  insightCouldHaveWonAfter: string;
  insightAlsoWon: (stScore: number, stLoss: number) => string;
  insightRoughDraw: (stScore: number, stLoss: number) => string;
  btnHideOptimal: string;
  btnOptimalLine: string;
  btnProof: string;
  btnNextHand: string;
  cfWinCode: string;
  cfSacCode: string;

  // Strategy Lab
  labEyebrow: string;
  labTitle: string;
  labSubtitle: string;
  exactWinRateLabel: string;
  shiftCardTitle: string;
  arrowSacrifice: string;
  arrowShift: string;
  dominanceTitle: string;
  zeroExceptions: string;
  domBothWin: string;
  domMiracleFlips: string;
  domMirrorOnly: string;
  domUnwinnable: string;
  proofTitle: string;
  proofStep1Before: string;
  proofStep1Mid: string;
  proofStep1After: string;
  proofStep2Before: string;
  proofStep2Mid: string;
  proofStep2After: string;
  proofStep3Before: string;
  proofStep3Mid: string;
  proofStep3After: string;
  testerTitle: string;
  presetSunTzu: string;
  presetMirror: string;
  presetReverse: string;
  swapLabel: string;
  closeLabel: string;
  exactOddsLabel: string;
  optimalBadge: string;
  vsOptimalSuffix: string;
  monteCarloTitle: string;
  deals1k: string;
  deals10k: string;
  legendSunTzu: string;
  legendMirror: string;
  legendCustom: (pct: string) => string;
  chartAria: string;
  chartTrialsLabel: (n: string) => string;
  chartEmptyPrompt: string;

  // Footer
  footerBeforeBook: string;
  footerAfterBook: string;
  footerAmazon: string;
}

const EN: Translations = {
  pageTitle: "Sun Tzu's Blind Cards — Outwit the King",
  brandTitle: "Sun Tzu's Blind Cards",
  brandTagline: '7v7 blind presorted hands · King leads first',
  tabPlay: '⚔ Play',
  tabStrategy: '✦ Strategy & Proof',
  howToPlayBtn: '? How to Play',
  howToPlayTitle: 'How to Play',
  howToPlayClose: 'Close rules',
  howToPlayGotIt: 'Got it',
  howToPlaySeeStrategy: 'Strategy & Proof →',
  howToPlayRankOrder: 'Rank order: 2 < 3 < … < J < Q < K < A < ★ Emperor (no ties)',
  howToPlayRules: [
    {
      title: 'Blind presorted hands',
      body: '14 distinct cards are dealt face-down — 7 to King Wei, 7 to you. Neither player sees the faces, but the Dealer presorts both hands strictly Lowest (#1) to Highest (#7).',
    },
    {
      title: 'The King leads first',
      body: 'Each round, the King commits one of his face-down cards in an unknown order. You see which sorted slot (#1–#7) he played, never its face.',
    },
    {
      title: 'Choose your counter',
      body: 'Pick one of your remaining face-down cards to match it (or press 1–7). Every card is played once.',
    },
    {
      title: 'Win 4 of 7 clashes',
      body: 'Higher card takes the clash. In Blind mode, all 7 clashes reveal together at the end.',
    },
  ],
  howToPlayQuestion: 'Even completely blind, you can beat the King nearly 90% of the time. What’s your optimal strategy?',
  primaryViewAria: 'Primary view',
  languageAria: 'Language',

  revealLabel: 'Reveal',
  revealBlind: 'Blind',
  revealEachClash: 'Each Clash',
  muteAudio: 'Mute audio',
  enableAudio: 'Enable audio',
  hudWon: 'Won',
  hudRate: 'Rate',
  hudStreak: 'Streak',
  resetScore: 'Reset score',

  kingFullName: 'King Wei',
  kingShort: 'King',
  youShort: 'You',
  axisLowest: 'Lowest',
  axisHighest: 'Highest',
  redeal: '↻ Redeal',
  slotLabel: (slot) =>
    slot === 0 ? '#1 Low' : slot === HAND_SIZE - 1 ? `#${HAND_SIZE} High` : `#${slot + 1}`,
  playedLabel: 'Played',
  emperorLabel: 'EMPEROR',
  cardAriaFaceUp: (owner, slot, card) =>
    `${owner === 'king' ? "King's" : 'Your'} ${slot} card: ${card}`,
  cardAriaFaceDown: (owner, slot) =>
    `${owner === 'king' ? "King's" : 'Your'} face-down ${slot} card`,

  statusDealing: 'Dealing blind hands…',
  statusSorting: 'Presorting Lowest → Highest…',
  statusShowdown: 'Revealing all 7 clashes…',
  statusAwaiting: (round, kingSlotLabel) =>
    `Clash ${round}/${HAND_SIZE} · King leads ${kingSlotLabel}`,
  statusRevealing: 'Revealing…',
  statusLockedBlind: 'Locked blind…',
  statusVictory: (p, k) => `Victory ${p}–${k}`,
  statusDefeat: (p, k) => `Defeat ${p}–${k}`,
  roundPrefix: 'R',
  badgeLeads: 'Leads',
  badgeBlind: 'Blind',
  badgeWin: 'Win',
  badgeSac: 'Sac',
  badgeLoss: 'Loss',
  pickCard: 'Pick',
  vs: 'vs',

  verdictVictory: 'VICTORY',
  verdictDefeat: 'DEFEAT',
  strategyName: (s) => {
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
  },
  insightMiraclePrefix: 'Miracle Flip:',
  insightMiracleBody: (m, l) => `Mirror lost ${m}–${l} on this hand.`,
  insightSunTzuWin: 'Optimal line · 89.4% long-run edge.',
  insightSunTzuLoss: 'Unwinnable draw (10.6% of deals).',
  insightCouldHaveWonBefore: "Sun Tzu's Shift ",
  insightCouldHaveWonHighlight: (s, l) => `won ${s}–${l}`,
  insightCouldHaveWonAfter: ' on this exact deal.',
  insightAlsoWon: (s, l) =>
    `Sun Tzu's Shift also won ${s}–${l} (89.4% vs 50% Mirror).`,
  insightRoughDraw: (s, l) => `Rough draw — Sun Tzu's Shift scored ${s}–${l}.`,
  btnHideOptimal: 'Hide Optimal',
  btnOptimalLine: 'Optimal Line',
  btnProof: 'Proof →',
  btnNextHand: 'Next Hand',
  cfWinCode: 'W',
  cfSacCode: 'S',

  labEyebrow: "Master Sun's Problem · 7v7",
  labTitle: "Sacrifice #1–#3 on the King's #5–#7. Shift #4–#7 onto #1–#4.",
  labSubtitle:
    'Going second against a presorted hand beats the King regardless of what order he plays.',
  exactWinRateLabel: 'Exact Win Rate',
  shiftCardTitle: 'Sun Tzu Shift',
  arrowSacrifice: 'Sacrifice',
  arrowShift: 'Shift +3',
  dominanceTitle: 'Strict Dominance Over Mirror',
  zeroExceptions: '0 Exceptions',
  domBothWin: 'Both Win',
  domMiracleFlips: 'Miracle Flips',
  domMirrorOnly: 'Mirror Only',
  domUnwinnable: 'Unwinnable',
  proofTitle: '3-Line Proof',
  proofStep1Before: 'Suppose Mirror wins 4 sorted slots ',
  proofStep1Mid: ' (so ',
  proofStep1After: ').',
  proofStep2Before: 'Strictly increasing indices inside ',
  proofStep2Mid: ' force ',
  proofStep2After: '.',
  proofStep3Before: 'By sorting, ',
  proofStep3Mid: ' for all ',
  proofStep3After: ' — Sun Tzu wins every Mirror win, plus 1,352 more.',
  testerTitle: 'Strategy Tester',
  presetSunTzu: 'Sun Tzu',
  presetMirror: 'Mirror',
  presetReverse: 'Reverse',
  swapLabel: 'Swap',
  closeLabel: 'Close',
  exactOddsLabel: 'Exact Odds',
  optimalBadge: '✦ Optimal',
  vsOptimalSuffix: 'vs Optimal',
  monteCarloTitle: 'Monte Carlo',
  deals1k: '1,000 Deals',
  deals10k: '10,000 Deals',
  legendSunTzu: 'Sun Tzu (89.4%)',
  legendMirror: 'Mirror (50.0%)',
  legendCustom: (pct) => `Custom (${pct}%)`,
  chartAria: 'Monte Carlo win rate convergence chart',
  chartTrialsLabel: (n) => `${n} deals`,
  chartEmptyPrompt: 'Run a simulation to watch convergence',

  footerBeforeBook: 'Inspired by ',
  footerAfterBook: ' by Dana Mackenzie',
  footerAmazon: 'View on Amazon ↗',
};

const RU: Translations = {
  pageTitle: 'Слепые карты Сунь-цзы — Перехитри короля',
  brandTitle: 'Слепые карты Сунь-цзы',
  brandTagline: '7 на 7 вслепую по возрастанию · Король ходит первым',
  tabPlay: '⚔ Играть',
  tabStrategy: '✦ Стратегия',
  howToPlayBtn: '? Правила',
  howToPlayTitle: 'Как играть',
  howToPlayClose: 'Закрыть правила',
  howToPlayGotIt: 'Понятно',
  howToPlaySeeStrategy: 'Стратегия →',
  howToPlayRankOrder: 'Старшинство: 2 < 3 < … < J < Q < K < A < ★ Император (ничьих нет)',
  howToPlayRules: [
    {
      title: 'Карты вслепую и по возрастанию',
      body: '14 разных карт раздаются рубашкой вверх — 7 Королю Вэю и 7 вам. Никто не видит номиналов, но дилер заранее сортирует обе руки от младшей (#1) к старшей (#7).',
    },
    {
      title: 'Король ходит первым',
      body: 'В каждом из 7 раундов король выкладывает одну из своих закрытых карт в неизвестном порядке. Вы видите только её позицию (#1–#7), но не номинал.',
    },
    {
      title: 'Ваш ответ',
      body: 'Выберите любую оставшуюся закрытую карту в ответ (или нажмите 1–7). Каждая карта играет один раз.',
    },
    {
      title: 'Выиграйте 4 из 7 раундов',
      body: 'Старшая карта забирает схватку. В режиме «Вслепую» все 7 пар открываются разом в конце.',
    },
  ],
  howToPlayQuestion: 'Даже играя полностью вслепую, короля можно побеждать почти в 90% партий. Какова оптимальная стратегия?',
  primaryViewAria: 'Основной раздел',
  languageAria: 'Язык',

  revealLabel: 'Открытие',
  revealBlind: 'Вслепую',
  revealEachClash: 'По раундам',
  muteAudio: 'Выключить звук',
  enableAudio: 'Включить звук',
  hudWon: 'Побед',
  hudRate: 'Процент',
  hudStreak: 'Серия',
  resetScore: 'Сбросить счёт',

  kingFullName: 'Король Вэй',
  kingShort: 'Король',
  youShort: 'Вы',
  axisLowest: 'Младшие',
  axisHighest: 'Старшие',
  redeal: '↻ Новая раздача',
  slotLabel: (slot) =>
    slot === 0 ? '#1 Мин' : slot === HAND_SIZE - 1 ? `#${HAND_SIZE} Макс` : `#${slot + 1}`,
  playedLabel: 'Сыграно',
  emperorLabel: 'ИМПЕРАТОР',
  cardAriaFaceUp: (owner, slot, card) =>
    `Карта ${owner === 'king' ? 'короля' : 'ваша'} ${slot}: ${card}`,
  cardAriaFaceDown: (owner, slot) =>
    `Закрытая карта ${owner === 'king' ? 'короля' : 'ваша'} ${slot}`,

  statusDealing: 'Раздаём карты вслепую…',
  statusSorting: 'Сортируем от младшей к старшей…',
  statusShowdown: 'Открываем все 7 схваток…',
  statusAwaiting: (round, kingSlotLabel) =>
    `Раунд ${round}/${HAND_SIZE} · Король ходит ${kingSlotLabel}`,
  statusRevealing: 'Открываем…',
  statusLockedBlind: 'Ход сделан вслепую…',
  statusVictory: (p, k) => `Победа ${p}–${k}`,
  statusDefeat: (p, k) => `Поражение ${p}–${k}`,
  roundPrefix: 'Р',
  badgeLeads: 'Ход',
  badgeBlind: 'Скрыто',
  badgeWin: 'Победа',
  badgeSac: 'Жертва',
  badgeLoss: 'Пораж.',
  pickCard: 'Выбор',
  vs: 'vs',

  verdictVictory: 'ПОБЕДА',
  verdictDefeat: 'ПОРАЖЕНИЕ',
  strategyName: (s) => {
    switch (s) {
      case 'sun-tzu':
        return 'Сдвиг Сунь-цзы';
      case 'mirror':
        return 'Зеркало';
      case 'reverse':
        return 'Реверс';
      default:
        return 'Своя';
    }
  },
  insightMiraclePrefix: 'Чудо-переворот:',
  insightMiracleBody: (m, l) => `Зеркало проиграло бы ${m}–${l} в этой раздаче.`,
  insightSunTzuWin: 'Оптимальная линия · 89,4% побед на дистанции.',
  insightSunTzuLoss: 'Невыигрываемая раздача (10,6% всех сдач).',
  insightCouldHaveWonBefore: 'Сдвиг Сунь-цзы ',
  insightCouldHaveWonHighlight: (s, l) => `выиграл бы ${s}–${l}`,
  insightCouldHaveWonAfter: ' в этой же раздаче.',
  insightAlsoWon: (s, l) =>
    `Сдвиг Сунь-цзы тоже победил бы ${s}–${l} (89,4% против 50% у Зеркала).`,
  insightRoughDraw: (s, l) => `Тяжёлая раздача — Сдвиг Сунь-цзы взял бы ${s}–${l}.`,
  btnHideOptimal: 'Скрыть ход',
  btnOptimalLine: 'Оптимальный ход',
  btnProof: 'Доказательство →',
  btnNextHand: 'Следующая',
  cfWinCode: 'П',
  cfSacCode: 'Ж',

  labEyebrow: 'Задача Мастера Суня · 7 на 7',
  labTitle: 'Пожертвуйте #1–#3 против #5–#7 короля. Сдвиньте #4–#7 на #1–#4.',
  labSubtitle:
    'Второй ход против отсортированных карт побеждает короля независимо от порядка его ходов.',
  exactWinRateLabel: 'Точный шанс',
  shiftCardTitle: 'Сдвиг Сунь-цзы',
  arrowSacrifice: 'Жертва',
  arrowShift: 'Сдвиг +3',
  dominanceTitle: 'Строгое превосходство над Зеркалом',
  zeroExceptions: '0 исключений',
  domBothWin: 'Обе победы',
  domMiracleFlips: 'Перевороты',
  domMirrorOnly: 'Только Зеркало',
  domUnwinnable: 'Невыигрываемые',
  proofTitle: 'Доказательство в 3 строки',
  proofStep1Before: 'Пусть Зеркало выигрывает в 4 позициях ',
  proofStep1Mid: ' (то есть ',
  proofStep1After: ').',
  proofStep2Before: 'Строгий рост индексов внутри ',
  proofStep2Mid: ' гарантирует ',
  proofStep2After: '.',
  proofStep3Before: 'По сортировке ',
  proofStep3Mid: ' для всех ',
  proofStep3After: ' — Сунь-цзы берёт все победы Зеркала плюс ещё 1 352.',
  testerTitle: 'Тест стратегий',
  presetSunTzu: 'Сунь-цзы',
  presetMirror: 'Зеркало',
  presetReverse: 'Реверс',
  swapLabel: 'Сменить',
  closeLabel: 'Закрыть',
  exactOddsLabel: 'Точные шансы',
  optimalBadge: '✦ Оптимум',
  vsOptimalSuffix: 'к оптимуму',
  monteCarloTitle: 'Монте-Карло',
  deals1k: '1 000 сдач',
  deals10k: '10 000 сдач',
  legendSunTzu: 'Сунь-цзы (89,4%)',
  legendMirror: 'Зеркало (50,0%)',
  legendCustom: (pct) => `Своя (${pct}%)`,
  chartAria: 'График сходимости Монте-Карло',
  chartTrialsLabel: (n) => `${n} сдач`,
  chartEmptyPrompt: 'Запустите симуляцию, чтобы увидеть сходимость',

  footerBeforeBook: 'По мотивам книги ',
  footerAfterBook: ' Даны Маккензи',
  footerAmazon: 'Открыть на Amazon ↗',
};

const ES: Translations = {
  pageTitle: 'Cartas Ciegas de Sun Tzu — Vence al Rey',
  brandTitle: 'Cartas Ciegas de Sun Tzu',
  brandTagline: '7 vs 7 a ciegas ordenadas · El Rey empieza',
  tabPlay: '⚔ Jugar',
  tabStrategy: '✦ Estrategia',
  howToPlayBtn: '? Cómo jugar',
  howToPlayTitle: 'Cómo jugar',
  howToPlayClose: 'Cerrar reglas',
  howToPlayGotIt: 'Entendido',
  howToPlaySeeStrategy: 'Estrategia →',
  howToPlayRankOrder: 'Orden: 2 < 3 < … < J < Q < K < A < ★ Emperador (sin empates)',
  howToPlayRules: [
    {
      title: 'Manos ocultas y ordenadas',
      body: 'Se reparten 14 cartas distintas boca abajo: 7 para el Rey Wei y 7 para ti. Nadie ve los valores, pero el repartidor ordena ambas manos de Menor (#1) a Mayor (#7).',
    },
    {
      title: 'El Rey sale primero',
      body: 'En cada uno de los 7 duelos, el Rey juega una de sus cartas ocultas en un orden desconocido. Ves qué posición (#1–#7) jugó, nunca su valor.',
    },
    {
      title: 'Elige tu respuesta',
      body: 'Selecciona una de tus cartas ocultas restantes para enfrentarla (o pulsa 1–7). Cada carta se usa una sola vez.',
    },
    {
      title: 'Gana 4 de 7 duelos',
      body: 'La carta más alta gana el duelo. En modo «A ciegas», los 7 duelos se revelan al final.',
    },
  ],
  howToPlayQuestion: 'Incluso jugando completamente a ciegas, puedes vencer al Rey casi el 90% de las veces. ¿Cuál es tu estrategia óptima?',
  primaryViewAria: 'Vista principal',
  languageAria: 'Idioma',

  revealLabel: 'Revelar',
  revealBlind: 'A ciegas',
  revealEachClash: 'Cada duelo',
  muteAudio: 'Silenciar audio',
  enableAudio: 'Activar audio',
  hudWon: 'Ganadas',
  hudRate: 'Tasa',
  hudStreak: 'Racha',
  resetScore: 'Reiniciar marcador',

  kingFullName: 'Rey Wei',
  kingShort: 'Rey',
  youShort: 'Tú',
  axisLowest: 'Menor',
  axisHighest: 'Mayor',
  redeal: '↻ Repartir',
  slotLabel: (slot) =>
    slot === 0 ? '#1 Mín' : slot === HAND_SIZE - 1 ? `#${HAND_SIZE} Máx` : `#${slot + 1}`,
  playedLabel: 'Jugada',
  emperorLabel: 'EMPERADOR',
  cardAriaFaceUp: (owner, slot, card) =>
    `Carta ${slot} ${owner === 'king' ? 'del Rey' : 'tuya'}: ${card}`,
  cardAriaFaceDown: (owner, slot) =>
    `Carta oculta ${slot} ${owner === 'king' ? 'del Rey' : 'tuya'}`,

  statusDealing: 'Repartiendo a ciegas…',
  statusSorting: 'Ordenando de menor a mayor…',
  statusShowdown: 'Revelando los 7 duelos…',
  statusAwaiting: (round, kingSlotLabel) =>
    `Duelo ${round}/${HAND_SIZE} · El Rey juega ${kingSlotLabel}`,
  statusRevealing: 'Revelando…',
  statusLockedBlind: 'Jugada oculta…',
  statusVictory: (p, k) => `Victoria ${p}–${k}`,
  statusDefeat: (p, k) => `Derrota ${p}–${k}`,
  roundPrefix: 'R',
  badgeLeads: 'Sale',
  badgeBlind: 'Oculta',
  badgeWin: 'Ganas',
  badgeSac: 'Sacr.',
  badgeLoss: 'Pierde',
  pickCard: 'Elige',
  vs: 'vs',

  verdictVictory: 'VICTORIA',
  verdictDefeat: 'DERROTA',
  strategyName: (s) => {
    switch (s) {
      case 'sun-tzu':
        return 'Desplazamiento Sun Tzu';
      case 'mirror':
        return 'Espejo';
      case 'reverse':
        return 'Inversa';
      default:
        return 'Propia';
    }
  },
  insightMiraclePrefix: 'Giro milagroso:',
  insightMiracleBody: (m, l) => `Espejo perdió ${m}–${l} en esta misma mano.`,
  insightSunTzuWin: 'Línea óptima · 89,4% de victorias a largo plazo.',
  insightSunTzuLoss: 'Mano imposible de ganar (10,6% de repartos).',
  insightCouldHaveWonBefore: 'El desplazamiento Sun Tzu ',
  insightCouldHaveWonHighlight: (s, l) => `ganaba ${s}–${l}`,
  insightCouldHaveWonAfter: ' en este mismo reparto.',
  insightAlsoWon: (s, l) =>
    `Sun Tzu también ganaba ${s}–${l} (89,4% frente al 50% de Espejo).`,
  insightRoughDraw: (s, l) => `Mano difícil — Sun Tzu lograba ${s}–${l}.`,
  btnHideOptimal: 'Ocultar óptima',
  btnOptimalLine: 'Línea óptima',
  btnProof: 'Prueba →',
  btnNextHand: 'Siguiente',
  cfWinCode: 'G',
  cfSacCode: 'S',

  labEyebrow: 'El Problema del Maestro Sun · 7 vs 7',
  labTitle: 'Sacrifica #1–#3 ante #5–#7 del Rey. Desplaza #4–#7 sobre #1–#4.',
  labSubtitle:
    'Responder segundo frente a cartas ordenadas vence al Rey sin importar el orden en que juegue.',
  exactWinRateLabel: 'Probabilidad',
  shiftCardTitle: 'Desplazamiento Sun Tzu',
  arrowSacrifice: 'Sacrificio',
  arrowShift: 'Desplazar +3',
  dominanceTitle: 'Dominio estricto sobre Espejo',
  zeroExceptions: '0 excepciones',
  domBothWin: 'Ambas ganan',
  domMiracleFlips: 'Giros ganados',
  domMirrorOnly: 'Solo Espejo',
  domUnwinnable: 'Imposibles',
  proofTitle: 'Prueba en 3 líneas',
  proofStep1Before: 'Supón que Espejo gana en 4 posiciones ordenadas ',
  proofStep1Mid: ' (es decir, ',
  proofStep1After: ').',
  proofStep2Before: 'Al ser índices crecientes en ',
  proofStep2Mid: ', se cumple ',
  proofStep2After: '.',
  proofStep3Before: 'Por el orden, ',
  proofStep3Mid: ' para todo ',
  proofStep3After: ' — Sun Tzu gana todo lo que gana Espejo y 1.352 manos más.',
  testerTitle: 'Probador de estrategias',
  presetSunTzu: 'Sun Tzu',
  presetMirror: 'Espejo',
  presetReverse: 'Inversa',
  swapLabel: 'Cambiar',
  closeLabel: 'Cerrar',
  exactOddsLabel: 'Probabilidad exacta',
  optimalBadge: '✦ Óptima',
  vsOptimalSuffix: 'vs Óptima',
  monteCarloTitle: 'Monte Carlo',
  deals1k: '1.000 manos',
  deals10k: '10.000 manos',
  legendSunTzu: 'Sun Tzu (89,4%)',
  legendMirror: 'Espejo (50,0%)',
  legendCustom: (pct) => `Propia (${pct}%)`,
  chartAria: 'Gráfico de convergencia Monte Carlo',
  chartTrialsLabel: (n) => `${n} manos`,
  chartEmptyPrompt: 'Ejecuta una simulación para ver la convergencia',

  footerBeforeBook: 'Inspirado en ',
  footerAfterBook: ' de Dana Mackenzie',
  footerAmazon: 'Ver en Amazon ↗',
};

export const TRANSLATIONS: Record<Locale, Translations> = {
  en: EN,
  ru: RU,
  es: ES,
};
