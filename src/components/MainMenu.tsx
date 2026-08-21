import React from 'react';
import { Team, PlayerStats } from '../types';
import { Play, HelpCircle, Shield, BarChart3, Settings as SettingsIcon, Flame } from 'lucide-react';
import { sound } from '../utils/audio';

interface MainMenuProps {
  playerTeam: Team;
  opponentTeam: Team;
  stats: PlayerStats;
  onStartMatch: () => void;
  onOpenHowToPlay: () => void;
  onOpenTeamSelect: () => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  playerTeam,
  opponentTeam,
  stats,
  onStartMatch,
  onOpenHowToPlay,
  onOpenTeamSelect,
  onOpenStats,
  onOpenSettings,
}) => {
  return (
    <div className="relative w-full h-full flex flex-col items-center justify-between p-6 z-20 overflow-y-auto">
      {/* Top Header Tag */}
      <div className="w-full max-w-4xl flex items-center justify-between pt-2">
        <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 backdrop-blur-md">
          <Flame className="text-amber-400" size={16} />
          <span className="font-tech text-xs font-bold text-white/90">
            WIN STREAK: <span className="text-amber-400 font-black">{stats.currentStreak}</span> (BEST: {stats.bestStreak})
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="menu-settings-btn"
            onClick={() => {
              sound.playClick();
              onOpenSettings();
            }}
            className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white/80 hover:text-white backdrop-blur-md transition-all active:scale-95 shadow-lg"
          >
            <SettingsIcon size={18} />
          </button>
        </div>
      </div>

      {/* Main Title & Hero Banner */}
      <div className="flex flex-col items-center text-center my-auto py-6">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-400/30 text-emerald-400 font-tech text-xs font-bold tracking-[0.3em] uppercase mb-3 shadow-lg">
          ⚽ ARCADE PENALTY SHOOTOUT
        </div>

        <h1 className="font-display text-8xl md:text-9xl font-black tracking-tight text-white leading-none glow-text text-shadow-glow">
          PENALTY
        </h1>

        <p className="font-tech text-lg md:text-2xl font-bold text-white/80 tracking-wide mt-2">
          One shot. One chance.
        </p>

        {/* Selected Matchup Preview Card */}
        <div 
          onClick={onOpenTeamSelect}
          className="mt-6 flex items-center gap-4 px-6 py-3 rounded-2xl bg-slate-900/80 hover:bg-slate-900 border border-white/15 backdrop-blur-md cursor-pointer transition-all hover:scale-102 active:scale-98 shadow-xl"
        >
          {/* Player Team */}
          <div className="flex items-center gap-2">
            <div 
              className="w-7 h-7 rounded-lg flex items-center justify-center font-display text-sm font-bold shadow"
              style={{ backgroundColor: playerTeam.primaryColor, color: playerTeam.secondaryColor }}
            >
              {playerTeam.shortName}
            </div>
            <span className="font-tech text-sm font-bold text-white">{playerTeam.name}</span>
          </div>

          <span className="font-display text-lg text-amber-400 font-bold px-1">VS</span>

          {/* Opponent Team */}
          <div className="flex items-center gap-2">
            <span className="font-tech text-sm font-bold text-white/80">{opponentTeam.name}</span>
            <div 
              className="w-7 h-7 rounded-lg flex items-center justify-center font-display text-sm font-bold shadow"
              style={{ backgroundColor: opponentTeam.primaryColor, color: opponentTeam.secondaryColor }}
            >
              {opponentTeam.shortName}
            </div>
          </div>

          <span className="text-[10px] text-emerald-400 font-tech font-bold uppercase ml-1 underline">CHANGE</span>
        </div>

        {/* Primary Play Button */}
        <div className="mt-8 flex flex-col items-center gap-3 w-full max-w-sm">
          <button
            id="main-play-button"
            onClick={() => {
              sound.playClick('high');
              sound.playWhistle(true);
              onStartMatch();
            }}
            className="w-full py-4 px-8 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-400 text-white font-display text-3xl font-black tracking-wider shadow-2xl shadow-emerald-500/30 hover:shadow-emerald-500/50 active:scale-95 transition-all flex items-center justify-center gap-3 border border-emerald-300/40"
          >
            <Play size={28} className="fill-white" />
            PLAY MATCH
          </button>

          {/* Secondary Buttons Row */}
          <div className="grid grid-cols-3 gap-2.5 w-full mt-2">
            <button
              id="menu-how-to-play-btn"
              onClick={() => {
                sound.playClick();
                onOpenHowToPlay();
              }}
              className="py-3 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 hover:text-white font-tech font-bold text-xs md:text-sm flex flex-col items-center gap-1.5 transition-all active:scale-95 shadow-md backdrop-blur-sm"
            >
              <HelpCircle size={18} className="text-sky-400" />
              <span>HOW TO PLAY</span>
            </button>

            <button
              id="menu-teams-btn"
              onClick={() => {
                sound.playClick();
                onOpenTeamSelect();
              }}
              className="py-3 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 hover:text-white font-tech font-bold text-xs md:text-sm flex flex-col items-center gap-1.5 transition-all active:scale-95 shadow-md backdrop-blur-sm"
            >
              <Shield size={18} className="text-amber-400" />
              <span>TEAMS</span>
            </button>

            <button
              id="menu-stats-btn"
              onClick={() => {
                sound.playClick();
                onOpenStats();
              }}
              className="py-3 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 hover:text-white font-tech font-bold text-xs md:text-sm flex flex-col items-center gap-1.5 transition-all active:scale-95 shadow-md backdrop-blur-sm"
            >
              <BarChart3 size={18} className="text-emerald-400" />
              <span>STATS</span>
            </button>
          </div>
        </div>
      </div>

      {/* Footer Info */}
      <div className="w-full max-w-4xl flex items-center justify-between text-xs text-white/40 pb-2 font-tech">
        <span>3D Penalty Shootout Arena</span>
        <span>Aim • Power • Beat the Keeper</span>
      </div>
    </div>
  );
};
