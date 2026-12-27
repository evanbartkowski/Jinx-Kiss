import React from 'react';

export interface RoomAvatarDef {
  id: string;
  emoji: string;
  label: string;
  vibe: 'seductive' | 'funny' | 'chaotic' | 'unique';
  bg: string;
  ring: string;
}

/**
 * 18 bespoke party-room avatars mixing funny, chaotic, unique, and flirty/seductive vibes.
 * Each maps 1:1 to a legacy emoji string so existing rooms and tests remain 100% compatible.
 */
export const ROOM_AVATARS: RoomAvatarDef[] = [
  { id: 'lips', emoji: '💋', label: 'Velvet Kiss', vibe: 'seductive', bg: 'linear-gradient(135deg,#3b0722,#9d174d)', ring: '#FF4DA6' },
  { id: 'devil', emoji: '😈', label: 'After Dark', vibe: 'seductive', bg: 'linear-gradient(135deg,#2a0616,#b91c1c)', ring: '#F43F5E' },
  { id: 'fox', emoji: '🦊', label: 'Sly Fox', vibe: 'seductive', bg: 'linear-gradient(135deg,#431407,#c2410c)', ring: '#FB923C' },
  { id: 'cat', emoji: '😼', label: 'Midnight Cat', vibe: 'seductive', bg: 'linear-gradient(135deg,#1e1b4b,#581c87)', ring: '#C084FC' },
  { id: 'angel', emoji: '😇', label: 'Bad Angel', vibe: 'seductive', bg: 'linear-gradient(135deg,#1e293b,#4c1d95)', ring: '#FDE047' },
  { id: 'vamp', emoji: '🧛', label: 'Night Bite', vibe: 'seductive', bg: 'linear-gradient(135deg,#1a0a24,#7f1d1d)', ring: '#FB7185' },
  { id: 'chili', emoji: '🌶️', label: 'Pure Trouble', vibe: 'seductive', bg: 'linear-gradient(135deg,#450a0a,#ea580c)', ring: '#F97316' },
  { id: 'frog', emoji: '🐸', label: 'Sippin Tea', vibe: 'funny', bg: 'linear-gradient(135deg,#052e16,#15803d)', ring: '#4ADE80' },
  { id: 'raccoon', emoji: '🦝', label: 'Trash Panda', vibe: 'funny', bg: 'linear-gradient(135deg,#18181b,#3f3f46)', ring: '#38BDF8' },
  { id: 'alien', emoji: '👽', label: 'Tinfoil Bro', vibe: 'funny', bg: 'linear-gradient(135deg,#052e16,#0d9488)', ring: '#5EEAD4' },
  { id: 'ghost', emoji: '👻', label: 'Ghosted You', vibe: 'funny', bg: 'linear-gradient(135deg,#172554,#4338ca)', ring: '#A5B4FC' },
  { id: 'skull', emoji: '💀', label: 'Dead Inside', vibe: 'funny', bg: 'linear-gradient(135deg,#111827,#374151)', ring: '#F472B6' },
  { id: 'melt', emoji: '🫠', label: 'No Filter', vibe: 'funny', bg: 'linear-gradient(135deg,#451a03,#b45309)', ring: '#FBBF24' },
  { id: 'flame', emoji: '🔥', label: 'Hot Mess', vibe: 'chaotic', bg: 'linear-gradient(135deg,#4c0519,#c2410c)', ring: '#FB7185' },
  { id: 'clown', emoji: '🤡', label: 'Party Menace', vibe: 'chaotic', bg: 'linear-gradient(135deg,#3b0764,#be185d)', ring: '#22D3EE' },
  { id: 'unicorn', emoji: '🦄', label: 'Chaos Pony', vibe: 'unique', bg: 'linear-gradient(135deg,#4a044e,#0e7490)', ring: '#E879F9' },
  { id: 'bot', emoji: '🤖', label: 'Rizz Bot', vibe: 'unique', bg: 'linear-gradient(135deg,#083344,#1d4ed8)', ring: '#38BDF8' },
  { id: 'crown', emoji: '👑', label: 'Main Character', vibe: 'unique', bg: 'linear-gradient(135deg,#451a03,#7e22ce)', ring: '#FACC15' },
];

