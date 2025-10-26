import type { Card, Rank, Suit } from './gameTypes';

const suits: Suit[] = ['hearts', 'diamonds', 'clubs', 'spades'];
const ranks: Rank[] = ['6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

const rankValues: Record<Rank, number> = {
  '6': 6, '7': 7, '8': 8, '9': 9, '10': 10,
  'J': 11, 'Q': 12, 'K': 13, 'A': 14
};

export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of suits) {
    for (const rank of ranks) {
      deck.push({
        suit,
        rank,
        id: `${rank}-${suit}`
      });
    }
  }
  return shuffleDeck(deck);
}

export function shuffleDeck(deck: Card[]): Card[] {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function canBeat(attackCard: Card, defendCard: Card, trump: Suit | null): boolean {
  // Если защищающаяся карта - козырь, а атакующая нет
  if (defendCard.suit === trump && attackCard.suit !== trump) {
    return true;
  }

  // Если обе козыри или обе одной масти
  if (defendCard.suit === attackCard.suit) {
    return rankValues[defendCard.rank] > rankValues[attackCard.rank];
  }

  return false;
}

export function canAttackWith(card: Card, tableCards: Card[]): boolean {
  if (tableCards.length === 0) return true;

  const tableRanks = new Set(tableCards.map(c => c.rank));
  return tableRanks.has(card.rank);
}

export function sortHand(hand: Card[], trump: Suit | null): Card[] {
  return [...hand].sort((a, b) => {
    // Сначала сортируем по масти (козыри в конец)
    if (a.suit === trump && b.suit !== trump) return 1;
    if (a.suit !== trump && b.suit === trump) return -1;

    // Если масти одинаковые, сортируем по рангу
    if (a.suit === b.suit) {
      return rankValues[a.rank] - rankValues[b.rank];
    }

    // Разные масти (не козыри) - по порядку мастей
    return suits.indexOf(a.suit) - suits.indexOf(b.suit);
  });
}

export function getSuitSymbol(suit: Suit): string {
  const symbols = {
    hearts: '♥',
    diamonds: '♦',
    clubs: '♣',
    spades: '♠'
  };
  return symbols[suit];
}

export function getSuitColor(suit: Suit): string {
  return suit === 'hearts' || suit === 'diamonds' ? '#dc2626' : '#000000';
}

export function getRankDisplay(rank: Rank): string {
  return rank;
}
