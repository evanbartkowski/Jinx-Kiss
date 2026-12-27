import React from 'react';
import { GameId } from '../../types/game';

interface GameIconProps {
  gameId: GameId;
  color: string;
  className?: string;
}

/**
 * Bespoke multi-layered neon SVG icons for each JinxKiss game mode.
 * Designed to keep the crisp glowing arcade vector aesthetic while giving
 * every game card its own unmistakable silhouette (including Hot Seat).
 */
export const GameIcon: React.FC<GameIconProps> = ({ gameId, color, className = 'w-6 h-6 sm:w-9 sm:h-9' }) => {
  const glowStyle = { filter: `drop-shadow(0 0 6px ${color}99)` };

  switch (gameId) {
    case 'truth-or-dare':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} style={glowStyle} aria-hidden="true">
          <path
            d="M18.6 4.2C20.2 9.4 27 12.6 27 20.6C27 26.2 22.9 30.8 18 30.8C13.1 30.8 9 26.2 9 20.6C9 17.1 10.6 14 12.6 12C12.4 14.3 13.7 15.8 15 16.2C14.1 11.4 16.4 7.1 18.6 4.2Z"
            fill={color}
            fillOpacity="0.24"
            stroke={color}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M18 16.8C19.2 19.6 22.2 21.1 22.2 24.4C22.2 27.1 20.3 29.1 18 29.1C15.7 29.1 13.8 27.1 13.8 24.4C13.8 21.9 15.8 20.1 18 16.8Z"
            fill="#FFE4F1"
            fillOpacity="0.32"
            stroke="#FFF1F7"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M27.8 9.2L29.2 6.8M29.6 13.2L31.4 12.4M7.2 10.2L5.6 8.6" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'never-have-i-ever':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} style={glowStyle} aria-hidden="true">
          <path
            d="M12.5 17.5V9.5C12.5 8.1 13.6 7 15 7C16.4 7 17.5 8.1 17.5 9.5V16M17.5 15V7.5C17.5 6.1 18.6 5 20 5C21.4 5 22.5 6.1 22.5 7.5V16M22.5 15.5V9.5C22.5 8.1 23.6 7 25 7C26.4 7 27.5 8.1 27.5 9.5V21C27.5 26.8 23.2 31 17.8 31C13.5 31 10.5 28.5 8.3 24.1L5.8 19.3C5.2 18.1 5.6 16.6 6.8 16C8 15.4 9.5 15.9 10.1 17.1L12.5 21V17.5Z"
            fill={color}
            fillOpacity="0.22"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="15" cy="9.4" r="1.2" fill="#F5E8FF" />
          <circle cx="20" cy="7.4" r="1.2" fill="#F5E8FF" />
          <circle cx="25" cy="9.4" r="1.2" fill="#F5E8FF" />
          <path d="M29.6 5.4L30.2 7.2L32 7.8L30.2 8.4L29.6 10.2L29 8.4L27.2 7.8L29 7.2L29.6 5.4Z" fill="#F3E8FF" />
        </svg>
      );

    case 'would-you-rather':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} style={glowStyle} aria-hidden="true">
          <path d="M18 30V18.5" stroke={color} strokeWidth="2.3" strokeLinecap="round" />
          <path d="M18 18.5L8.2 9.4M18 18.5L27.8 9.4" stroke={color} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M8.2 16V9.4H14.8" stroke="#E0F7FA" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M27.8 16V9.4H21.2" stroke={color} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M18 14L22.2 18.5L18 23L13.8 18.5L18 14Z" fill={color} fillOpacity="0.34" stroke="#E0F7FA" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="18" cy="18.5" r="1.6" fill="#FFFFFF" />
          <path d="M5 24H10.5M25.5 24H31" stroke={color} strokeWidth="1.6" strokeOpacity="0.6" strokeLinecap="round" />
        </svg>
      );

    case 'hot-takes':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} style={glowStyle} aria-hidden="true">
          <path
            d="M7.5 10.5C7.5 8 9.5 6 12 6H24C26.5 6 28.5 8 28.5 10.5V20.5C28.5 23 26.5 25 24 25H16.5L10.5 30.2V25H12C9.5 25 7.5 23 7.5 20.5V10.5Z"
            fill={color}
            fillOpacity="0.2"
            stroke={color}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M19.8 9.6L13.5 16.8H18.1L16.2 22.4L22.5 15.2H17.9L19.8 9.6Z"
            fill="#FFEDD5"
            fillOpacity="0.45"
            stroke="#FFF7ED"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M31.5 9.5L33 8M32 14.5H33.8M3.2 14H4.8M4.5 9L3 7.5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'dare-roulette':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} style={glowStyle} aria-hidden="true">
          <circle cx="18" cy="19.5" r="11.5" fill={color} fillOpacity="0.18" stroke={color} strokeWidth="2.1" />
          <circle cx="18" cy="19.5" r="7.5" stroke={color} strokeWidth="1.3" strokeOpacity="0.65" strokeDasharray="3 2.5" />
          <path d="M18 8V31M6.5 19.5H29.5M9.9 11.4L26.1 27.6M26.1 11.4L9.9 27.6" stroke={color} strokeWidth="1.5" strokeOpacity="0.7" strokeLinecap="round" />
          <circle cx="18" cy="19.5" r="3.2" fill="#FEE2E2" fillOpacity="0.35" stroke="#FFFFFF" strokeWidth="1.6" />
          <path d="M18 9.2L15 3.6H21L18 9.2Z" fill="#FCA5A5" stroke="#FFFFFF" strokeWidth="1.3" strokeLinejoin="round" />
        </svg>
      );

    case 'truth-or-sip':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} style={glowStyle} aria-hidden="true">
          <path
            d="M8.5 9.5H27.5L18 20.5L8.5 9.5Z"
            fill={color}
            fillOpacity="0.22"
            stroke={color}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M11.8 13.3H24.2" stroke="#FEF3C7" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M18 20.5V29.2M12.5 29.5H23.5" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M21 15L26.8 6.8" stroke="#FFFBEB" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="24.2" cy="10.4" r="2.2" fill="#FDE68A" stroke={color} strokeWidth="1.3" />
          <circle cx="14.5" cy="6.2" r="1.1" fill="#FEF3C7" />
          <circle cx="17.8" cy="4.4" r="0.9" fill={color} />
        </svg>
      );

    case 'point-and-drink':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} style={glowStyle} aria-hidden="true">
          <circle cx="18" cy="18" r="10.5" fill={color} fillOpacity="0.16" stroke={color} strokeWidth="2" />
          <circle cx="18" cy="18" r="5.5" stroke="#FCE7F3" strokeWidth="1.5" strokeDasharray="3.2 2.4" />
          <path d="M18 4V9.5M18 26.5V32M4 18H9.5M26.5 18H32" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="18" cy="18" r="2.3" fill="#FFF1F2" stroke={color} strokeWidth="1.2" />
          <path d="M9.2 6.8H6.8V9.2M26.8 6.8H29.2V9.2M9.2 29.2H6.8V26.8M26.8 29.2H29.2V26.8" stroke="#FBCFE8" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
        </svg>
      );

    case 'most-likely-to':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} style={glowStyle} aria-hidden="true">
          <path d="M13.5 10.6L14.5 6L18 8.7L21.5 6L22.5 10.6H13.5Z" fill="#FDE047" fillOpacity="0.85" stroke="#FEF9C3" strokeWidth="1" strokeLinejoin="round" />
          <circle cx="18" cy="15.8" r="3.7" fill={color} fillOpacity="0.28" stroke="#FFE4E6" strokeWidth="1.8" />
          <path d="M11.6 29C11.6 24.4 14.5 21.8 18 21.8C21.5 21.8 24.4 24.4 24.4 29" fill={color} fillOpacity="0.26" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <circle cx="8.8" cy="18.2" r="2.6" fill={color} fillOpacity="0.18" stroke={color} strokeWidth="1.6" />
          <path d="M4.5 28.5C4.5 25.1 6.4 23.2 8.8 23.2C9.8 23.2 10.6 23.5 11.3 24" stroke={color} strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="27.2" cy="18.2" r="2.6" fill={color} fillOpacity="0.18" stroke={color} strokeWidth="1.6" />
          <path d="M31.5 28.5C31.5 25.1 29.6 23.2 27.2 23.2C26.2 23.2 25.4 23.5 24.7 24" stroke={color} strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );

    case 'confessions':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} style={glowStyle} aria-hidden="true">
          <path
            d="M4.8 15.2C6.5 11.6 10.8 11.4 14.4 13.8C16.1 14.9 17.2 15.5 18 15.5C18.8 15.5 19.9 14.9 21.6 13.8C25.2 11.4 29.5 11.6 31.2 15.2C32.4 17.8 30.8 22.8 26.2 23.8C22.8 24.6 20.1 22.6 18 20.5C15.9 22.6 13.2 24.6 9.8 23.8C5.2 22.8 3.6 17.8 4.8 15.2Z"
            fill={color}
            fillOpacity="0.24"
            stroke={color}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <ellipse cx="11.6" cy="18" rx="3.1" ry="1.8" fill="#0A0614" stroke="#EDE9FE" strokeWidth="1.4" />
          <ellipse cx="24.4" cy="18" rx="3.1" ry="1.8" fill="#0A0614" stroke="#EDE9FE" strokeWidth="1.4" />
          <circle cx="11.6" cy="18" r="0.85" fill="#DDD6FE" />
          <circle cx="24.4" cy="18" r="0.85" fill="#DDD6FE" />
          <path d="M13 28H23M15.5 31H20.5" stroke={color} strokeWidth="1.7" strokeOpacity="0.7" strokeLinecap="round" />
        </svg>
      );

    case 'hot-seat':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} style={glowStyle} aria-hidden="true">
          <path d="M13.5 5H22.5L29 22H7L13.5 5Z" fill={color} fillOpacity="0.14" stroke={color} strokeWidth="1.2" strokeOpacity="0.45" />
          <rect x="13" y="4.5" width="10" height="3.2" rx="1.6" fill="#FFE4E6" stroke={color} strokeWidth="1.4" />
          <path d="M11 22.5H25C25.8 22.5 26.5 23.2 26.5 24C26.5 24.8 25.8 25.5 25 25.5H11C10.2 25.5 9.5 24.8 9.5 24C9.5 23.2 10.2 22.5 11 22.5Z" fill={color} fillOpacity="0.35" stroke={color} strokeWidth="1.9" />
          <path d="M12.5 25.5L10.5 31.5M23.5 25.5L25.5 31.5M18 25.5V30.8" stroke={color} strokeWidth="2" strokeLinecap="round" />
          <path d="M14.2 19.2C13.2 17.5 15.2 16 14.2 14.2M18 18.8C17 17.1 19 15.4 18 13.5M21.8 19.2C20.8 17.5 22.8 16 21.8 14.2" stroke="#FFE4E6" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );

    case 'chaos-mix':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} style={{ filter: 'drop-shadow(0 0 7px rgba(236,72,153,0.65))' }} aria-hidden="true">
          <defs>
            <linearGradient id="jk-chaos-grad" x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FF4DA6" />
              <stop offset="38%" stopColor="#C084FC" />
              <stop offset="72%" stopColor="#22D3EE" />
              <stop offset="100%" stopColor="#FBBF24" />
            </linearGradient>
          </defs>
          <path d="M5 12H10.5L24.5 24H30" stroke="url(#jk-chaos-grad)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M5 24H10.5L24.5 12H30" stroke="url(#jk-chaos-grad)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M26.5 8.5L30.5 12L26.5 15.5" stroke="#22D3EE" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M26.5 20.5L30.5 24L26.5 27.5" stroke="#FBBF24" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M18 4L19.4 7.6L23 9L19.4 10.4L18 14L16.6 10.4L13 9L16.6 7.6L18 4Z" fill="#FFF1F7" opacity="0.92" />
          <circle cx="18" cy="27.5" r="2" fill="#22D3EE" opacity="0.9" />
        </svg>
      );

    case 'red-flag-green-flag':
    default:
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} style={glowStyle} aria-hidden="true">
          <path d="M10 30V7M10 7.5C15 6 19 9.2 26 7.5V17.5C19 19.2 15 16 10 17.5Z" fill={color} fillOpacity="0.28" stroke={color} strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round" />
          <path d="M10 11.5C15 10.2 19 13 24.5 11.6" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
  }
};

/**
 * Crisp contoured waving pennant flag used inside the split Red Flag / Green Flag card.
 */
export const NeonFlagIcon: React.FC<{ color: string; flip?: boolean; className?: string }> = ({
  color,
  flip = false,
  className = 'w-4 h-4 sm:w-5 sm:h-5',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={className}
    style={{
      filter: `drop-shadow(0 0 5px ${color}aa)`,
      transform: flip ? 'scaleX(-1)' : undefined,
    }}
    aria-hidden="true"
  >
    <path d="M5 21V4" stroke="#F8FAFC" strokeWidth="2" strokeLinecap="round" />
    <path
      d="M5 5.2C9.2 3.8 13.5 6.8 19.2 5.2V13.8C13.5 15.4 9.2 12.4 5 13.8Z"
      fill={color}
      fillOpacity="0.45"
      stroke={color}
      strokeWidth="1.9"
      strokeLinejoin="round"
    />
    <path d="M5.6 8.4C9.4 7.4 13.2 9.8 17.6 8.8" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="1.1" strokeLinecap="round" />
  </svg>
);
