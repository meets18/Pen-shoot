import React from 'react';
import { ShootoutScore, Team, PenaltyStage } from '../types';
import { Volume2, VolumeX, HelpCircle, Settings as SettingsIcon } from 'lucide-react';
import { sound } from '../utils/audio';

interface HUDProps {
  score: ShootoutScore;
  playerTeam: Team;
  opponentTeam: Team;
  stage: PenaltyStage;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenSettings: () => void;
  onOpenHowToPlay: () => void;
}

export const HUD: React.FC<HUDProps> = ({
  score,
  playerTeam,
  opponentTeam,
  stage,
  soundEnabled,
  onToggleSound,
  onOpenSettings,
  onOpenHowToPlay,
}) => {
  // Render dot status in Immersive UI style:
  // Scored: emerald-500 with emerald glow shadow
  // Missed: red-500 with red glow shadow
  // Pending: white/20
  const renderDots = (shots: (string | null)[], total: number, isPlayer: boolean) => {
    const dots = [];
    const count = Math.max(total, shots.length);
    for (let i = 0; i < count; i++) {
      const res = shots[i];
      if (res === 'goal') {
        dots.push(
          <div 
            key={i} 
            className="w-3 h-3 md:w-3.5 md:h-3.5 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981] transition-all"
            title="Goal"
          />
        );
      } else if (res) {
        dots.push(
          <div 
            key={i} 
            className="w-3 h-3 md:w-3.5 md:h-3.5 rounded-full bg-red-500 shadow-[0_0_8px_#ef4444] transition-all"
            title="Missed / Saved"
          />
        );
      } else {
        dots.push(
          <div 
            key={i} 
            className="w-3 h-3 md:w-3.5 md:h-3.5 rounded-full bg-white/20 transition-all"
            title="Pending"
          />
        );
      }
    }
    return dots;
  };

  const getStageTitle = () => {
    switch (stage) {
      case 'READY':
      case 'AIMING':
        return 'AIM YOUR SHOT';
      case 'POWER':
        return 'TIME YOUR POWER';
      case 'RUN_UP':
      case 'FLIGHT':
        return 'IN FLIGHT...';
      case 'OPPONENT_PREPARE':
      case 'OPPONENT_FLIGHT':
        return `${opponentTeam.name.toUpperCase()} TAKING PENALTY`;
      default:
        return 'PENALTY SHOOTOUT';
    }
  };

  return (
    <div className="absolute inset-x-0 top-0 pointer-events-none z-20 flex flex-col items-center">
      {/* Top Main Scoreboard in Immersive UI Layout */}
      <div className="w-full px-4 md:px-8 pt-4 md:pt-6 flex justify-between items-start">
        {/* Left: Home Team / YOU */}
        <div className="flex flex-col items-start gap-1 pointer-events-auto">
          <div className="flex items-center gap-2">
            <div 
              className="w-4 h-4 rounded-full border border-white/30"
              style={{ backgroundColor: playerTeam.primaryColor }}
            />
            <span className="text-[11px] md:text-xs font-bold tracking-[0.3em] text-emerald-400 uppercase">
              HOME TEAM • {playerTeam.shortName}
            </span>
          </div>

          <div className="flex items-center gap-3 md:gap-4 mt-0.5">
            <span className="text-3xl md:text-5xl font-black tracking-tight glow-text font-display text-white">
              YOU
            </span>
            <span className="text-4xl md:text-6xl font-black text-white px-3 md:px-4 py-0.5 md:py-1 bg-white/10 rounded-xl border border-white/10 backdrop-blur-md shadow-2xl font-display">
              {score.playerGoals}
            </span>
          </div>

          <div className="flex gap-1.5 md:gap-2 mt-1.5">
            {renderDots(score.playerShots, 5, true)}
          </div>
        </div>

        {/* Center: Tournament Stage & Round Indicator */}
        <div className="flex flex-col items-center gap-1.5 pointer-events-auto">
          <div className="flex items-center gap-2">
            <button
              id="hud-sound-toggle-btn"
              onClick={() => {
                sound.playClick();
                onToggleSound();
              }}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white/80 hover:text-white backdrop-blur-md transition-all active:scale-95 shadow-sm"
              title={soundEnabled ? 'Mute Sound' : 'Unmute Sound'}
            >
              {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            </button>

            <span className="text-[11px] md:text-xs font-bold tracking-[0.3em] text-white/50 uppercase font-tech">
              PENALTY SHOOTOUT
            </span>

            <button
              id="hud-how-to-play-btn"
              onClick={() => {
                sound.playClick();
                onOpenHowToPlay();
              }}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white/80 hover:text-white backdrop-blur-md transition-all active:scale-95 shadow-sm"
              title="How to Play"
            >
              <HelpCircle size={15} />
            </button>
            <button
              id="hud-settings-btn"
              onClick={() => {
                sound.playClick();
                onOpenSettings();
              }}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-white/80 hover:text-white backdrop-blur-md transition-all active:scale-95 shadow-sm"
              title="Settings"
            >
              <SettingsIcon size={15} />
            </button>
          </div>

          {/* Round Pill */}
          <div className="text-base md:text-xl font-bold tracking-widest bg-white/10 px-5 md:px-6 py-1.5 md:py-2 rounded-full border border-white/20 backdrop-blur-md shadow-lg text-white font-tech">
            {score.isSuddenDeath ? (
              <span className="text-amber-300 font-black">⚡ SUDDEN DEATH</span>
            ) : (
              `ROUND ${Math.min(score.currentRound, 5)} / 5`
            )}
          </div>

          {/* Turn status subtitle */}
          <div className="flex items-center gap-1.5 text-[10px] md:text-xs font-tech font-bold uppercase tracking-wider text-white/70 bg-black/30 px-3 py-0.5 rounded-full border border-white/5 backdrop-blur-xs">
            <span className={`w-1.5 h-1.5 rounded-full ${score.isPlayerTurn ? 'bg-emerald-400 animate-ping' : 'bg-red-400'}`} />
            {getStageTitle()}
          </div>
        </div>

        {/* Right: Opponent Team */}
        <div className="flex flex-col items-end gap-1 pointer-events-auto">
          <div className="flex items-center gap-2">
            <span className="text-[11px] md:text-xs font-bold tracking-[0.3em] text-red-400 uppercase">
              {opponentTeam.name} • GK
            </span>
            <div 
              className="w-4 h-4 rounded-full border border-white/30"
              style={{ backgroundColor: opponentTeam.primaryColor }}
            />
          </div>

          <div className="flex items-center gap-3 md:gap-4 mt-0.5">
            <span className="text-4xl md:text-6xl font-black text-white px-3 md:px-4 py-0.5 md:py-1 bg-white/10 rounded-xl border border-white/10 backdrop-blur-md shadow-2xl font-display">
              {score.opponentGoals}
            </span>
            <span className="text-3xl md:text-5xl font-black tracking-tight glow-text font-display text-white/80">
              GK
            </span>
          </div>

          <div className="flex gap-1.5 md:gap-2 mt-1.5">
            {renderDots(score.opponentShots, 5, false)}
          </div>
        </div>
      </div>
    </div>
  );
};

