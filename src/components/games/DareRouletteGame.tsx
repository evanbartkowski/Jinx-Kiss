import { useLegendaryDraw } from '../../hooks/useLegendaryDraw';
import { useLivePromptState } from '../../hooks/useLivePrompt';
import React, { useState, useEffect, useRef } from 'react';
import { PromptItem } from '../../types/game';
import { CardRatingBar } from '../common/CardRatingBar';
import { soundEffects } from '../../utils/audio';
import { fireConfetti } from '../../utils/confetti';
import { sessionService } from '../../services/sessionService';
import { isPromptLegendary, triggerLegendaryCardEffects } from '../../utils/legendaryCards';
import { LegendaryCardBadge } from '../common/LegendaryCardBadge';
import { Disc3, RotateCcw, Flame, Sparkles } from 'lucide-react';

interface DareRouletteGameProps {
  prompts: PromptItem[];
  players: string[];
}

const DEFAULT_DARE_SECTORS = [
  'Physical Dare',
  'Wild Dare',
  'Social Dare',
  'Voice Dare',
  'Creative Dare',
  'Secret Dare',
  'Spotlight Dare',
  'Mystery Dare',
];

const ONLINE_DARE_SECTORS = [
  'Webcam Dare',
  'Wild Dare',
  'Chat Dare',
  'Voice Dare',
  'Screen Dare',
  'Secret Dare',
  'Discord Dare',
  'Mystery Dare',
];

const WHEEL_GRADIENTS = [
  { start: '#DC2626', end: '#991B1B' },
  { start: '#EC4899', end: '#BE185D' },
  { start: '#8B5CF6', end: '#6D28D9' },
  { start: '#06B6D4', end: '#0E7490' },
  { start: '#F59E0B', end: '#B45309' },
  { start: '#10B981', end: '#047857' },
  { start: '#3B82F6', end: '#1D4ED8' },
  { start: '#F43F5E', end: '#BE123C' },
];

