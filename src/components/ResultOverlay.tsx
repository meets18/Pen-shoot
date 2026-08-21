import React, { useEffect } from 'react';
import { PhysicsSimulationResult } from '../game/physics';
import confetti from 'canvas-confetti';
import { Trophy, ShieldAlert, Sparkles, FastForward } from 'lucide-react';
import { sound } from '../utils/audio';

interface ResultOverlayProps {
  result: PhysicsSimulationResult;
  isPlayerKicker: boolean;
  onNext: () => void;
}

export const ResultOverlay: React.FC<ResultOverlayProps> = ({
  result,
  isPlayerKicker,
  onNext
}) => {
  useEffect(() => {
    // Play celebratory audio & particles
    if (result.outcome === 'goal') {
      sound.playCrowdGoal();
      sound.playNet();
      
      if (isPlayerKicker) {
        confetti({
          particleCount: 70,
          spread: 80,
          origin: { y: 0.6 }
        });
      }
    } else if (result.outcome === 'save') {
      sound.playSave();
      sound.playCrowdGasp();
    } else if (result.outcome === 'post' || result.outcome === 'crossbar') {
      sound.playPost();
      sound.playCrowdGasp();
    } else {
      sound.playCrowdGasp();
    }

    // Auto advance after 2.2 seconds if user doesn't click
    const timer = setTimeout(() => {
      onNext();
    }, 2400);

    return () => clearTimeout(timer);
  }, []);

  const getResultInfo = () => {
    switch (result.outcome) {
      case 'goal':
        return {
          title: 'GOOOOAL!',
          subtitle: isPlayerKicker ? (result.isTopCorner ? 'UNSTOPPABLE TOP CORNER! 🎯' : result.isPanenka ? 'CHEEKY PANENKA! ✨' : 'CRACKING FINISH!') : 'THEY SCORED!',
          color: 'from-emerald-600 via-green-500 to-emerald-700',
          textColor: 'text-shadow-goal text-emerald-400',
          borderColor: 'border-emerald-400/60',
          icon: <Sparkles className="text-emerald-300 animate-spin" size={36} />
        };
      case 'save':
        return {
          title: 'SAVED!',
          subtitle: isPlayerKicker ? 'BRILLIANT GOALKEEPER REFLEXES!' : 'GREAT SAVE BY YOUR KEEPER! 🧤',
          color: 'from-blue-600 via-cyan-500 to-blue-700',
          textColor: 'text-shadow-glow text-cyan-400',
          borderColor: 'border-cyan-400/60',
          icon: <ShieldAlert className="text-cyan-300 animate-pulse" size={36} />
        };
      case 'post':
        return {
          title: 'OFF THE POST!',
          subtitle: 'SO CLOSE! WOODWORK DENIES THE GOAL!',
          color: 'from-amber-600 via-orange-500 to-amber-700',
          textColor: 'text-shadow-gold text-amber-400',
          borderColor: 'border-amber-400/60',
          icon: <Trophy className="text-amber-300" size={36} />
        };
      case 'crossbar':
        return {
          title: 'OFF THE CROSSBAR!',
          subtitle: 'RATTLED THE FRAME OF THE GOAL!',
          color: 'from-amber-600 via-orange-500 to-amber-700',
          textColor: 'text-shadow-gold text-amber-400',
          borderColor: 'border-amber-400/60',
          icon: <Trophy className="text-amber-300" size={36} />
        };
      case 'miss':
      default:
        return {
          title: 'OFF TARGET!',
          subtitle: 'SHOT WIDE OF THE GOAL!',
          color: 'from-rose-600 via-red-500 to-rose-700',
          textColor: 'text-shadow-miss text-rose-400',
          borderColor: 'border-rose-400/60',
          icon: <ShieldAlert className="text-rose-300" size={36} />
        };
    }
  };

  const info = getResultInfo();

  return (
    <div 
      id="result-overlay-backdrop"
      onClick={onNext}
      className="absolute inset-0 z-30 flex items-center justify-center bg-black/40 backdrop-blur-xs cursor-pointer select-none animate-in fade-in zoom-in-95 duration-200"
    >
      <div 
        id="result-banner-card"
        className={`w-[90vw] max-w-lg bg-slate-950/90 border border-white/20 backdrop-blur-2xl rounded-3xl p-6 md:p-8 shadow-2xl flex flex-col items-center text-center transform transition-all animate-in zoom-in-90 duration-300`}
        style={{
          boxShadow: '0 0 60px rgba(0, 0, 0, 0.9), inset 0 0 30px rgba(255, 255, 255, 0.05)'
        }}
      >
        {/* Top Icon Badge */}
        <div className="p-3.5 rounded-2xl bg-white/5 border border-white/15 shadow-lg mb-2">
          {info.icon}
        </div>

        {/* Big Display Title */}
        <h2 className={`font-display text-6xl md:text-7xl font-black tracking-wider leading-none uppercase glow-text ${info.textColor}`}>
          {info.title}
        </h2>

        {/* Subtitle */}
        <p className="font-tech text-base md:text-lg font-bold text-white/90 tracking-wide mt-2">
          {info.subtitle}
        </p>

        {/* Quick Next Button */}
        <button
          id="continue-next-penalty-btn"
          onClick={(e) => {
            e.stopPropagation();
            sound.playClick();
            onNext();
          }}
          className="mt-6 px-8 py-3 rounded-2xl bg-white text-slate-950 hover:bg-slate-200 font-tech font-bold text-base md:text-lg tracking-wider shadow-xl active:scale-95 transition-all flex items-center gap-2"
        >
          <span>CONTINUE</span>
          <FastForward size={18} />
        </button>

        <span className="text-[11px] text-white/50 mt-2 font-tech font-medium tracking-wider uppercase">
          Tap or Click anywhere to continue
        </span>
      </div>
    </div>
  );
};
