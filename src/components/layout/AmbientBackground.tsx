import React, { useEffect, useRef } from 'react';
import { useGameSettings } from '../../context/GameSettingsContext';
import { AmbientCurrents } from './AmbientCurrents';

interface Particle {
  x: number;
  y: number;
  radius: number;
  vx: number;
  vy: number;
  alpha: number;
  color: string;
}

export const AmbientBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const { playMode } = useGameSettings();
  const isOnline = playMode === 'online';

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number | undefined;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let particles: Particle[] = [];

    const colors = isOnline
      ? ['#06B6D4', '#3B82F6', '#8B5CF6', '#38BDF8']
      : ['#FF4DA6', '#A855F7', '#06B6D4'];

    const initCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isMobileDevice = width < 768;
      const maxParticles = isMobileDevice ? 20 : 32;
      const minParticles = isMobileDevice ? 14 : 18;
      const particleCount = Math.min(Math.max(Math.floor((width * height) / (isMobileDevice ? 22000 : 52000)), minParticles), maxParticles);
      particles = Array.from({ length: particleCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 2 + 0.8,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        alpha: Math.random() * 0.22 + 0.08,
        color: colors[Math.floor(Math.random() * colors.length)],
      }));
    };

    initCanvas();
    window.addEventListener('resize', initCanvas);

    let lastFrameTime = 0;

    const render = (time: number) => {
      if (document.hidden || mediaQuery.matches) return;
      // Throttle ambient particles to ~30fps to save GPU/battery without affecting smoothness
      if (lastFrameTime && time - lastFrameTime < 32) {
        animationFrameId = requestAnimationFrame(render);
        return;
      }
      const step = lastFrameTime ? Math.min((time - lastFrameTime) / (1000 / 60), 2.5) : 1;
      lastFrameTime = time;

      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.x += p.vx * step;
        p.y += p.vy * step;
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      animationFrameId = requestAnimationFrame(render);
    };

    const updateMotion = () => {
      if (animationFrameId !== undefined) cancelAnimationFrame(animationFrameId);
      lastFrameTime = 0;
      if (sceneRef.current) sceneRef.current.dataset.paused = String(document.hidden);
      if (mediaQuery.matches) ctx.clearRect(0, 0, width, height);
      else if (!document.hidden) animationFrameId = requestAnimationFrame(render);
    };

    document.addEventListener('visibilitychange', updateMotion);
    mediaQuery.addEventListener('change', updateMotion);
    updateMotion();

    return () => {
      if (animationFrameId !== undefined) cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', initCanvas);
      document.removeEventListener('visibilitychange', updateMotion);
      mediaQuery.removeEventListener('change', updateMotion);
    };
  }, [isOnline]);

  return (
    <div ref={sceneRef} aria-hidden="true" className="ambient-scene fixed inset-0 pointer-events-none -z-10 overflow-hidden bg-[#050505]">
      <div className={`absolute top-[-10%] left-[12%] sm:left-[20%] w-[340px] sm:w-[500px] h-[340px] sm:h-[500px] rounded-full blur-[80px] sm:blur-[110px] ambient-blob-1 transition-colors duration-700 ${
        isOnline ? 'bg-cyan-500/15' : 'bg-brand-pink/15'
      }`} />
      <div className={`absolute top-[35%] right-[-16%] sm:right-[-8%] w-[380px] sm:w-[560px] h-[380px] sm:h-[560px] rounded-full blur-[85px] sm:blur-[120px] ambient-blob-2 transition-colors duration-700 ${
        isOnline ? 'bg-blue-600/15' : 'bg-brand-violet/15'
      }`} />
      <div className="absolute bottom-[-10%] left-[-16%] sm:left-[-8%] w-[340px] sm:w-[520px] h-[340px] sm:h-[520px] rounded-full bg-cyan-500/12 blur-[80px] sm:blur-[120px] ambient-blob-3" />
      <AmbientCurrents online={isOnline} />
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full opacity-60 pointer-events-none" />
    </div>
  );
};
