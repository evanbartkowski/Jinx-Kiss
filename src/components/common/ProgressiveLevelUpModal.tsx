import React, { useEffect } from 'react';
import { GameCategory } from '../../types/game';
import { soundEffects } from '../../utils/audio';
import { fireConfetti } from '../../utils/confetti';
import { ArrowUpCircle, ArrowRight } from 'lucide-react';
import { Modal } from './Modal';

interface ProgressiveLevelUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  newCategory: GameCategory;
  previousCategory?: GameCategory;
}

export const ProgressiveLevelUpModal: React.FC<ProgressiveLevelUpModalProps> = ({
  isOpen,
  onClose,
  newCategory,
  previousCategory,
}) => {
  useEffect(() => {
    if (isOpen) {
      soundEffects.playLevelUp();
      fireConfetti({
        particleCount: 55,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#FF4DA6', '#A855F7', '#10B981', '#F59E0B'],
      });
    }
  }, [isOpen]);

  const getTierDescription = (cat: GameCategory) => {
    switch (cat) {
      case 'medium': return 'The ice is broken. Questions get more personal and dares get bolder.';
      case 'couples': return 'Closer chemistry, deeper confessions, and relationship tests.';
      case 'spicy': return '18+ unlocked. Flirty, bold, and uncensored late-night prompts enter the mix.';
      case 'extreme': return 'High stakes. Intense dares, adults-only roasts, and messy callouts ahead. Anyone can pass.';
      default: return 'The game advances to the next tier of intensity.';
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} showCloseButton={false} maxWidthClass="max-w-md" borderClass="border-brand-pink/50">
      <div className="text-center">
        <div className="w-16 h-16 rounded-3xl bg-brand-pink/20 border border-brand-pink/50 flex items-center justify-center text-brand-pink mx-auto mb-5 shadow-neon-pink">
          <ArrowUpCircle className="w-8 h-8" />
        </div>

        <h2 className="text-3xl font-extrabold uppercase text-white mb-2 tracking-tight">
          Tier Upgraded!
        </h2>

        <div className="flex items-center justify-center gap-2 text-sm font-bold my-4">
          {previousCategory && (
            <>
              <span className="text-zinc-300 capitalize">{previousCategory}</span>
              <span className="text-zinc-500">→</span>
            </>
          )}
          <span className="px-3.5 py-1.5 rounded-xl bg-brand-pink text-white uppercase tracking-wider font-extrabold shadow-neon-pink">
            {newCategory} Mode
          </span>
        </div>

        <p className="text-sm text-zinc-300 leading-relaxed mb-6">
          {getTierDescription(newCategory)}
        </p>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-3.5 rounded-2xl bg-brand-pink hover:bg-pink-500 text-white font-extrabold text-sm shadow-neon-pink flex items-center justify-center gap-2 transition-all active:scale-95"
        >
          <span>Continue Playing</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </Modal>
  );
};