export const ROOM_AVATAR_BY_EMOJI: Record<string, RoomAvatarDef> = Object.fromEntries(
  ROOM_AVATARS.map((a) => [a.emoji, a])
);

const VIBE_STYLES: Record<RoomAvatarDef['vibe'], string> = {
  seductive: 'text-pink-300 bg-pink-500/20 border-pink-400/40',
  funny: 'text-emerald-300 bg-emerald-500/20 border-emerald-400/40',
  chaotic: 'text-amber-300 bg-amber-500/20 border-amber-400/40',
  unique: 'text-cyan-300 bg-cyan-500/20 border-cyan-400/40',
};

export function getVibeBadgeClass(vibe: RoomAvatarDef['vibe']): string {
  return VIBE_STYLES[vibe];
}

function renderAvatarArtwork(id: string): React.ReactNode {
  switch (id) {
    case 'lips':
      return (
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
          <circle cx="49" cy="17" r="2.2" fill="#FFF1F7" />
          <path d="M51 12L52 15L55 16L52 17L51 20L50 17L47 16L50 15Z" fill="#FDE047" />
          <path d="M12 33C17 24 26 22 32 28C38 22 47 24 52 33C46 37 38 35 32 34C26 35 18 37 12 33Z" fill="#FF3B8D" stroke="#FFE4F1" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M12 33C17 44 26 46 32 46C38 46 47 44 52 33C45 36.5 39 36 32 34.5C25 36 19 36.5 12 33Z" fill="#E11D63" stroke="#FFE4F1" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M21 39.5C26 41.8 36 42 42.5 39" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeOpacity="0.7" />
          <circle cx="44" cy="49" r="2.1" fill="#1F0914" />
        </svg>
      );

    case 'devil':
      return (
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
          <path d="M15 24C12 14 15 9 19 11C18 15 20 18 22 20" fill="#FB7185" stroke="#FFE4E6" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M49 24C52 14 49 9 45 11C46 15 44 18 42 20" fill="#FB7185" stroke="#FFE4E6" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="32" cy="35" r="18" fill="#E11D48" stroke="#FECDD3" strokeWidth="1.8" />
          <ellipse cx="23" cy="39" rx="3.4" ry="2" fill="#FF8DA1" opacity="0.65" />
          <ellipse cx="41" cy="39" rx="3.4" ry="2" fill="#FF8DA1" opacity="0.65" />
          <path d="M19 30L28 33M45 30L36 33" stroke="#1F0712" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M21 34C22.5 36.2 26 36.2 27.5 34.4" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M36.5 34.4C38 36.2 41.5 36.2 43 34" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M24 43.5C29 48.5 37 47.5 41 42" stroke="#1F0712" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );

    case 'fox':
      return (
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
          <path d="M13 30L15 11L27 21L13 30Z" fill="#FB923C" stroke="#FFF7ED" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M51 30L49 11L37 21L51 30Z" fill="#FB923C" stroke="#FFF7ED" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M16.5 23L17.5 14.5L23.5 19.8" fill="#1C1917" />
          <path d="M47.5 23L46.5 14.5L40.5 19.8" fill="#1C1917" />
          <path d="M11 33C11 23 20 19 32 19C44 19 53 23 53 33C53 43 42 49 32 53C22 49 11 43 11 33Z" fill="#F97316" stroke="#FFEDD5" strokeWidth="1.7" />
          <path d="M12.5 36C18 35 24 40 32 52C40 40 46 35 51.5 36C49 44 40 49.5 32 52.5C24 49.5 15 44 12.5 36Z" fill="#FFF7ED" />
          <path d="M20 31.5L27.5 34L20 35.5Z" fill="#1C1917" />
          <path d="M44 31.5L36.5 34L44 35.5Z" fill="#1C1917" />
          <circle cx="24.5" cy="33.8" r="1.4" fill="#FDE047" />
          <circle cx="39.5" cy="33.8" r="1.4" fill="#FDE047" />
          <path d="M29 44.5L32 47.5L35 44.5H29Z" fill="#1C1917" />
          <ellipse cx="20.5" cy="40" rx="2.8" ry="1.4" fill="#FF4DA6" opacity="0.45" />
          <ellipse cx="43.5" cy="40" rx="2.8" ry="1.4" fill="#FF4DA6" opacity="0.45" />
        </svg>
      );

    case 'cat':
      return (
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
          <path d="M14 29L16 11L28 21Z" fill="#1E1B4B" stroke="#C084FC" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M50 29L48 11L36 21Z" fill="#1E1B4B" stroke="#C084FC" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M18 23L19 15L24.5 20" fill="#F472B6" opacity="0.7" />
          <path d="M46 23L45 15L39.5 20" fill="#F472B6" opacity="0.7" />
          <circle cx="32" cy="35" r="18" fill="#1E1B4B" stroke="#C084FC" strokeWidth="1.9" />
          <path d="M18.5 32.5C21 29.5 26 29.5 28.5 33C26 35.8 21 35.8 18.5 32.5Z" fill="#22D3EE" />
          <path d="M35.5 33C38 29.5 43 29.5 45.5 32.5C43 35.8 38 35.8 35.5 33Z" fill="#22D3EE" />
          <ellipse cx="23.5" cy="32.6" rx="1.6" ry="3.1" fill="#09090B" />
          <ellipse cx="40.5" cy="32.6" rx="1.6" ry="3.1" fill="#09090B" />
          <path d="M29.5 40.5H34.5L32 43.2Z" fill="#F472B6" />
          <path d="M26 45.5C29.5 48 34.5 47 37.5 43.5" stroke="#F8FAFC" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M8 38H17M9 43H18M56 38H47M55 43H46" stroke="#A78BFA" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
          <circle cx="49" cy="41" r="2.6" stroke="#FACC15" strokeWidth="1.6" />
        </svg>
      );

    case 'angel':
      return (
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
          <path d="M14 39C6 33 7 24 14 25C10 30 12 36 16 40" fill="#E0E7FF" opacity="0.85" />
          <path d="M50 39C58 33 57 24 50 25C54 30 52 36 48 40" fill="#E0E7FF" opacity="0.85" />
          <ellipse cx="30" cy="14" rx="12" ry="3.8" transform="rotate(-12 30 14)" stroke="#FACC15" strokeWidth="2.8" />
          <circle cx="32" cy="37" r="16.5" fill="#FBCFE8" stroke="#FFFFFF" strokeWidth="1.8" />
          <ellipse cx="22.5" cy="40" rx="3.4" ry="2" fill="#FF4DA6" opacity="0.55" />
          <ellipse cx="41.5" cy="40" rx="3.4" ry="2" fill="#FF4DA6" opacity="0.55" />
          <circle cx="25.5" cy="34.5" r="2.5" fill="#1E1B4B" />
          <circle cx="26.4" cy="33.5" r="0.9" fill="#FFFFFF" />
          <path d="M36 34.5C37.5 32.2 41 32.2 42.5 34.5" stroke="#1E1B4B" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M25.5 43.2C29 47.4 35.5 47.2 38.5 42.5" stroke="#831843" strokeWidth="2.3" strokeLinecap="round" />
        </svg>
      );

    case 'vamp':
      return (
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
          <path d="M12 49L18 35H46L52 49L40 44L32 52L24 44L12 49Z" fill="#7F1D1D" stroke="#FCA5A5" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="32" cy="32" r="15.5" fill="#EDE9FE" stroke="#C4B5FD" strokeWidth="1.6" />
          <path d="M16 30C16 17 24 12 32 18C40 12 48 17 48 30C44 24 38 22 32 27C26 22 20 24 16 30Z" fill="#18181B" />
          <path d="M22 31.5H28M36 31.5C37.5 29.8 40.5 29.8 42 31.5" stroke="#18181B" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="25" cy="32.5" r="1.6" fill="#E11D48" />
          <circle cx="39" cy="32.5" r="1.6" fill="#E11D48" />
          <path d="M25.5 40C29 43 35 43 38.5 40" stroke="#18181B" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M28.2 40.7L29.6 45L31 41.3Z" fill="#FFFFFF" />
          <path d="M33 41.3L34.4 45L35.8 40.7Z" fill="#FFFFFF" />
          <circle cx="34.4" cy="45.8" r="1.1" fill="#E11D48" />
        </svg>
      );

    case 'chili':
      return (
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
          <path d="M35 16C36 10 41 8 44 10" stroke="#4ADE80" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M27 17C31 12 39 12 41 18C44 31 37 47 19 52C15 53 12 49 16 45C24 38 25 27 27 17Z" fill="#EF4444" stroke="#FECACA" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M23 41C28 35 30 27 31 20" stroke="#FCA5A5" strokeWidth="2.1" strokeLinecap="round" strokeOpacity="0.7" />
          <rect x="24" y="23.5" width="9" height="6" rx="2" fill="#09090B" stroke="#FACC15" strokeWidth="1.3" />
          <rect x="35" y="24.5" width="8.5" height="5.5" rx="2" fill="#09090B" stroke="#FACC15" strokeWidth="1.3" />
          <path d="M33 26H35" stroke="#FACC15" strokeWidth="1.5" />
          <path d="M27 36C31 38.5 36 37 38.5 34.5" stroke="#1C1917" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M47 19L50 15M50 25L54 23M13 24L10 21" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'frog':
      return (
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
          <circle cx="20" cy="21" r="7.5" fill="#4ADE80" stroke="#DCFCE7" strokeWidth="1.6" />
          <circle cx="44" cy="21" r="7.5" fill="#4ADE80" stroke="#DCFCE7" strokeWidth="1.6" />
          <ellipse cx="32" cy="34" rx="21" ry="15" fill="#22C55E" stroke="#DCFCE7" strokeWidth="1.6" />
          <path d="M14.5 21H25.5M38.5 21H49.5" stroke="#14532D" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="21.5" cy="22.8" r="2.6" fill="#09090B" />
          <circle cx="45.5" cy="22.8" r="2.6" fill="#09090B" />
          <ellipse cx="18" cy="35" rx="3.4" ry="2" fill="#FF4DA6" opacity="0.5" />
          <ellipse cx="46" cy="35" rx="3.4" ry="2" fill="#FF4DA6" opacity="0.5" />
          <path d="M22 39C28 41.5 36 41.5 42 39" stroke="#14532D" strokeWidth="2.3" strokeLinecap="round" />
          <rect x="34" y="42" width="14" height="14" rx="3" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="1.6" />
          <path d="M40 42L43 32L49 30" stroke="#FF4DA6" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'raccoon':
      return (
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
          <path d="M13 26L14 11L26 20Z" fill="#71717A" stroke="#E4E4E7" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M51 26L50 11L38 20Z" fill="#71717A" stroke="#E4E4E7" strokeWidth="1.5" strokeLinejoin="round" />
          <ellipse cx="32" cy="33" rx="20" ry="15.5" fill="#A1A1AA" stroke="#F4F4F5" strokeWidth="1.6" />
          <path d="M15 30C19 25 28 27 32 32C36 27 45 25 49 30C47 38 38 38 32 34.5C26 38 17 38 15 30Z" fill="#18181B" />
          <circle cx="23.5" cy="31.5" r="3" fill="#FFFFFF" />
          <circle cx="40.5" cy="31.5" r="3" fill="#FFFFFF" />
          <circle cx="24.2" cy="31.8" r="1.4" fill="#09090B" />
          <circle cx="39.8" cy="31.8" r="1.4" fill="#09090B" />
          <ellipse cx="32" cy="39.5" rx="4" ry="2.5" fill="#18181B" />
          <path d="M24 44.5C29 48 35 48 40 44.5" stroke="#18181B" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M36 53L46 42L53 50L36 53Z" fill="#FACC15" stroke="#92400E" strokeWidth="1.3" strokeLinejoin="round" />
          <circle cx="44" cy="48.5" r="1.8" fill="#EF4444" />
        </svg>
      );

    case 'alien':
      return (
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
          <path d="M17 33C17 21 24 18 32 18C40 18 47 21 47 33C47 45 38 54 32 54C26 54 17 45 17 33Z" fill="#4ADE80" stroke="#CCFBF1" strokeWidth="1.6" />
          <path d="M19 25L32 7L45 25L39 22L32 25L25 22L19 25Z" fill="#CBD5E1" stroke="#FFFFFF" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M26 20L32 11M37 21L32 11" stroke="#64748B" strokeWidth="1.1" />
          <ellipse cx="25" cy="34" rx="5.5" ry="4" transform="rotate(14 25 34)" fill="#09090B" stroke="#5EEAD4" strokeWidth="1.2" />
          <ellipse cx="39" cy="34" rx="5.5" ry="4" transform="rotate(-14 39 34)" fill="#09090B" stroke="#5EEAD4" strokeWidth="1.2" />
          <circle cx="24" cy="33" r="1.4" fill="#A7F3D0" />
          <circle cx="38" cy="33" r="1.4" fill="#A7F3D0" />
          <path d="M26 45.5C30 47.2 34.5 46.2 37.5 44" stroke="#064E3B" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'ghost':
      return (
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
          <path d="M16 48V28C16 17 23 11 32 11C41 11 48 17 48 28V48L42 44L37 49L32 44L27 49L22 44L16 48Z" fill="#E0E7FF" stroke="#FFFFFF" strokeWidth="1.7" strokeLinejoin="round" />
          <rect x="19" y="25" width="11" height="6.5" rx="2.5" fill="#0F172A" />
          <rect x="34" y="25" width="11" height="6.5" rx="2.5" fill="#0F172A" />
          <path d="M30 28H34" stroke="#0F172A" strokeWidth="2" />
          <path d="M21 26.8L25 26.8" stroke="#60A5FA" strokeWidth="1.4" strokeLinecap="round" />
          <ellipse cx="20.5" cy="35.5" rx="2.8" ry="1.6" fill="#FF4DA6" opacity="0.55" />
          <ellipse cx="43.5" cy="35.5" rx="2.8" ry="1.6" fill="#FF4DA6" opacity="0.55" />
          <path d="M28.5 36.5C30 39 34 39 35.5 36.5" stroke="#1E1B4B" strokeWidth="2" strokeLinecap="round" />
          <path d="M44 13L47.2 16L52.5 10.5" stroke="#38BDF8" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'skull':
      return (
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
          <path d="M21 15L23 8L28 12L33 7L36 14Z" fill="#FACC15" stroke="#FEF9C3" strokeWidth="1.1" strokeLinejoin="round" />
          <path d="M16 31C16 20 23 14 32 14C41 14 48 20 48 31C48 37 45 41 41 43V49C41 51 39.5 52.5 37.5 52.5H26.5C24.5 52.5 23 51 23 49V43C19 41 16 37 16 31Z" fill="#F4F4F5" stroke="#FFFFFF" strokeWidth="1.7" />
          <path d="M20 29C20 25 26 24.5 28 29C28 33 20 35 20 29Z" fill="#EC4899" stroke="#18181B" strokeWidth="1.5" />
          <path d="M44 29C44 25 38 24.5 36 29C36 33 44 35 44 29Z" fill="#EC4899" stroke="#18181B" strokeWidth="1.5" />
          <path d="M28 28.5H36" stroke="#18181B" strokeWidth="1.8" />
          <path d="M32 35L29.5 39.5H34.5L32 35Z" fill="#18181B" />
          <path d="M27.5 44V52M32 44V52M36.5 44V52" stroke="#18181B" strokeWidth="1.6" strokeLinecap="round" />
          <rect x="32.5" y="45" width="3.5" height="5.5" rx="0.6" fill="#FACC15" />
        </svg>
      );

    case 'melt':
      return (
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
          <path d="M13 33C13 21.5 21.5 13 32 13C42.5 13 51 21.5 51 33C51 42 48 48 44 48C42 48 41 44 38.5 44C36 44 36 53 32 53C28 53 27.5 45.5 25 45.5C22.5 45.5 21.5 50 18.5 50C15 50 13 42 13 33Z" fill="#FBBF24" stroke="#FEF3C7" strokeWidth="1.7" />
          <circle cx="24" cy="28" r="4" fill="#FFFBEB" stroke="#78350F" strokeWidth="1.5" />
          <circle cx="40" cy="30" r="3.4" fill="#FFFBEB" stroke="#78350F" strokeWidth="1.5" />
          <circle cx="24.5" cy="28.5" r="1.7" fill="#78350F" />
          <circle cx="39.5" cy="30.5" r="1.5" fill="#78350F" />
          <ellipse cx="18.5" cy="35.5" rx="3" ry="1.6" fill="#FB7185" opacity="0.65" />
          <ellipse cx="45.5" cy="36.5" rx="3" ry="1.6" fill="#FB7185" opacity="0.65" />
          <path d="M21 38C25 42 29 36.5 32 40C35 43.5 39 39 43 40.5" stroke="#78350F" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'flame':
      return (
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
          <path d="M33 8C37 19 49 24 49 38C49 48 41.5 55 32 55C22.5 55 15 48 15 38C15 31 19 25 22 21C22 26 24.5 28.5 26.5 29C25 19 29 12 33 8Z" fill="#F97316" stroke="#FFEDD5" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M32 27C35 32 40 35 40 41.5C40 46.5 36.5 50 32 50C27.5 50 24 46.5 24 41.5C24 36.5 28 33 32 27Z" fill="#FDE047" />
          <path d="M18 33L29 31L27 39L18 38Z" transform="rotate(-7 24 35)" fill="#09090B" stroke="#F472B6" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M33 31L46 33L44 39L34 39Z" transform="rotate(-7 39 35)" fill="#09090B" stroke="#F472B6" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M28 34H34" stroke="#F472B6" strokeWidth="1.8" />
          <path d="M26 44C30 47.5 35 47 38 43.5" stroke="#7C2D12" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );

    case 'clown':
      return (
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
          <circle cx="15" cy="28" r="8" fill="#22D3EE" opacity="0.9" />
          <circle cx="49" cy="28" r="8" fill="#FF4DA6" opacity="0.9" />
          <path d="M20 49L25 44L32 50L39 44L44 49L38 54L32 52L26 54L20 49Z" fill="#FDE047" stroke="#FEF9C3" strokeWidth="1.2" />
          <circle cx="32" cy="31" r="16.5" fill="#FDF2F8" stroke="#FFFFFF" strokeWidth="1.6" />
          <path d="M24 23L25.2 26.2L28.5 27.3L25.2 28.4L24 31.6L22.8 28.4L19.5 27.3L22.8 26.2Z" fill="#A855F7" />
          <path d="M39.5 24.5C41 22.8 43.8 23.8 43.8 26C43.8 28.3 39.5 31 39.5 31C39.5 31 35.2 28.3 35.2 26C35.2 23.8 38 22.8 39.5 24.5Z" fill="#FF4DA6" />
          <circle cx="32" cy="34.5" r="4.2" fill="#EF4444" stroke="#FEE2E2" strokeWidth="1.2" />
          <path d="M22.5 40.5C27 45 37 45 41.5 40.5" stroke="#BE185D" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'unicorn':
      return (
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
          <path d="M28 24L33 6L38 24Z" fill="#FACC15" stroke="#FEF9C3" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M16 25C18 17 25 14 31 19L23 30Z" fill="#F472B6" />
          <path d="M14 38C12 29 19 20 27 22C19 28 20 39 14 38Z" fill="#22D3EE" />
          <ellipse cx="34" cy="36" rx="16" ry="15" fill="#F5F3FF" stroke="#E879F9" strokeWidth="1.7" />
          <path d="M24 33L31 34.5" stroke="#581C87" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M38 34.5L45 33" stroke="#581C87" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="28" cy="36" r="1.8" fill="#A855F7" />
          <circle cx="41" cy="36" r="1.8" fill="#A855F7" />
          <ellipse cx="26" cy="41.5" rx="3" ry="1.8" fill="#FF4DA6" opacity="0.5" />
          <ellipse cx="43" cy="41.5" rx="3" ry="1.8" fill="#FF4DA6" opacity="0.5" />
          <path d="M30 44.5C33.5 47 37.5 46.2 40 43.5" stroke="#7E22CE" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );

    case 'bot':
      return (
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
          <path d="M32 10V18" stroke="#38BDF8" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="32" cy="8.5" r="3.2" fill="#FF4DA6" stroke="#FFE4F1" strokeWidth="1.3" />
          <rect x="11" y="29" width="5" height="12" rx="2.5" fill="#38BDF8" />
          <rect x="48" y="29" width="5" height="12" rx="2.5" fill="#38BDF8" />
          <rect x="15" y="18" width="34" height="32" rx="9" fill="#0F172A" stroke="#38BDF8" strokeWidth="2" />
          <rect x="19" y="23" width="26" height="22" rx="5" fill="#082F49" />
          <path d="M25.5 31.5C26.5 29.8 29 30.6 29 32.5C29 34.4 25.5 36.6 25.5 36.6C25.5 36.6 22 34.4 22 32.5C22 30.6 24.5 29.8 25.5 31.5Z" fill="#FF4DA6" />
          <path d="M38.5 31.5C39.5 29.8 42 30.6 42 32.5C42 34.4 38.5 36.6 38.5 36.6C38.5 36.6 35 34.4 35 32.5C35 30.6 37.5 29.8 38.5 31.5Z" fill="#FF4DA6" />
          <path d="M26 40.5H38" stroke="#22D3EE" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="53" cy="21" r="2.2" fill="#FBCFE8" opacity="0.7" />
          <circle cx="10" cy="22" r="1.8" fill="#FBCFE8" opacity="0.6" />
        </svg>
      );

    case 'crown':
    default:
      return (
        <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
          <path d="M12 24L18 11L27 20L32 8L37 20L46 11L52 24H12Z" fill="#FACC15" stroke="#FEF9C3" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="32" cy="40" r="15.5" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="1.6" />
          <path d="M17 36H30L28 43.5H19L17 36Z" fill="#09090B" stroke="#22D3EE" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M34 36H47L45 43.5H36L34 36Z" fill="#09090B" stroke="#FF4DA6" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M30 38.5H34" stroke="#FEF9C3" strokeWidth="1.8" />
          <path d="M25 48C29 51.5 35 51.5 39 48" stroke="#78350F" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M51 14L52.2 17L55 18.2L52.2 19.4L51 22.4L49.8 19.4L47 18.2L49.8 17Z" fill="#FFFFFF" />
        </svg>
      );
  }
}

interface RoomAvatarProps {
  avatar?: string;
  color?: string;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<RoomAvatarProps['size']>, string> = {
  xs: 'w-6 h-6 text-xs',
  sm: 'w-8 h-8 text-sm',
  md: 'w-10 h-10 text-lg',
  lg: 'w-14 h-14 text-2xl',
  xl: 'w-16 h-16 sm:w-20 sm:h-20 text-3xl',
};

/**
 * Renders the upgraded illustrated SVG room avatar, falling back cleanly
 * for legacy emoji strings or player initials.
 */
export const RoomAvatar: React.FC<RoomAvatarProps> = ({
  avatar,
  color,
  name,
  size = 'md',
  className = '',
}) => {
  const def = avatar ? ROOM_AVATAR_BY_EMOJI[avatar] : undefined;
  const sizeClass = SIZE_CLASSES[size];

  if (def) {
    return (
      <span
        className={`relative inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 select-none ${sizeClass} ${className}`}
        style={{
          background: def.bg,
          boxShadow: `0 0 0 2px ${def.ring}aa, 0 4px 16px -4px ${def.ring}88`,
        }}
        title={def.label}
      >
        {renderAvatarArtwork(def.id)}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full shrink-0 font-bold text-white shadow-md select-none ${sizeClass} ${className}`}
      style={{ backgroundColor: color || '#EC4899' }}
    >
      {avatar || (name ? name.charAt(0).toUpperCase() : '?')}
    </span>
  );
};
