import React, { useState, useEffect, useRef } from 'react';
import { Target, Lock, ArrowUpRight, ArrowDownRight, Compass } from 'lucide-react';
import { sound } from '../utils/audio';

interface AimReticleProps {
  onLockAim: (targetX: number, targetY: number, height: 'low' | 'medium' | 'high') => void;
  showAimGuide: boolean;
}

export const AimReticle: React.FC<AimReticleProps> = ({
  onLockAim,
  showAimGuide
}) => {
  // Target coordinates normalized: X in [-1.0, 1.0], Y in [0.0, 1.0] (0 = ground, 1 = crossbar)
  const [aimPos, setAimPos] = useState<{ x: number; y: number }>({ x: 0, y: 0.5 });
  const [isLocked, setIsLocked] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Keyboard navigation support (Arrow keys / WASD + Space to lock)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isLocked) return;

      const step = 0.08;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        setAimPos((prev) => ({ ...prev, x: Math.max(-1.15, prev.x - step) }));
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        setAimPos((prev) => ({ ...prev, x: Math.min(1.15, prev.x + step) }));
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        setAimPos((prev) => ({ ...prev, y: Math.min(1.15, prev.y + step) }));
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        setAimPos((prev) => ({ ...prev, y: Math.max(0.05, prev.y - step) }));
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        lockTarget(aimPos.x, aimPos.y);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLocked, aimPos]);

  // Pointer / Mouse / Touch handlers
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isLocked || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    
    // Normalized position within goal target box
    const normX = ((e.clientX - rect.left) / rect.width) * 2 - 1; // [-1, 1]
    const normY = 1 - (e.clientY - rect.top) / rect.height;       // [0, 1] (0 is bottom, 1 is top)

    setAimPos({
      x: Math.max(-1.15, Math.min(1.15, normX)),
      y: Math.max(0.05, Math.min(1.15, normY))
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isLocked || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const normX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const normY = 1 - (e.clientY - rect.top) / rect.height;

    const clampedX = Math.max(-1.15, Math.min(1.15, normX));
    const clampedY = Math.max(0.05, Math.min(1.15, normY));

    lockTarget(clampedX, clampedY);
  };

  const lockTarget = (x: number, y: number) => {
    setIsLocked(true);
    sound.playClick('high');
    
    const height: 'low' | 'medium' | 'high' = y > 0.65 ? 'high' : (y < 0.35 ? 'low' : 'medium');
    onLockAim(x, y, height);
  };

  // Convert aim coordinates to CSS percentages for the reticle visual
  const leftPercent = ((aimPos.x + 1) / 2) * 100;
  const topPercent = (1 - aimPos.y) * 100;

  const isTopLeft = aimPos.x < -0.5 && aimPos.y > 0.65;
  const isTopRight = aimPos.x > 0.5 && aimPos.y > 0.65;
  const isBottomLeft = aimPos.x < -0.5 && aimPos.y < 0.35;
  const isBottomRight = aimPos.x > 0.5 && aimPos.y < 0.35;
  const isPanenka = Math.abs(aimPos.x) < 0.25 && aimPos.y > 0.4 && aimPos.y < 0.8;

  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center pointer-events-none select-none">
      {/* Interactive Goal Aiming Bounds Overlay */}
      <div 
        ref={containerRef}
        id="aim-goal-target-zone"
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        className="relative w-[88vw] max-w-xl md:max-w-2xl h-[42vh] md:h-[48vh] mt-4 border-2 border-white/25 hover:border-white/40 rounded-t-sm pointer-events-auto cursor-crosshair transition-colors"
        style={{
          boxShadow: 'inset 0 0 50px rgba(16, 185, 129, 0.1), 0 0 30px rgba(0, 0, 0, 0.6)'
        }}
      >
        {/* Subtle grid lines */}
        <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none opacity-15">
          <div className="border-r border-b border-white"></div>
          <div className="border-r border-b border-white"></div>
          <div className="border-b border-white"></div>
          <div className="border-r border-b border-white"></div>
          <div className="border-r border-b border-white"></div>
          <div className="border-b border-white"></div>
          <div className="border-r border-white"></div>
          <div className="border-r border-white"></div>
          <div></div>
        </div>

        {/* Hot zone corner tags if aim guide enabled */}
        {showAimGuide && (
          <>
            <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-[10px] text-emerald-300 font-tech font-bold flex items-center gap-1 backdrop-blur-xs">
              <ArrowUpRight className="rotate-180" size={10} /> TOP BIN
            </div>
            <div className="absolute top-2 right-2 px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-[10px] text-emerald-300 font-tech font-bold flex items-center gap-1 backdrop-blur-xs">
              TOP BIN <ArrowUpRight size={10} />
            </div>
            <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-white/10 border border-white/20 text-[10px] text-white/80 font-tech font-bold flex items-center gap-1 backdrop-blur-xs">
              <ArrowDownRight className="rotate-180" size={10} /> LOW CORNER
            </div>
            <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-white/10 border border-white/20 text-[10px] text-white/80 font-tech font-bold flex items-center gap-1 backdrop-blur-xs">
              LOW CORNER <ArrowDownRight size={10} />
            </div>
          </>
        )}

        {/* Immersive UI Aiming Reticle */}
        <div 
          className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-75 pointer-events-none"
          style={{ left: `${leftPercent}%`, top: `${topPercent}%` }}
        >
          <div className="relative flex items-center justify-center">
            {/* Outer Glowing Reticle Ring */}
            <div className={`w-14 h-14 md:w-16 md:h-16 rounded-full border-4 ${
              isLocked 
                ? 'border-emerald-400 bg-emerald-500/30 shadow-[0_0_25px_#10b981]' 
                : 'border-emerald-400 shadow-[0_0_20px_#34d399]'
            } animate-pulse flex items-center justify-center relative`}>
              
              {/* Internal Crosshairs */}
              <div className="w-0.5 md:w-1 h-7 md:h-9 bg-emerald-400 absolute shadow-[0_0_8px_#34d399]" />
              <div className="h-0.5 md:h-1 w-7 md:w-9 bg-emerald-400 absolute shadow-[0_0_8px_#34d399]" />

              {isLocked && (
                <Lock size={16} className="text-white z-10 animate-bounce" />
              )}
            </div>

            {/* Target tooltip indicator */}
            <div className="absolute top-16 left-1/2 -translate-x-1/2 whitespace-nowrap px-3 py-1 rounded-full bg-slate-950/90 border border-white/20 text-xs font-tech font-bold text-white shadow-2xl flex items-center gap-1.5 backdrop-blur-md">
              <span className={`w-2 h-2 rounded-full ${
                aimPos.y > 0.65 ? 'bg-amber-400 shadow-[0_0_6px_#f59e0b]' : (aimPos.y < 0.35 ? 'bg-sky-400 shadow-[0_0_6px_#38bdf8]' : 'bg-emerald-400 shadow-[0_0_6px_#10b981]')
              }`} />
              <span className="tracking-wider uppercase">
                {isTopLeft ? '🎯 TOP-LEFT BIN' :
                 isTopRight ? '🎯 TOP-RIGHT BIN' :
                 isBottomLeft ? '⚡ LOW-LEFT CORNER' :
                 isBottomRight ? '⚡ LOW-RIGHT CORNER' :
                 isPanenka ? '✨ CHIP / PANENKA' :
                 aimPos.y > 0.65 ? 'UPPER GOAL' :
                 aimPos.y < 0.35 ? 'GROUND PLACEMENT' : 'MID GOAL'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Controls Help Banner */}
      <div className="mt-4 flex flex-col items-center gap-3 pointer-events-auto">
        <button
          id="lock-aim-action-btn"
          onClick={() => lockTarget(aimPos.x, aimPos.y)}
          className="px-8 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-400 text-white font-tech font-bold text-base md:text-lg tracking-wider shadow-xl shadow-emerald-500/25 active:scale-95 transition-all flex items-center gap-2 border border-emerald-300/30"
        >
          <Compass size={20} />
          LOCK AIM & SET POWER
        </button>

        {/* Keyboard hints */}
        <div className="flex items-center gap-6 opacity-80">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 flex items-center justify-center border border-white/30 rounded bg-white/5 text-[10px] font-bold font-mono">
              W/A/S/D
            </div>
            <span className="text-[11px] font-tech font-bold tracking-wider uppercase text-white/80">
              Aim Reticle
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="w-7 h-7 flex items-center justify-center border border-white/30 rounded bg-white/5 text-[10px] font-bold font-mono">
              SPACE
            </div>
            <span className="text-[11px] font-tech font-bold tracking-wider uppercase text-white/80">
              Lock Aim
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

