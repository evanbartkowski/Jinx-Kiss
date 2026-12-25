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
      const maxParticles = isMobileDevice ? 10 : 32;
      const particleCount = Math.min(Math.floor((width * height) / (isMobileDevice ? 90000 : 52000)), maxParticles);
      particles = Array.from({ length: particleCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * (isMobileDevice ? 1.4 : 2) + 0.8,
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
      <div
        className="absolute top-[-14%] left-[14%] w-[360px] sm:w-[680px] h-[360px] sm:h-[680px] rounded-full ambient-blob-1 transition-opacity duration-700"
        style={{
          background: isOnline
            ? 'radial-gradient(circle, rgba(6,182,212,0.16) 0%, rgba(6,182,212,0) 70%)'
            : 'radial-gradient(circle, rgba(255,77,166,0.15) 0%, rgba(255,77,166,0) 70%)',
        }}
      />
      <div
        className="absolute top-[30%] right-[-10%] w-[380px] sm:w-[740px] h-[380px] sm:h-[740px] rounded-full ambient-blob-2 transition-opacity duration-700"
        style={{
          background: isOnline
            ? 'radial-gradient(circle, rgba(37,99,235,0.16) 0%, rgba(37,99,235,0) 70%)'
            : 'radial-gradient(circle, rgba(168,85,247,0.16) 0%, rgba(168,85,247,0) 70%)',
        }}
      />
      <div
        className="absolute bottom-[-14%] left-[-10%] w-[360px] sm:w-[680px] h-[360px] sm:h-[680px] rounded-full ambient-blob-3"
        style={{
          background: 'radial-gradient(circle, rgba(6,182,212,0.13) 0%, rgba(6,182,212,0) 70%)',
        }}
      />
      <AmbientCurrents online={isOnline} />
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full opacity-55 pointer-events-none" />
    </div>
  );
};
