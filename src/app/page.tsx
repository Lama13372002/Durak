'use client';

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGame } from '@/lib/useGame';
import { Card as CardComponent, CardPlaceholder } from '@/components/Card';
import { canBeat, canAttackWith, getSuitSymbol } from '@/lib/cardUtils';
import type { Card } from '@/lib/gameTypes';

export default function Game() {
  const {
    gameState,
    selectedCard,
    setSelectedCard,
    playCard,
    takeCards,
    passCards,
    startGame,
    newGame
  } = useGame();

  useEffect(() => {
    // Инициализация Telegram WebApp
    if (typeof window !== 'undefined') {
      const tg = (window as { Telegram?: { WebApp?: { ready: () => void; expand: () => void; setHeaderColor: (color: string) => void; setBackgroundColor: (color: string) => void } } }).Telegram?.WebApp;
      if (tg) {
        tg.ready();
        tg.expand();
        tg.setHeaderColor('#1a472a');
        tg.setBackgroundColor('#1a472a');
      }
    }

    // Автостарт игры после раздачи
    if (!gameState) return;

    const timer = setTimeout(() => {
      if (gameState.phase === 'dealing') {
        startGame();
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [gameState, startGame]);

  // Показываем загрузку пока игра инициализируется
  if (!gameState) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-green-900 via-green-800 to-green-900 flex items-center justify-center">
        <div className="text-white text-2xl">Загрузка...</div>
      </div>
    );
  }

  const handleCardClick = (card: Card) => {
    if (!gameState || gameState.currentTurn !== 'player' || gameState.phase !== 'playing') return;

    if (selectedCard?.id === card.id) {
      setSelectedCard(null);
      return;
    }

    // Проверяем, можно ли сыграть эту карту
    const tableCards = gameState.table.flatMap(p =>
      [p.attacking, p.defending].filter(Boolean) as Card[]
    );

    if (gameState.currentAction === 'attack') {
      if (gameState.table.length > 0 && !canAttackWith(card, tableCards)) {
        return;
      }
      if (gameState.table.length >= gameState.botHand.length) {
        return;
      }
    } else {
      const lastUndefended = gameState.table.findIndex(p => !p.defending);
      if (lastUndefended === -1) return;
      const attackCard = gameState.table[lastUndefended].attacking;
      if (!canBeat(attackCard, card, gameState.trump)) {
        return;
      }
    }

    setSelectedCard(card);
    playCard(card);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-900 via-green-800 to-green-900 relative overflow-hidden">
      {/* Текстура стола */}
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage: `radial-gradient(circle at 50% 50%, transparent 30%, rgba(0,0,0,0.3) 100%)`
        }}
      />

      <div className="relative z-10 flex flex-col h-screen p-4">
        {/* Рука бота */}
        <div className="flex justify-center items-center gap-1 mb-4">
          <div className="text-white text-sm font-semibold mr-2 bg-black/30 px-3 py-1 rounded-full">
            Бот: {gameState.botHand.length}
          </div>
          <AnimatePresence mode="popLayout">
            {gameState.botHand.map((card, i) => (
              <motion.div
                key={card.id}
                initial={{ y: -200, opacity: 0, rotate: -20 }}
                animate={{
                  y: 0,
                  opacity: 1,
                  rotate: 0,
                  transition: { delay: i * 0.1 }
                }}
                exit={{ y: -100, opacity: 0 }}
                style={{ marginLeft: i > 0 ? '-40px' : '0' }}
              >
                <CardComponent card={card} faceDown />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Статус игры */}
        <div className="text-center mb-2">
          <div className="inline-block bg-black/40 text-white px-4 py-2 rounded-lg text-sm">
            {gameState.phase === 'dealing' && 'Раздача карт...'}
            {gameState.phase === 'playing' && (
              <>
                {gameState.currentTurn === 'player' ? (
                  <span className="text-yellow-300 font-bold">
                    Ваш ход {gameState.currentAction === 'attack' ? '(атака)' : '(защита)'}
                  </span>
                ) : (
                  <span className="text-blue-300">
                    Ход бота {gameState.currentAction === 'attack' ? '(атака)' : '(защита)'}
                  </span>
                )}
              </>
            )}
            {gameState.phase === 'finished' && (
              <span className={gameState.winner === 'player' ? 'text-green-300' : 'text-red-300'}>
                {gameState.winner === 'player' ? 'Вы победили!' : 'Бот победил!'}
              </span>
            )}
          </div>
        </div>

        {/* Игровой стол */}
        <div className="flex-1 flex items-center justify-center">
          <div className="relative">
            {/* Колода и козырь */}
            <div className="absolute -left-32 top-1/2 -translate-y-1/2 flex flex-col items-center gap-2">
              {gameState.deck.length > 0 && (
                <div className="relative">
                  {/* Стопка карт */}
                  <div className="relative">
                    <CardComponent card={gameState.deck[0]} faceDown />
                    <div className="absolute top-1 left-1 -z-10">
                      <CardComponent card={gameState.deck[0]} faceDown />
                    </div>
                    <div className="absolute top-2 left-2 -z-20">
                      <CardComponent card={gameState.deck[0]} faceDown />
                    </div>
                  </div>
                  <div className="text-white text-xs text-center mt-1 bg-black/30 px-2 py-0.5 rounded">
                    {gameState.deck.length}
                  </div>
                </div>
              )}

              {gameState.trumpCard && (
                <div className="relative">
                  <motion.div
                    initial={{ rotate: 0 }}
                    animate={{ rotate: 90 }}
                    className="origin-center"
                  >
                    <CardComponent card={gameState.trumpCard} />
                  </motion.div>
                  <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-2xl">
                    {getSuitSymbol(gameState.trumpCard.suit)}
                  </div>
                </div>
              )}
            </div>

            {/* Стол для карт */}
            <div className="bg-green-700/30 border-4 border-green-600/50 rounded-2xl p-6 min-w-[400px] min-h-[200px] flex items-center justify-center">
              <AnimatePresence mode="popLayout">
                {gameState.table.length === 0 ? (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.3 }}
                    exit={{ opacity: 0 }}
                    className="text-white text-lg"
                  >
                    Стол пуст
                  </motion.div>
                ) : (
                  <div className="flex flex-wrap gap-4 justify-center">
                    {gameState.table.map((pair, i) => (
                      <motion.div
                        key={i}
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0, transition: { duration: 0.3 } }}
                        className="relative"
                      >
                        <CardComponent card={pair.attacking} />
                        {pair.defending ? (
                          <motion.div
                            initial={{ y: -100, x: 30, rotate: -20, opacity: 0 }}
                            animate={{
                              y: -20,
                              x: 30,
                              rotate: 15,
                              opacity: 1,
                              transition: { type: 'spring', stiffness: 200, damping: 15 }
                            }}
                            className="absolute top-0 left-0"
                          >
                            <CardComponent card={pair.defending} />
                          </motion.div>
                        ) : (
                          <div className="absolute top-0 left-8">
                            <CardPlaceholder />
                          </div>
                        )}
                      </motion.div>
                    ))}
                  </div>
                )}
              </AnimatePresence>
            </div>

            {/* Битая куча */}
            {gameState.discardPile.length > 0 && (
              <div className="absolute -right-32 top-1/2 -translate-y-1/2">
                <div className="relative">
                  <CardComponent card={gameState.discardPile[0]} />
                  <div className="absolute inset-0 bg-black/50 rounded-lg" />
                  <div className="absolute inset-0 flex items-center justify-center text-white text-2xl font-bold">
                    {gameState.discardPile.length}
                  </div>
                </div>
                <div className="text-white text-xs text-center mt-1">Бита</div>
              </div>
            )}
          </div>
        </div>

        {/* Кнопки управления */}
        {gameState.phase === 'playing' && gameState.currentTurn === 'player' && (
          <div className="flex justify-center gap-4 mb-4">
            {gameState.currentAction === 'defend' && (
              <motion.button
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                onClick={takeCards}
                className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg font-semibold shadow-lg"
              >
                Взять карты
              </motion.button>
            )}

            {gameState.canPass && (
              <motion.button
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                onClick={passCards}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold shadow-lg"
              >
                Бито
              </motion.button>
            )}
          </div>
        )}

        {/* Рука игрока */}
        <div className="flex justify-center items-end gap-1">
          <div className="text-white text-sm font-semibold mr-2 bg-black/30 px-3 py-1 rounded-full">
            Вы: {gameState.playerHand.length}
          </div>
          <AnimatePresence mode="popLayout">
            {gameState.playerHand.map((card, i) => (
              <motion.div
                key={card.id}
                initial={{ y: 200, opacity: 0, rotate: 20 }}
                animate={{
                  y: 0,
                  opacity: 1,
                  rotate: 0,
                  transition: { delay: i * 0.1 }
                }}
                exit={{ y: 100, opacity: 0 }}
                style={{ marginLeft: i > 0 ? '-40px' : '0' }}
              >
                <CardComponent
                  card={card}
                  onClick={() => handleCardClick(card)}
                  selected={selectedCard?.id === card.id}
                  disabled={gameState.currentTurn !== 'player'}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Экран победы/поражения */}
        <AnimatePresence>
          {gameState.phase === 'finished' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/80 flex items-center justify-center z-50"
            >
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                className="bg-white rounded-2xl p-8 text-center shadow-2xl"
              >
                <h2 className={`text-4xl font-bold mb-4 ${
                  gameState.winner === 'player' ? 'text-green-600' : 'text-red-600'
                }`}>
                  {gameState.winner === 'player' ? 'Победа!' : 'Поражение'}
                </h2>
                <p className="text-gray-600 mb-6">
                  {gameState.winner === 'player'
                    ? 'Поздравляем! Вы обыграли бота!'
                    : 'В следующий раз повезет больше!'}
                </p>
                <button
                  onClick={newGame}
                  className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 rounded-lg font-semibold text-lg shadow-lg"
                >
                  Новая игра
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