export const DareRouletteGame: React.FC<DareRouletteGameProps> = ({ prompts, players }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const rotationAngleRef = useRef(0);
  const lastSectorRef = useRef(-1);

  const isOnline = prompts[0]?.playMode === 'online';
  const defaultSectors = isOnline ? ONLINE_DARE_SECTORS : DEFAULT_DARE_SECTORS;
  const isPlayerMode = players.length >= 2;
  const activeSegments = isPlayerMode ? players : defaultSectors;

  const rollForLegendaryCard = useLegendaryDraw();
  const [selectedWinner, setSelectedWinner] = useState<string | null>(null);
  const [currentDare, setCurrentDare] = useLivePromptState<PromptItem | null>(null);
  const [usedIds, setUsedIds] = useState<Set<string>>(new Set());
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinCount, setSpinCount] = useState(0);

  const pickDare = (winner: string): PromptItem => {
    let available = prompts.filter((p) => !usedIds.has(p.id));
    if (available.length === 0) {
      available = prompts;
      setUsedIds(new Set());
    }

    // Prefer a dare that matches the landed sector keyword when not in player-name mode
    if (!isPlayerMode) {
      const keyword = winner.split(' ')[0].toLowerCase();
      const matched = available.filter((p) => p.text.toLowerCase().includes(keyword));
      if (matched.length > 0) available = matched;
    }

    const base = available[Math.floor(Math.random() * available.length)] || prompts[0];
    const chosen = rollForLegendaryCard(base, base.category || 'medium', 'dare-roulette', 0.02, base.playMode);
    setUsedIds((prev) => new Set(prev).add(base.id));
    sessionService.markCardSeen(`${base.playMode || 'in-person'}_dare-roulette_${base.category}`, base.id);
    return chosen;
  };

  const drawWheel = React.useCallback((angle: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const logicalSize = 520;
    const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
    if (canvas.width !== logicalSize * dpr || canvas.height !== logicalSize * dpr) {
      canvas.width = logicalSize * dpr;
      canvas.height = logicalSize * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const center = logicalSize / 2;
    const radius = center - 30;
    const count = activeSegments.length;
    const arc = (Math.PI * 2) / count;

    ctx.clearRect(0, 0, logicalSize, logicalSize);

    // Outer casing
    ctx.save();
    ctx.beginPath();
    ctx.arc(center, center, radius + 24, 0, Math.PI * 2);
    ctx.fillStyle = '#0A0A0E';
    ctx.fill();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.65)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();

    // Rotating wheel body
    ctx.save();
    ctx.translate(center, center);
    ctx.rotate(angle);

    activeSegments.forEach((segment, i) => {
      const segAngle = i * arc;
      const gradConfig = WHEEL_GRADIENTS[i % WHEEL_GRADIENTS.length];

      ctx.beginPath();
      const grad = ctx.createRadialGradient(0, 0, 35, 0, 0, radius);
      grad.addColorStop(0, '#151520');
      grad.addColorStop(0.22, gradConfig.end);
      grad.addColorStop(1, gradConfig.start);

      ctx.fillStyle = grad;
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, segAngle, segAngle + arc);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#050507';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Upright readable segment label regardless of left vs right hemisphere
      const midAngle = segAngle + arc / 2;
      const worldAngle = (((angle + midAngle) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const isLeftHalf = worldAngle > Math.PI / 2 && worldAngle < (3 * Math.PI) / 2;

      ctx.save();
      ctx.rotate(midAngle);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 13px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
      ctx.shadowBlur = 4;
      const label = (segment.length > 16 ? segment.substring(0, 14) + '…' : segment).toUpperCase();
      if (isLeftHalf) {
        ctx.translate(radius - 20, 0);
        ctx.rotate(Math.PI);
        ctx.textAlign = 'left';
        ctx.fillText(label, 0, 5, radius - 72);
      } else {
        ctx.textAlign = 'right';
        ctx.fillText(label, radius - 20, 5, radius - 72);
      }
      ctx.restore();
    });

    // Rim line
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Multi-tiered center hub
    ctx.beginPath();
    ctx.arc(0, 0, 42, 0, Math.PI * 2);
    ctx.fillStyle = '#0F0F14';
    ctx.fill();
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    const hubGrad = ctx.createLinearGradient(-28, -28, 28, 28);
    hubGrad.addColorStop(0, '#EF4444');
    hubGrad.addColorStop(0.5, '#BE185D');
    hubGrad.addColorStop(1, '#6D28D9');
    ctx.fillStyle = hubGrad;
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    ctx.restore();

    // Perimeter LED pegs
    const numPegs = Math.max(16, count * 2);
    for (let p = 0; p < numPegs; p++) {
      const pegAngle = (p * Math.PI * 2) / numPegs;
      const pegX = center + (radius + 12) * Math.cos(pegAngle);
      const pegY = center + (radius + 12) * Math.sin(pegAngle);
      ctx.beginPath();
      ctx.arc(pegX, pegY, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = p % 2 === 0 ? '#FBBF24' : '#F43F5E';
      ctx.fill();
    }
  }, [activeSegments]);

  useEffect(() => {
    drawWheel(rotationAngleRef.current);
  }, [drawWheel]);

  const usingSpinTrackRef = useRef(false);

  useEffect(() => {
    return () => {
      soundEffects.stopWheelSpin();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const spinWheel = () => {
    if (isSpinning || activeSegments.length < 2) return;
    setIsSpinning(true);
    setSpinCount((prev) => prev + 1);
    setSelectedWinner(null);
    setCurrentDare(null);
    lastSectorRef.current = -1;
    usingSpinTrackRef.current = soundEffects.playWheelSpin();

    const winnerIndex = Math.floor(Math.random() * activeSegments.length);
    const count = activeSegments.length;
    const arc = (Math.PI * 2) / count;
    const targetSectorAngle = (3 * Math.PI) / 2 - (winnerIndex * arc + arc / 2);
    const fullSpins = (6 + Math.floor(Math.random() * 3)) * (Math.PI * 2);
    const totalRotation =
      rotationAngleRef.current +
      fullSpins +
      (((targetSectorAngle - (rotationAngleRef.current % (Math.PI * 2))) + Math.PI * 4) % (Math.PI * 2));

    const duration = 3800;
    const startTime = performance.now();
    const initialAngle = rotationAngleRef.current;

    const animateSpin = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 3.5);
      const currentAngle = initialAngle + (totalRotation - initialAngle) * easeOut;
      rotationAngleRef.current = currentAngle;
      drawWheel(currentAngle);

      // Tick audio each time the pointer crosses a segment boundary (fallback when MP3 track isn't loaded yet)
      const sectorNow = Math.floor((((currentAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / arc);
      if (sectorNow !== lastSectorRef.current) {
        lastSectorRef.current = sectorNow;
        if (!usingSpinTrackRef.current) {
          soundEffects.playWheelTick();
        }
      }

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(animateSpin);
      } else {
        rafRef.current = null;
        soundEffects.stopWheelSpin();
        usingSpinTrackRef.current = false;
        setIsSpinning(false);
        const winner = activeSegments[winnerIndex];
        setSelectedWinner(winner);
        const dare = pickDare(winner);
        setCurrentDare(dare);

        if (isPromptLegendary(dare)) {
          triggerLegendaryCardEffects(dare);
        } else {
          soundEffects.playSuccess();
          fireConfetti({
            particleCount: 40,
            spread: 65,
            origin: { y: 0.6 },
            colors: ['#EF4444', '#FF4DA6', '#F59E0B', '#10B981'],
          });
        }
      }
    };

    rafRef.current = requestAnimationFrame(animateSpin);
  };

  const isLegendary = isPromptLegendary(currentDare);

  return (
    <div className="w-full max-w-5xl flex flex-col items-center gap-6 select-none">
      {selectedWinner ? (
        <div className="text-center animate-scale-in">
          <span className="text-xs font-bold uppercase tracking-wider text-red-300 bg-red-950/70 border border-red-500/50 px-4 py-1.5 rounded-full">
            {isPlayerMode ? 'Chosen by the Wheel' : 'Selected Sector'}
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-white mt-3">{selectedWinner}!</h2>
        </div>
      ) : (
        <div className="text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider bg-red-950/40 border border-red-500/35 text-red-300 mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isPlayerMode ? `${activeSegments.length} Players on Wheel` : isOnline ? 'Online Dare Roulette' : 'Dare Roulette Wheel'}</span>
          </div>
          {spinCount === 0 && (
            <p className="text-sm text-zinc-300 mt-1">
              {isPlayerMode ? 'Spin to choose who takes the next dare.' : 'Tap the wheel or button below to spin for your dare.'}
            </p>
          )}
        </div>
      )}

      {/* Wheel Container */}
      <div className="relative flex items-center justify-center my-2">
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center">
          <div className="w-0 h-0 border-l-[16px] border-l-transparent border-r-[16px] border-r-transparent border-t-[30px] border-t-red-500" />
          <div className="w-2.5 h-2.5 rounded-full bg-white -mt-1" />
        </div>

        <button
          type="button"
          onClick={spinWheel}
          disabled={isSpinning || activeSegments.length < 2}
          aria-label="Spin the Dare Roulette wheel"
          className="relative p-2.5 rounded-full border-2 border-red-500/55 shadow-neon-red bg-black/80 cursor-pointer transition-transform hover:scale-[1.01] disabled:cursor-wait"
        >
          <canvas
            ref={canvasRef}
            width={520}
            height={520}
            className="rounded-full w-[280px] h-[280px] sm:w-[400px] sm:h-[400px] md:w-[440px] md:h-[440px] max-w-[82vw] max-h-[82vw] aspect-square block"
          />
        </button>
      </div>

      {/* Dare Card */}
      {currentDare && selectedWinner && (
        <div
          key={`${spinCount}-${currentDare.id}`}
          className={`w-full max-w-4xl p-6 sm:p-12 rounded-3xl glass-panel border text-center card-deal ${
            isLegendary
              ? 'border-2 border-yellow-400 ring-2 ring-yellow-400/60 bg-yellow-950/30'
              : 'border-red-500/50'
          }`}
        >
          <div className="flex items-center justify-center gap-2 mb-4">
            {isLegendary ? (
              <LegendaryCardBadge title={currentDare.legendaryTitle || 'LEGENDARY SPINNER'} size="lg" />
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-red-300 bg-red-950/70 border border-red-500/40 px-4 py-1.5 rounded-full">
                <Flame className="w-4 h-4" />
                {isPlayerMode ? `Dare for ${selectedWinner}` : selectedWinner}
              </span>
            )}
          </div>

          <p className={`text-2xl sm:text-4xl font-extrabold leading-snug max-w-3xl mx-auto my-6 ${isLegendary ? 'text-yellow-100' : 'text-white'}`}>
            "{currentDare.text}"
          </p>

          <div className="w-full max-w-md mx-auto pt-2">
            <CardRatingBar prompt={currentDare} />
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-center gap-3 mt-1">
        <button
          type="button"
          onClick={spinWheel}
          disabled={isSpinning || activeSegments.length < 2}
          className="px-8 sm:px-10 py-4 rounded-2xl bg-red-600 hover:bg-red-500 text-white font-extrabold text-base shadow-neon-red flex items-center gap-2.5 transition-all active:scale-95 disabled:opacity-60 cursor-pointer"
        >
          <Disc3 className={`w-5 h-5 ${isSpinning ? 'animate-spin' : ''}`} />
          <span>{isSpinning ? 'Spinning…' : selectedWinner ? 'Spin Again' : 'Spin the Wheel'}</span>
        </button>

        {selectedWinner && (
          <button
            type="button"
            onClick={() => {
              const nextDare = pickDare(selectedWinner);
              setCurrentDare(nextDare);
              if (isPromptLegendary(nextDare)) triggerLegendaryCardEffects(nextDare);
              else soundEffects.playCardFlip();
            }}
            className="px-6 py-4 rounded-2xl border border-white/15 bg-zinc-900 hover:bg-zinc-800 text-zinc-100 font-bold text-sm flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Another Dare</span>
          </button>
        )}
      </div>
    </div>
  );
};
