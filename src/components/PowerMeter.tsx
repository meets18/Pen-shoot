import React, { useState, useEffect, useRef } from 'react';
import { Zap, ArrowLeft, ArrowRight, Minus } from 'lucide-react';
import { sound } from '../utils/audio';

interface PowerMeterProps {
  onStrike: (power: number, curve: number) => void;
  targetHeight: 'low' | 'medium' | 'high';
}

export const PowerMeter: React.FC<PowerMeterProps> = ({
  onStrike,
  targetHeight
}) => {
  const [power, setPower] = useState(0);
  const [curve, setCurve] = useState(0); // -0.8 left curl, 0 straight, +0.8 right curl
  const [isShooting, setIsShooting] = useState(false);
  const animRef = useRef<number | null>(null);
  const directionRef = useRef<number>(1); // 1 = going up, -1 = going down
  const powerValRef = useRef<number>(0);

  // Ping-pong power oscillating loop
  useEffect(() => {
    let lastTime = performance.now();

    const loop = (time: number) => {
      const dt = (time - lastTime) / 1000;
      lastTime = time;

      // Speed of power bar: full oscillation cycle in ~1.1s
      const speed = 1.6;
      let nextPower = powerValRef.current + directionRef.current * speed * dt;

      if (nextPower >= 1.0) {
        nextPower = 1.0;
        directionRef.current = -1;
      } else if (nextPower <= 0.05) {
        nextPower = 0.05;
        directionRef.current = 1;
      }

      powerValRef.current = nextPower;
      setPower(nextPower);

      if (!isShooting) {
        animRef.current = requestAnimationFrame(loop);
      }
    };

    animRef.current = requestAnimationFrame(loop);

    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [isShooting]);

  // Spacebar / Enter strike listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isShooting) return;
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        handleShoot();
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        setCurve((prev) => Math.max(-0.8, prev - 0.4));
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        setCurve((prev) => Math.min(0.8, prev + 0.4));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isShooting, curve, power]);

  const handleShoot = () => {
    if (isShooting) return;
    setIsShooting(true);
    if (animRef.current) cancelAnimationFrame(animRef.current);

    const finalPower = powerValRef.current;
    sound.playKick(finalPower);
    onStrike(finalPower, curve);
  };

  const getPowerLabel = (p: number) => {
    if (p > 0.88) return { label: 'OVERPOWERED', color: 'text-red-400' };
    if (p > 0.65) return { label: 'OPTIMAL / SWEET SPOT ⚡', color: 'text-yellow-400' };
    if (p > 0.35) return { label: 'BALANCED', color: 'text-emerald-400' };
    return { label: 'SOFT / CONTROLLED', color: 'text-sky-400' };
  };

  const powerInfo = getPowerLabel(power);

  return (
    <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-slate-950 via-slate-950/90 to-transparent z-30 flex flex-col items-center justify-center px-4 md:px-12 py-5 gap-3.5 pointer-events-none select-none animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div className="w-full max-w-2xl flex flex-col gap-2 pointer-events-auto">
        {/* Top Header Labels */}
        <div className="flex justify-between items-end px-2">
          <span className="text-xs font-bold tracking-[0.2em] text-white/70 uppercase font-tech">
            SHOT POWER
          </span>
          <span className={`text-xs md:text-sm font-bold tracking-wider font-tech uppercase ${powerInfo.color}`}>
            {powerInfo.label} ({Math.round(power * 100)}%)
          </span>
        </div>

        {/* Immersive Power Gradient Bar */}
        <div className="h-6 md:h-7 w-full bg-slate-900/80 rounded-full p-1 border border-white/10 backdrop-blur-sm overflow-hidden relative shadow-2xl flex items-center">
          {/* Target Sweet Spot Indicator Area */}
          <div 
            className="absolute top-0 left-[65%] w-[18%] h-full bg-white/20 border-x border-white/40 z-0 pointer-events-none"
          />

          {/* Center Sweet Spot Target Line */}
          <div className="absolute top-0 left-[74%] w-0.5 h-full bg-white shadow-[0_0_10px_white] z-10 pointer-events-none" />

          {/* Active Filled Gradient Bar */}
          <div 
            className="h-full power-gradient rounded-full shadow-[0_0_15px_rgba(234,179,8,0.5)] transition-all duration-75 relative z-5"
            style={{ width: `${Math.max(4, power * 100)}%` }}
          />
        </div>

        {/* Curve Effect Selector Bar */}
        <div className="flex items-center justify-between px-2 pt-1 border-t border-white/10 text-xs">
          <span className="text-white/60 font-tech font-bold tracking-wider uppercase text-[11px]">
            BALL SPIN / CURVE:
          </span>
          <div className="flex items-center gap-1.5">
            <button
              id="curl-left-btn"
              type="button"
              onClick={() => {
                sound.playClick('low');
                setCurve(-0.6);
              }}
              className={`px-3 py-1 rounded-lg border text-xs font-tech font-bold flex items-center gap-1 transition-all ${
                curve < -0.2 ? 'bg-white/20 text-white border-white/40 shadow-sm' : 'bg-white/5 text-white/60 border-white/10 hover:bg-white/10 hover:text-white'
              }`}
            >
              <ArrowLeft size={12} /> LEFT
            </button>
            <button
              id="curl-straight-btn"
              type="button"
              onClick={() => {
                sound.playClick('low');
                setCurve(0);
              }}
              className={`px-3 py-1 rounded-lg border text-xs font-tech font-bold flex items-center gap-1 transition-all ${
                Math.abs(curve) <= 0.2 ? 'bg-white/20 text-white border-white/40 shadow-sm' : 'bg-white/5 text-white/60 border-white/10 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Minus size={12} /> STRAIGHT
            </button>
            <button
              id="curl-right-btn"
              type="button"
              onClick={() => {
                sound.playClick('low');
                setCurve(0.6);
              }}
              className={`px-3 py-1 rounded-lg border text-xs font-tech font-bold flex items-center gap-1 transition-all ${
                curve > 0.2 ? 'bg-white/20 text-white border-white/40 shadow-sm' : 'bg-white/5 text-white/60 border-white/10 hover:bg-white/10 hover:text-white'
              }`}
            >
              RIGHT <ArrowRight size={12} />
            </button>
          </div>
        </div>

        {/* Action Button */}
        <button
          id="strike-ball-action-btn"
          disabled={isShooting}
          onClick={handleShoot}
          className="mt-1 w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-400 text-white font-display text-2xl tracking-wider shadow-lg shadow-emerald-500/20 active:scale-98 transition-all flex items-center justify-center gap-2 border border-emerald-300/30"
        >
          <Zap size={20} className="fill-white" />
          STRIKE THE BALL!
        </button>
      </div>

      {/* Keyboard Short-cuts Row */}
      <div className="flex items-center gap-8 md:gap-12 opacity-80 pointer-events-auto">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 md:w-8 md:h-8 flex items-center justify-center border border-white/30 rounded-lg bg-white/5 text-[10px] md:text-xs font-bold font-mono">
            SPACE
          </div>
          <span className="text-[11px] md:text-xs font-tech font-bold tracking-wider uppercase text-white/80">
            Strike Ball
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 md:w-8 md:h-8 flex items-center justify-center border border-white/30 rounded-lg bg-white/5 text-[10px] md:text-xs font-bold font-mono">
            A / D
          </div>
          <span className="text-[11px] md:text-xs font-tech font-bold tracking-wider uppercase text-white/80">
            Curve Left / Right
          </span>
        </div>
      </div>
    </div>
  );
};

