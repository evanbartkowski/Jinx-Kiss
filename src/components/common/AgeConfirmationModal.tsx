import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';

interface AgeConfirmationModalProps {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const AgeConfirmationModal: React.FC<AgeConfirmationModalProps> = ({
  isOpen,
  onConfirm,
  onCancel,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      showCloseButton={false}
      borderClass="border-purple-500/40"
      maxWidthClass="max-w-md"
    >
      <div className="text-center">
        <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-purple-950/80 border border-purple-500/50 flex items-center justify-center text-purple-300 shadow-neon-violet">
          <AlertTriangle className="w-7 h-7" />
        </div>

        <h3 className="text-xl sm:text-2xl font-extrabold text-white mb-2">
          18+ Age Verification Required
        </h3>

        <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed mb-6">
          This category contains mature adult prompts meant strictly for players aged 18 and older. Are you at least 18 years of age?
        </p>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-3 px-4 rounded-xl border border-white/15 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 font-semibold text-xs sm:text-sm transition-all cursor-pointer active:scale-95"
          >
            Go Back
          </button>

          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 py-3 px-4 rounded-xl bg-brand-pink hover:bg-pink-500 text-white font-bold text-xs sm:text-sm shadow-neon-pink transition-all active:scale-95 cursor-pointer"
          >
            I am 18+
          </button>
        </div>
      </div>
    </Modal>
  );
};
