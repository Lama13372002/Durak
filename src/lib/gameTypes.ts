export type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades';
export type Rank = '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'A';

export interface Card {
  suit: Suit;
  rank: Rank;
  id: string;
}

export interface PlayedCard {
  attacking: Card;
  defending?: Card;
}

export type GamePhase = 'dealing' | 'playing' | 'finished';
export type Turn = 'player' | 'bot';
export type Action = 'attack' | 'defend';

export interface GameState {
  deck: Card[];
  playerHand: Card[];
  botHand: Card[];
  table: PlayedCard[];
  discardPile: Card[];
  trumpCard: Card | null;
  trump: Suit | null;
  currentTurn: Turn;
  currentAction: Action;
  phase: GamePhase;
  attacker: Turn;
  defender: Turn;
  canPass: boolean;
  winner: Turn | null;
}
