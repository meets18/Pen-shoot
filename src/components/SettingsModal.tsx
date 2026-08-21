import React from 'react';
import { GameSettings, Difficulty } from '../types';
import { Settings as SettingsIcon, Volume2, VolumeX, Shield, Video, X, Check } from 'lucide-react';
import { sound } from '../utils/audio';

interface SettingsModalProps {
  settings: GameSettings;
  onUpdateSettings: (newSettings: GameSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdateSettings,
  onClose
}) => {
  const difficulties: { id: Difficulty; label: string; desc: string; color: string }[] = [
    { id: 'easy', label: 'EASY', desc: 'Slow goalkeeper reaction', color: 'border-emerald-500 text-emerald-400' },
    { id: 'normal', label: 'NORMAL', desc: 'Balanced realistic timing', color: 'border-sky-500 text-sky-400' },
    { id: 'hard', label: 'HARD', desc: 'Fast reflex goalkeeper', color: 'border-amber-500 text-amber-400' },
    { id: 'world_class', label: 'WORLD CLASS', desc: 'Elite prediction & reach', color: 'border-rose-500 text-rose-400' },
  ];

  const update = (partial: Partial<GameSettings>) => {
    const updated = { ...settings, ...partial };
    onUpdateSettings(updated);
    sound.setSettings(updated.soundEnabled, updated.sfxVolume, updated.crowdVolume);
  };

  return (
    <div 
      id="settings-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div 
        id="settings-modal-card"
        className="w-full max-w-xl bg-slate-950/95 border border-white/20 rounded-3xl p-6 md:p-8 shadow-2xl flex flex-col gap-6 text-white max-h-[90vh] overflow-y-auto backdrop-blur-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400">
              <SettingsIcon size={24} />
            </div>
            <div>
              <h2 className="font-display text-3xl font-bold tracking-wide glow-text">SETTINGS</h2>
              <p className="text-xs text-white/60 font-tech">Audio, difficulty & visual options</p>
            </div>
          </div>
          <button
            id="close-settings-btn"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Difficulty Selection */}
        <div className="flex flex-col gap-2.5">
          <label className="text-xs font-tech font-bold text-white/80 flex items-center gap-2 uppercase tracking-wider">
            <Shield size={16} className="text-amber-400" />
            GOALKEEPER DIFFICULTY
          </label>
          <div className="grid grid-cols-2 gap-2">
            {difficulties.map((d) => (
              <button
                key={d.id}
                id={`difficulty-btn-${d.id}`}
                type="button"
                onClick={() => {
                  sound.playClick();
                  update({ difficulty: d.id });
                }}
                className={`p-3 rounded-2xl border text-left transition-all relative ${
                  settings.difficulty === d.id
                    ? `bg-white/15 border-2 ${d.color} shadow-lg scale-101`
                    : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20 text-white/60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-tech font-bold text-sm text-white">{d.label}</span>
                  {settings.difficulty === d.id && <Check size={16} className="text-emerald-400" />}
                </div>
                <span className="text-[11px] text-white/50 block mt-0.5">{d.desc}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Audio Controls */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col gap-4 backdrop-blur-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {settings.soundEnabled ? <Volume2 className="text-emerald-400" size={20} /> : <VolumeX className="text-white/40" size={20} />}
              <div>
                <div className="font-tech font-bold text-sm text-white">SOUND EFFECTS & CROWD</div>
                <div className="text-[11px] text-white/50">Match audio, kicks, and stadium cheers</div>
              </div>
            </div>
            <button
              id="settings-toggle-sound-btn"
              type="button"
              onClick={() => {
                sound.playClick();
                update({ soundEnabled: !settings.soundEnabled });
              }}
              className={`w-12 h-6 rounded-full transition-colors relative ${
                settings.soundEnabled ? 'bg-emerald-500' : 'bg-white/20'
              }`}
            >
              <div 
                className={`w-5 h-5 rounded-full bg-white transition-transform absolute top-0.5 ${
                  settings.soundEnabled ? 'left-6.5' : 'left-0.5'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Visual & Camera Options */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col gap-4 backdrop-blur-md">
          {/* Camera Shake */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Video className="text-sky-400" size={20} />
              <div>
                <div className="font-tech font-bold text-sm text-white">CAMERA SHAKE ON IMPACT</div>
                <div className="text-[11px] text-white/50">Shake camera on goalpost and net hits</div>
              </div>
            </div>
            <button
              id="settings-toggle-shake-btn"
              type="button"
              onClick={() => {
                sound.playClick();
                update({ cameraShake: !settings.cameraShake });
              }}
              className={`w-12 h-6 rounded-full transition-colors relative ${
                settings.cameraShake ? 'bg-emerald-500' : 'bg-white/20'
              }`}
            >
              <div 
                className={`w-5 h-5 rounded-full bg-white transition-transform absolute top-0.5 ${
                  settings.cameraShake ? 'left-6.5' : 'left-0.5'
                }`}
              />
            </button>
          </div>

          {/* Aim Guides */}
          <div className="flex items-center justify-between pt-3 border-t border-white/10">
            <div>
              <div className="font-tech font-bold text-sm text-white">CORNER AIM GUIDES</div>
              <div className="text-[11px] text-white/50">Show Top Bin & Low Corner tags in reticle</div>
            </div>
            <button
              id="settings-toggle-aim-guide-btn"
              type="button"
              onClick={() => {
                sound.playClick();
                update({ showAimGuide: !settings.showAimGuide });
              }}
              className={`w-12 h-6 rounded-full transition-colors relative ${
                settings.showAimGuide ? 'bg-emerald-500' : 'bg-white/20'
              }`}
            >
              <div 
                className={`w-5 h-5 rounded-full bg-white transition-transform absolute top-0.5 ${
                  settings.showAimGuide ? 'left-6.5' : 'left-0.5'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Done Button */}
        <button
          id="close-settings-modal-action-btn"
          type="button"
          onClick={() => {
            sound.playClick();
            onClose();
          }}
          className="w-full py-3.5 rounded-2xl bg-white text-neutral-950 hover:bg-neutral-200 font-tech font-bold text-base tracking-wider shadow-lg active:scale-98 transition-all"
        >
          SAVE & CLOSE
        </button>
      </div>
    </div>
  );
};
