import React from 'react';
import { PlayerStats } from '../types';
import { BarChart3, Trophy, Flame, Target, Shield, X, RotateCcw } from 'lucide-react';
import { sound } from '../utils/audio';

interface StatsModalProps {
  stats: PlayerStats;
  onResetStats: () => void;
  onClose: () => void;
}

export const StatsModal: React.FC<StatsModalProps> = ({
  stats,
  onResetStats,
  onClose
}) => {
  const winRate = stats.matchesPlayed > 0 ? Math.round((stats.matchesWon / stats.matchesPlayed) * 100) : 0;
  const shotAccuracy = stats.penaltiesTaken > 0 ? Math.round((stats.goalsScored / stats.penaltiesTaken) * 100) : 0;

  return (
    <div 
      id="stats-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div 
        id="stats-modal-card"
        className="w-full max-w-xl bg-slate-950/95 border border-white/20 rounded-3xl p-6 md:p-8 shadow-2xl flex flex-col gap-6 text-white max-h-[90vh] overflow-y-auto backdrop-blur-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
              <BarChart3 size={24} />
            </div>
            <div>
              <h2 className="font-display text-3xl font-bold tracking-wide glow-text">CAREER STATISTICS</h2>
              <p className="text-xs text-white/60 font-tech">Track your shootout performance</p>
            </div>
          </div>
          <button
            id="close-stats-btn"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Highlight Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {/* Matches Won */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 flex flex-col items-center text-center backdrop-blur-md">
            <Trophy className="text-amber-400 mb-1" size={20} />
            <span className="font-display text-3xl font-black text-white glow-text">{stats.matchesWon}</span>
            <span className="text-[11px] font-tech text-white/60 font-bold uppercase">MATCHES WON</span>
          </div>

          {/* Win Rate */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 flex flex-col items-center text-center backdrop-blur-md">
            <Shield className="text-sky-400 mb-1" size={20} />
            <span className="font-display text-3xl font-black text-white glow-text">{winRate}%</span>
            <span className="text-[11px] font-tech text-white/60 font-bold uppercase">WIN RATE</span>
          </div>

          {/* Goals Scored */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 flex flex-col items-center text-center backdrop-blur-md">
            <Target className="text-emerald-400 mb-1" size={20} />
            <span className="font-display text-3xl font-black text-white glow-text">{stats.goalsScored}</span>
            <span className="text-[11px] font-tech text-white/60 font-bold uppercase">GOALS SCORED</span>
          </div>

          {/* Win Streak */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 flex flex-col items-center text-center backdrop-blur-md">
            <Flame className="text-amber-500 mb-1" size={20} />
            <span className="font-display text-3xl font-black text-white glow-text">{stats.bestStreak}</span>
            <span className="text-[11px] font-tech text-white/60 font-bold uppercase">BEST STREAK</span>
          </div>
        </div>

        {/* Detailed Stats List */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col divide-y divide-white/10 backdrop-blur-md">
          <div className="flex items-center justify-between py-2 text-sm font-tech">
            <span className="text-white/60">Total Matches Played</span>
            <span className="font-bold text-white">{stats.matchesPlayed}</span>
          </div>
          <div className="flex items-center justify-between py-2 text-sm font-tech">
            <span className="text-white/60">Total Shootout Defeats</span>
            <span className="font-bold text-white/80">{stats.matchesLost}</span>
          </div>
          <div className="flex items-center justify-between py-2 text-sm font-tech">
            <span className="text-white/60">Total Penalties Taken</span>
            <span className="font-bold text-white">{stats.penaltiesTaken}</span>
          </div>
          <div className="flex items-center justify-between py-2 text-sm font-tech">
            <span className="text-white/60">Conversion Accuracy</span>
            <span className="font-bold text-emerald-400">{shotAccuracy}%</span>
          </div>
          <div className="flex items-center justify-between py-2 text-sm font-tech">
            <span className="text-white/60">Clean Sheets (0 conceded)</span>
            <span className="font-bold text-sky-400">{stats.cleanSheets}</span>
          </div>
          <div className="flex items-center justify-between py-2 text-sm font-tech">
            <span className="text-white/60">Top Corner Top Bins</span>
            <span className="font-bold text-amber-400">{stats.topCornersHit} 🎯</span>
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="flex items-center justify-between gap-3 pt-2">
          <button
            id="reset-stats-btn"
            type="button"
            onClick={() => {
              if (window.confirm('Reset all career statistics to zero?')) {
                sound.playClick();
                onResetStats();
              }
            }}
            className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-red-900/40 text-white/60 hover:text-red-300 border border-white/10 text-xs font-tech font-bold flex items-center gap-1.5 transition-all"
          >
            <RotateCcw size={14} />
            RESET STATS
          </button>

          <button
            id="close-stats-modal-action-btn"
            type="button"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="px-8 py-2.5 rounded-xl bg-white text-neutral-950 hover:bg-neutral-200 font-tech font-bold text-sm tracking-wider shadow-lg active:scale-95 transition-all"
          >
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
};
