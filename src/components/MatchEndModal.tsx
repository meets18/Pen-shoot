import React, { useEffect } from 'react';
import { ShootoutScore, Team } from '../types';
import confetti from 'canvas-confetti';
import { Trophy, ShieldAlert, RotateCcw, Home, Sparkles, Flame } from 'lucide-react';
import { sound } from '../utils/audio';

interface MatchEndModalProps {
  score: ShootoutScore;
  playerTeam: Team;
  opponentTeam: Team;
  onPlayAgain: () => void;
  onMainMenu: () => void;
}

export const MatchEndModal: React.FC<MatchEndModalProps> = ({
  score,
  playerTeam,
  opponentTeam,
  onPlayAgain,
  onMainMenu
}) => {
  const isWinner = score.winner === 'player';

  useEffect(() => {
    if (isWinner) {
      sound.playCrowdGoal();
      sound.playWhistle();

      // Dual confetti bursts
      const duration = 2.5 * 1000;
      const end = Date.now() + duration;

      const frame = () => {
        confetti({
          particleCount: 4,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
        });
        confetti({
          particleCount: 4,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
        });

        if (Date.now() < end) {
          requestAnimationFrame(frame);
        }
      };
      frame();
    } else {
      sound.playWhistle();
      sound.playCrowdGasp();
    }
  }, [isWinner]);

  return (
    <div 
      id="match-end-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in zoom-in-95 duration-300"
    >
      <div 
        id="match-end-card"
        className={`w-full max-w-lg bg-slate-950/95 border ${
          isWinner ? 'border-amber-400/80 shadow-[0_0_50px_rgba(245,158,11,0.2)]' : 'border-red-500/80 shadow-[0_0_50px_rgba(239,68,68,0.2)]'
        } rounded-3xl p-6 md:p-8 shadow-2xl flex flex-col items-center text-center gap-6 text-white backdrop-blur-2xl`}
      >
        {/* Top Trophy or Defeat Icon */}
        <div className={`p-4 rounded-3xl ${
          isWinner ? 'bg-amber-500/20 border border-amber-400/50 text-amber-400 shadow-xl animate-bounce' : 'bg-red-500/20 border border-red-500/50 text-red-400'
        }`}>
          {isWinner ? <Trophy size={48} /> : <ShieldAlert size={48} />}
        </div>

        {/* Big Outcome Banner */}
        <div className="flex flex-col items-center">
          {score.isSuddenDeath && (
            <span className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 font-tech text-xs font-bold uppercase mb-2">
              ⚡ DECIDED IN SUDDEN DEATH
            </span>
          )}

          <h2 className={`font-display text-7xl md:text-8xl font-black tracking-wider leading-none uppercase glow-text ${
            isWinner ? 'text-amber-400 text-shadow-gold' : 'text-red-400 text-shadow-miss'
          }`}>
            {isWinner ? 'YOU WIN!' : 'DEFEAT'}
          </h2>

          <p className="font-tech text-sm md:text-base font-bold text-white/80 tracking-wide mt-1">
            {isWinner 
              ? `${playerTeam.name.toUpperCase()} TRIUMPHS IN THE SHOOTOUT!`
              : `${opponentTeam.name.toUpperCase()} WINS ON PENALTIES`}
          </p>
        </div>

        {/* Final Shootout Scorebox */}
        <div className="w-full bg-white/5 border border-white/10 backdrop-blur-md rounded-2xl p-4 flex items-center justify-around shadow-inner">
          {/* Player Team */}
          <div className="flex flex-col items-center gap-1.5">
            <div 
              className="w-12 h-12 rounded-xl flex items-center justify-center font-display text-2xl font-bold shadow-md"
              style={{ backgroundColor: playerTeam.primaryColor, color: playerTeam.secondaryColor }}
            >
              {playerTeam.shortName}
            </div>
            <span className="font-tech text-xs font-bold text-white">{playerTeam.name}</span>
          </div>

          {/* Big Score Numbers */}
          <div className="flex items-center gap-3 font-display text-5xl md:text-6xl font-black">
            <span className={isWinner ? 'text-amber-400 glow-text' : 'text-white'}>{score.playerGoals}</span>
            <span className="text-white/40 text-3xl">-</span>
            <span className={!isWinner ? 'text-red-400 glow-text' : 'text-white'}>{score.opponentGoals}</span>
          </div>

          {/* Opponent Team */}
          <div className="flex flex-col items-center gap-1.5">
            <div 
              className="w-12 h-12 rounded-xl flex items-center justify-center font-display text-2xl font-bold shadow-md"
              style={{ backgroundColor: opponentTeam.primaryColor, color: opponentTeam.secondaryColor }}
            >
              {opponentTeam.shortName}
            </div>
            <span className="font-tech text-xs font-bold text-white/80">{opponentTeam.name}</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="w-full flex flex-col gap-3">
          <button
            id="play-again-btn"
            onClick={() => {
              sound.playClick('high');
              sound.playWhistle(true);
              onPlayAgain();
            }}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-400 text-white font-display text-2xl font-black tracking-wider shadow-xl active:scale-98 transition-all flex items-center justify-center gap-2 border border-emerald-300/40"
          >
            <RotateCcw size={22} />
            PLAY AGAIN
          </button>

          <button
            id="main-menu-btn"
            onClick={() => {
              sound.playClick();
              onMainMenu();
            }}
            className="w-full py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 text-white/90 hover:text-white font-tech font-bold text-sm tracking-wider border border-white/15 transition-all flex items-center justify-center gap-2"
          >
            <Home size={18} />
            MAIN MENU
          </button>
        </div>
      </div>
    </div>
  );
};
