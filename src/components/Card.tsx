'use client';

import { motion } from 'framer-motion';
import type { Card as CardType } from '@/lib/gameTypes';
import { getSuitSymbol, getSuitColor, getRankDisplay } from '@/lib/cardUtils';

interface CardProps {
  card: CardType;
  faceDown?: boolean;
  onClick?: () => void;
  selected?: boolean;
  disabled?: boolean;
  style?: React.CSSProperties;
  className?: string;
}

export function Card({
  card,
  faceDown = false,
  onClick,
  selected = false,
  disabled = false,
  style,
  className = ''
}: CardProps) {
  const suitSymbol = getSuitSymbol(card.suit);
  const suitColor = getSuitColor(card.suit);
  const rank = getRankDisplay(card.rank);

  return (
    <motion.div
      className={`relative cursor-pointer select-none ${className}`}
      onClick={!disabled ? onClick : undefined}
      whileHover={!disabled ? { scale: 1.05, y: -8 } : {}}
      whileTap={!disabled ? { scale: 0.95 } : {}}
      style={style}
    >
      <div
        className={`
          w-[70px] h-[100px] rounded-lg shadow-lg border-2 transition-all
          ${selected ? 'border-yellow-400 shadow-yellow-400/50' : 'border-gray-300'}
          ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
        `}
      >
        {faceDown ? (
          <div className="w-full h-full bg-gradient-to-br from-blue-600 to-blue-800 rounded-lg p-1">
            <div className="w-full h-full border-2 border-blue-400 rounded-md flex items-center justify-center">
              <div className="w-full h-full bg-blue-700 rounded-sm opacity-50"
                   style={{
                     backgroundImage: `repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(255,255,255,.05) 10px, rgba(255,255,255,.05) 20px)`
                   }}
              />
            </div>
          </div>
        ) : (
          <div className="w-full h-full bg-white rounded-lg p-2 flex flex-col justify-between">
            <div className="flex flex-col items-start">
              <div className="text-lg font-bold leading-none" style={{ color: suitColor }}>
                {rank}
              </div>
              <div className="text-xl leading-none" style={{ color: suitColor }}>
                {suitSymbol}
              </div>
            </div>

            <div className="flex items-center justify-center flex-1">
              <div className="text-4xl" style={{ color: suitColor }}>
                {suitSymbol}
              </div>
            </div>

            <div className="flex flex-col items-end rotate-180">
              <div className="text-lg font-bold leading-none" style={{ color: suitColor }}>
                {rank}
              </div>
              <div className="text-xl leading-none" style={{ color: suitColor }}>
                {suitSymbol}
              </div>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}

export function CardPlaceholder() {
  return (
    <div className="w-[70px] h-[100px] rounded-lg border-2 border-dashed border-gray-400 bg-gray-100/20" />
  );
}
