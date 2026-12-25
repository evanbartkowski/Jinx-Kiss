import React, { useState } from 'react';
import { MysteryCard } from '../../types/game';
import { soundEffects } from '../../utils/audio';
import { fireConfetti } from '../../utils/confetti';
import { Sparkles, ShieldAlert, Award, Clock } from 'lucide-react';
import { Modal } from '../common/Modal';

interface MysteryCardModalProps {
  card: MysteryCard;
  onClose: () => void;
}

export const MysteryCardModal: React.FC<MysteryCardModalProps> = ({ card, onClose }) => {
  const [isFlipped, setIsFlipped] = useState(false);

  const handleFlip = () => {
    if (!isFlipped) {
      setIsFlipped(true);
      soundEffects.playMystery();
      fireConfetti({
        particleCount: 40,
        spread: 60,
        origin: { y: 0.5 },
        colors: ['#A855F7', '#EC4899', '#8B5CF6'],
      });
    }
  };

  const handleAcknowledge = () => {
    soundEffects.playClick();
    onClose();
  };

  return (
    <Modal isOpen onClose={onClose} title={isFlipped ? card.title : 'Mystery Card'} maxWidthClass="max-w-sm" borderClass="border-purple-500/40">
      <div className="flex flex-col items-center text-center">
        {!isFlipped ? (
          <button
            type="button"
            onClick={handleFlip}
            className="w-full min-h-[260px] rounded-2xl p-6 flex flex-col items-center justify-center bg-[#120b21] border border-purple-500/40 hover:border-purple-400 transition-all hover:scale-[1.01] cursor-pointer"
          >
            <div className="w-16 h-16 rounded-2xl bg-purple-500/20 border border-purple-400/50 flex items-center justify-center text-purple-300 mb-5">
              <Sparkles className="w-8 h-8" />
            </div>
            <p className="text-sm text-zinc-200 mb-5">A rare event just dropped into your party.</p>
            <span className="px-5 py-2.5 rounded-xl bg-brand-violet text-white text-xs font-bold shadow-neon-violet">
              Tap to Reveal
            </span>
          </button>
        ) : (
          <div className="w-full flex flex-col items-center animate-scale-in">
            <div className="w-12 h-12 rounded-xl bg-purple-500/20 border border-purple-500/50 flex items-center justify-center text-purple-300 mb-4">
              {card.type === 'bonus' ? <Award className="w-6 h-6" /> : <ShieldAlert className="w-6 h-6" />}
            </div>

            <p className="text-sm sm:text-base text-zinc-200 leading-relaxed mb-5">
              {card.description}
            </p>

            <div className="w-full flex items-center justify-center gap-3 mb-6">
              {card.durationRounds && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs text-zinc-200 font-semibold">
                  <Clock className="w-3.5 h-3.5 text-purple-300" />
                  Lasts {card.durationRounds} round{card.durationRounds > 1 ? 's' : ''}
                </span>
              )}
              {card.points && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-purple-950/70 border border-purple-400/40 text-xs text-purple-200 font-bold">
                  +{card.points} pts
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleAcknowledge}
              className="w-full py-3 rounded-2xl bg-brand-violet hover:bg-purple-500 text-white font-extrabold text-sm shadow-neon-violet active:scale-95 transition-all"
            >
              Got It
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
};
