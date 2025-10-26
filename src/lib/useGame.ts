import { useState, useCallback, useEffect } from 'react';
import type { GameState, Card, PlayedCard, Turn } from './gameTypes';
import { createDeck, canBeat, canAttackWith, sortHand } from './cardUtils';

const INITIAL_HAND_SIZE = 6;

export function useGame() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);

  // Инициализация игры только на клиенте
  useEffect(() => {
    if (!gameState) {
      setGameState(initializeGame());
    }
  }, [gameState]);

  function initializeGame(): GameState {
    const deck = createDeck();
    const playerHand: Card[] = [];
    const botHand: Card[] = [];

    // Раздаем по 6 карт
    for (let i = 0; i < INITIAL_HAND_SIZE; i++) {
      playerHand.push(deck.pop()!);
      botHand.push(deck.pop()!);
    }

    const trumpCard = deck[0];

    return {
      deck,
      playerHand: sortHand(playerHand, trumpCard.suit),
      botHand: sortHand(botHand, trumpCard.suit),
      table: [],
      discardPile: [],
      trumpCard,
      trump: trumpCard.suit,
      currentTurn: 'player',
      currentAction: 'attack',
      phase: 'dealing',
      attacker: 'player',
      defender: 'bot',
      canPass: false,
      winner: null
    };
  }

  const startGame = useCallback(() => {
    setGameState(prev => {
      if (!prev) return prev;
      return { ...prev, phase: 'playing' };
    });
  }, []);

  const playCard = useCallback((card: Card) => {
    setGameState(prev => {
      if (!prev || prev.currentTurn !== 'player') return prev;

      const newState = { ...prev };

      if (prev.currentAction === 'attack') {
        // Проверяем, можно ли атаковать этой картой
        const tableCards = prev.table.flatMap(p => [p.attacking, p.defending].filter(Boolean) as Card[]);
        if (prev.table.length > 0 && !canAttackWith(card, tableCards)) {
          return prev;
        }

        // Проверяем, что защищающийся может отбиться
        if (prev.table.length >= prev.botHand.length) {
          return prev;
        }

        newState.table = [...prev.table, { attacking: card, defending: undefined }];
        newState.playerHand = prev.playerHand.filter(c => c.id !== card.id);
        newState.currentTurn = 'bot';
        newState.canPass = prev.table.length > 0;
      } else {
        // Защита
        const lastUndefended = prev.table.findIndex(p => !p.defending);
        if (lastUndefended === -1) return prev;

        const attackCard = prev.table[lastUndefended].attacking;
        if (!canBeat(attackCard, card, prev.trump)) {
          return prev;
        }

        const newTable = [...prev.table];
        newTable[lastUndefended] = { ...newTable[lastUndefended], defending: card };
        newState.table = newTable;
        newState.playerHand = prev.playerHand.filter(c => c.id !== card.id);

        // Проверяем, все ли карты отбиты
        const allDefended = newTable.every(p => p.defending);
        if (allDefended) {
          newState.currentTurn = 'bot';
          newState.currentAction = 'attack';
          newState.canPass = true;
        } else {
          newState.currentTurn = 'bot';
        }
      }

      return newState;
    });
    setSelectedCard(null);
  }, []);

  const takeCards = useCallback(() => {
    setGameState(prev => {
      if (!prev || prev.currentAction !== 'defend') return prev;

      const allCards = prev.table.flatMap(p =>
        [p.attacking, p.defending].filter(Boolean) as Card[]
      );

      const newPlayerHand = prev.currentTurn === 'player'
        ? sortHand([...prev.playerHand, ...allCards], prev.trump)
        : prev.playerHand;

      const newBotHand = prev.currentTurn === 'bot'
        ? sortHand([...prev.botHand, ...allCards], prev.trump)
        : prev.botHand;

      return {
        ...prev,
        table: [],
        playerHand: newPlayerHand,
        botHand: newBotHand,
        currentTurn: prev.currentTurn === 'player' ? 'bot' : 'player',
        currentAction: 'attack',
        attacker: prev.currentTurn === 'player' ? 'bot' : 'player',
        defender: prev.currentTurn === 'player' ? 'player' : 'bot',
        canPass: false
      };
    });
  }, []);

  const passCards = useCallback(() => {
    setGameState(prev => {
      if (!prev || !prev.canPass) return prev;

      // Все карты со стола в биту
      const allCards = prev.table.flatMap(p =>
        [p.attacking, p.defending].filter(Boolean) as Card[]
      );

      let newPlayerHand = prev.playerHand;
      let newBotHand = prev.botHand;
      let newDeck = prev.deck;

      // Сначала добирает атакующий, потом защищающийся
      const drawOrder: Turn[] = prev.attacker === 'player' ? ['player', 'bot'] : ['bot', 'player'];

      for (const turn of drawOrder) {
        const hand = turn === 'player' ? newPlayerHand : newBotHand;
        const needed = Math.max(0, INITIAL_HAND_SIZE - hand.length);
        const toDraw = Math.min(needed, newDeck.length);

        const drawnCards = newDeck.slice(-toDraw);
        newDeck = newDeck.slice(0, -toDraw);

        if (turn === 'player') {
          newPlayerHand = sortHand([...newPlayerHand, ...drawnCards], prev.trump);
        } else {
          newBotHand = sortHand([...newBotHand, ...drawnCards], prev.trump);
        }
      }

      // Проверка победителя
      let winner: Turn | null = null;
      if (newDeck.length === 0) {
        if (newPlayerHand.length === 0) winner = 'player';
        else if (newBotHand.length === 0) winner = 'bot';
      }

      return {
        ...prev,
        deck: newDeck,
        playerHand: newPlayerHand,
        botHand: newBotHand,
        table: [],
        discardPile: [...prev.discardPile, ...allCards],
        currentTurn: prev.defender,
        currentAction: 'attack',
        attacker: prev.defender,
        defender: prev.attacker,
        canPass: false,
        winner,
        phase: winner ? 'finished' : prev.phase
      };
    });
  }, []);

  // AI бот
  useEffect(() => {
    if (!gameState || gameState.currentTurn !== 'bot' || gameState.phase !== 'playing') return;

    const timer = setTimeout(() => {
      setGameState(prev => {
        if (!prev) return prev;
        if (prev.currentAction === 'attack') {
          // Бот атакует
          const tableCards = prev.table.flatMap(p =>
            [p.attacking, p.defending].filter(Boolean) as Card[]
          );

          let possibleCards = prev.botHand;
          if (tableCards.length > 0) {
            possibleCards = prev.botHand.filter(c => canAttackWith(c, tableCards));
          }

          // Не подкидываем больше, чем может отбить защищающийся
          if (prev.table.length >= prev.playerHand.length) {
            possibleCards = [];
          }

          if (possibleCards.length === 0 || (prev.table.length > 0 && Math.random() < 0.3)) {
            // Пасуем
            return prev;
          }

          // Выбираем самую слабую карту для атаки
          const cardToPlay = possibleCards[0];

          return {
            ...prev,
            table: [...prev.table, { attacking: cardToPlay, defending: undefined }],
            botHand: prev.botHand.filter(c => c.id !== cardToPlay.id),
            currentTurn: 'player',
            currentAction: 'defend',
            canPass: false
          };
        } else {
          // Бот защищается
          const lastUndefended = prev.table.findIndex(p => !p.defending);
          if (lastUndefended === -1) return prev;

          const attackCard = prev.table[lastUndefended].attacking;
          const possibleDefense = prev.botHand.filter(c =>
            canBeat(attackCard, c, prev.trump)
          );

          if (possibleDefense.length === 0) {
            // Не может отбиться - берет карты
            const allCards = prev.table.flatMap(p =>
              [p.attacking, p.defending].filter(Boolean) as Card[]
            );

            return {
              ...prev,
              table: [],
              botHand: sortHand([...prev.botHand, ...allCards], prev.trump),
              currentTurn: 'player',
              currentAction: 'attack',
              attacker: 'player',
              defender: 'bot',
              canPass: false
            };
          }

          // Отбиваемся самой слабой подходящей картой
          const cardToPlay = possibleDefense[0];
          const newTable = [...prev.table];
          newTable[lastUndefended] = { ...newTable[lastUndefended], defending: cardToPlay };

          const allDefended = newTable.every(p => p.defending);

          return {
            ...prev,
            table: newTable,
            botHand: prev.botHand.filter(c => c.id !== cardToPlay.id),
            currentTurn: allDefended ? 'player' : 'player',
            currentAction: allDefended ? 'attack' : 'attack',
            canPass: allDefended
          };
        }
      });
    }, 1000);

    return () => clearTimeout(timer);
  }, [gameState]);

  // Автоматический пас бота
  useEffect(() => {
    if (!gameState || gameState.currentTurn !== 'bot' || !gameState.canPass || gameState.phase !== 'playing') return;

    const timer = setTimeout(() => {
      passCards();
    }, 1500);

    return () => clearTimeout(timer);
  }, [gameState, passCards]);

  const newGame = useCallback(() => {
    setGameState(initializeGame());
    setSelectedCard(null);
    setTimeout(() => startGame(), 1000);
  }, [startGame]);

  return {
    gameState,
    selectedCard,
    setSelectedCard,
    playCard,
    takeCards,
    passCards,
    startGame,
    newGame
  };
}
