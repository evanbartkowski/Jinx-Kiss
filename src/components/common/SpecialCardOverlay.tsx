import React, { useEffect } from 'react';
import { SpecialCard } from '../../types/specialCard';
import { soundEffects } from '../../utils/audio';
import { fireConfetti } from '../../utils/confetti';
import {
  Sparkles,
  Users,
  RotateCcw,
  Crosshair,
  Zap,
  Flame,
  HelpCircle,
  Shuffle,
  Crown,
  ArrowRight,
} from 'lucide-react';
import { Modal } from './Modal';

interface SpecialCardOverlayProps {
  card: SpecialCard;
  activePlayerName?: string;
  onAccept: () => void;
  onSkip: () => void;
}

export const SpecialCardOverlay: React.FC<SpecialCardOverlayProps> = ({
  card,
  activePlayerName,
  onAccept,
  onSkip,
}) => {
  useEffect(() => {
    if (card.rarity === 'legendary') {
      soundEffects.playLegendaryCard();
      fireConfetti({
        particleCount: 75,
        spread: 85,
        origin: { y: 0.5 },
        colors: ['#F59E0B', '#EF4444', '#D946EF', '#10B981'],
      });
    } else {
      soundEffects.playRareCard();
      fireConfetti({
        particleCount: 36,
        spread: 55,
        origin: { y: 0.6 },
        colors: [card.themeColor, '#FFFFFF'],
      });
    }
  }, [card]);

  const getIcon = () => {
    const props = { className: 'w-10 h-10', style: { color: card.themeColor } };
    switch (card.iconName) {
      case 'Users': return <Users {...props} />;
      case 'RotateCcw': return <RotateCcw {...props} />;
      case 'Crosshair': return <Crosshair {...props} />;
      case 'Zap': return <Zap {...props} />;
      case 'Flame': return <Flame {...props} />;
      case 'HelpCircle': return <HelpCircle {...props} />;
      case 'Shuffle': return <Shuffle {...props} />;
      case 'Crown': return <Crown {...props} />;
      default: return <Sparkles {...props} />;
    }
  };

  return (
    <Modal isOpen onClose={onSkip} showCloseButton={false} maxWidthClass="max-w-lg" borderClass="border-amber-400/50">
      <div className="text-center flex flex-col items-center">
        <div
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider mb-5 border"
          style={{
            color: card.themeColor,
            borderColor: `${card.themeColor}60`,
            backgroundColor: `${card.themeColor}15`,
          }}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{card.badgeText}</span>
        </div>

        <div
          className="w-20 h-20 rounded-3xl flex items-center justify-center mb-5 border shadow-lg"
          style={{
            borderColor: `${card.themeColor}50`,
            backgroundColor: `${card.themeColor}20`,
          }}
        >
          {getIcon()}
        </div>

        <h2 className="text-3xl sm:text-4xl font-extrabold uppercase tracking-tight mb-2" style={{ color: card.themeColor }}>
          {card.title}
        </h2>

        {activePlayerName && (
          <p className="text-xs font-bold text-zinc-300 uppercase tracking-wider mb-4">
            Drawn by <span className="text-white">{activePlayerName}</span>
          </p>
        )}

        <p className="text-sm sm:text-base text-zinc-200 leading-relaxed mb-6 max-w-md">
          {card.description}
        </p>

        <div
          className="w-full p-4 rounded-2xl border text-left mb-6"
          style={{
            borderColor: `${card.themeColor}40`,
            backgroundColor: `${card.themeColor}10`,
          }}
        >
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 block mb-1">
            Rule Effect
          </span>
          <p className="text-sm font-semibold text-white">{card.effect}</p>
          <span className="text-xs font-bold text-amber-300 block mt-2">
            +{card.pointsAwarded} Bonus Points
          </span>
        </div>

        <div className="flex items-center gap-3 w-full">
          <button
            type="button"
            onClick={onSkip}
            className="flex-1 py-3.5 rounded-2xl border border-white/15 hover:border-white/30 text-zinc-200 hover:text-white font-bold text-xs sm:text-sm transition-all active:scale-95"
          >
            Pass / Skip
          </button>

          <button
            type="button"
            onClick={onAccept}
            className="flex-1 py-3.5 rounded-2xl text-white font-extrabold text-sm shadow-lg flex items-center justify-center gap-2 transition-all active:scale-95"
            style={{ backgroundColor: card.themeColor }}
          >
            <span>Accept Challenge</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </Modal>
  );
};
