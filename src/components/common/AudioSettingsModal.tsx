import React, { useState } from 'react';
import { soundEffects, AudioSettings } from '../../utils/audio';
import { Volume2, VolumeX, Music, Play, Square } from 'lucide-react';
import { Modal } from './Modal';

interface AudioSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AudioSettingsModal: React.FC<AudioSettingsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() =>
    soundEffects.getSettings()
  );
  const [musicPlaying, setMusicPlaying] = useState<boolean>(() =>
    soundEffects.isMusicPlaying()
  );

  const handleMasterChange = (val: number) => {
    soundEffects.setMasterVolume(val);
    setAudioSettings(soundEffects.getSettings());
  };

  const handleSfxChange = (val: number) => {
    soundEffects.setSfxVolume(val);
    setAudioSettings(soundEffects.getSettings());
  };

  const handleMusicChange = (val: number) => {
    soundEffects.setMusicVolume(val);
    setAudioSettings(soundEffects.getSettings());
  };

  const handleToggleMute = () => {
    soundEffects.toggleMute();
    setAudioSettings(soundEffects.getSettings());
  };

  const handleToggleMusic = () => {
    soundEffects.playClick();
    soundEffects.toggleMusic();
    setAudioSettings(soundEffects.getSettings());
    setMusicPlaying(soundEffects.isMusicPlaying());
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Audio & Music"
      description="Tune sound effects and ambient synthwave."
      maxWidthClass="max-w-sm"
      borderClass="border-brand-violet/40"
    >
      {/* Master Mute Toggle */}
      <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.04] border border-white/10 mb-4">
        <div className="flex items-center gap-2.5">
          {audioSettings.isMuted ? (
            <VolumeX className="w-5 h-5 text-rose-400" />
          ) : (
            <Volume2 className="w-5 h-5 text-brand-pink" />
          )}
          <span className="text-xs font-bold text-white uppercase tracking-wider">
            {audioSettings.isMuted ? 'All Audio Muted' : 'Audio Enabled'}
          </span>
        </div>

        <button
          type="button"
          onClick={handleToggleMute}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            audioSettings.isMuted
              ? 'bg-rose-500/20 text-rose-200 border border-rose-500/40'
              : 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/40'
          }`}
        >
          {audioSettings.isMuted ? 'Unmute' : 'Mute'}
        </button>
      </div>

      {/* Ambient Music Player */}
      <div className="p-4 rounded-2xl bg-violet-950/35 border border-violet-500/30 mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Music className={`w-5 h-5 shrink-0 ${musicPlaying ? 'text-brand-pink animate-pulse' : 'text-zinc-400'}`} />
          <div className="min-w-0">
            <span className="text-xs font-bold text-white block">Ambient Chillwave</span>
            <span className="text-[11px] text-zinc-300 block truncate">
              {musicPlaying ? 'Playing procedurally' : 'Optional background music'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleMusic}
          className="px-4 py-2 rounded-xl bg-brand-pink hover:bg-pink-500 text-white font-bold text-xs shadow-neon-pink flex items-center gap-1.5 transition-all active:scale-95 shrink-0"
        >
          {musicPlaying ? (
            <>
              <Square className="w-3.5 h-3.5 fill-white" />
              <span>Stop</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>Play</span>
            </>
          )}
        </button>
      </div>

      {/* Sliders */}
      <div className="space-y-4">
        <label className="block space-y-1.5">
          <div className="flex justify-between text-xs font-semibold text-zinc-200">
            <span>Master Volume</span>
            <span className="tabular-nums text-white">{Math.round(audioSettings.masterVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={audioSettings.masterVolume}
            onChange={(e) => handleMasterChange(parseFloat(e.target.value))}
            className="w-full accent-brand-pink cursor-pointer"
          />
        </label>

        <label className="block space-y-1.5">
          <div className="flex justify-between text-xs font-semibold text-zinc-200">
            <span>Sound Effects</span>
            <span className="tabular-nums text-white">{Math.round(audioSettings.sfxVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={audioSettings.sfxVolume}
            onChange={(e) => handleSfxChange(parseFloat(e.target.value))}
            className="w-full accent-brand-violet cursor-pointer"
          />
        </label>

        <label className="block space-y-1.5">
          <div className="flex justify-between text-xs font-semibold text-zinc-200">
            <span>Ambient Music</span>
            <span className="tabular-nums text-white">{Math.round(audioSettings.musicVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={audioSettings.musicVolume}
            onChange={(e) => handleMusicChange(parseFloat(e.target.value))}
            className="w-full accent-cyan-400 cursor-pointer"
          />
        </label>
      </div>
    </Modal>
  );
};
