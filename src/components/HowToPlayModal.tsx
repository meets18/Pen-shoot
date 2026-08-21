import React from 'react';
import { Target, Zap, Trophy, X, Compass, ArrowUpRight } from 'lucide-react';
import { sound } from '../utils/audio';

interface HowToPlayModalProps {
  onClose: () => void;
}

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({ onClose }) => {
  return (
    <div 
      id="how-to-play-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div 
        id="how-to-play-card"
        className="w-full max-w-xl bg-slate-950/95 border border-white/20 rounded-3xl p-6 md:p-8 shadow-2xl flex flex-col gap-6 text-white max-h-[90vh] overflow-y-auto backdrop-blur-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-sky-500/20 text-sky-400">
              <Compass size={24} />
            </div>
            <div>
              <h2 className="font-display text-3xl font-bold tracking-wide glow-text">HOW TO PLAY</h2>
              <p className="text-xs text-white/60 font-tech">3 Simple Steps to Master the Shootout</p>
            </div>
          </div>
          <button
            id="close-how-to-play-btn"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* 3 Step Guide Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {/* Step 1 */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col items-center text-center gap-2 backdrop-blur-md">
            <div className="w-10 h-10 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center font-display text-xl font-bold">
              1
            </div>
            <h3 className="font-tech text-base font-bold text-sky-400">AIM</h3>
            <p className="text-xs text-white/70 leading-relaxed">
              Move the target using your <strong>mouse</strong>, <strong>touch drag</strong>, or <strong>WASD / arrow keys</strong> to pick where to shoot.
            </p>
          </div>

          {/* Step 2 */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col items-center text-center gap-2 backdrop-blur-md">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-display text-xl font-bold">
              2
            </div>
            <h3 className="font-tech text-base font-bold text-amber-400">POWER</h3>
            <p className="text-xs text-white/70 leading-relaxed">
              Time your shot as the power meter oscillates. Hit the <strong>golden Sweet Spot</strong> for maximum speed without over-hitting!
            </p>
          </div>

          {/* Step 3 */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col items-center text-center gap-2 backdrop-blur-md">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-display text-xl font-bold">
              3
            </div>
            <h3 className="font-tech text-base font-bold text-emerald-400">SCORE</h3>
            <p className="text-xs text-white/70 leading-relaxed">
              Deceive the goalkeeper with curve, height, and corner placement. Win the 5-round shootout!
            </p>
          </div>
        </div>

        {/* Tactical Pro Tips Card */}
        <div className="bg-white/5 border border-amber-500/30 rounded-2xl p-4 flex flex-col gap-2 backdrop-blur-md">
          <div className="flex items-center gap-2 text-amber-400 font-tech font-bold text-xs uppercase tracking-wider">
            <ArrowUpRight size={16} />
            PRO TIPS
          </div>
          <ul className="text-xs text-white/80 space-y-1.5 list-disc list-inside">
            <li><strong>Top Bins & Low Corners:</strong> Extremely hard for goalkeepers to reach, but requiring precise power timing.</li>
            <li><strong>Panenka Chip:</strong> Soft power down the middle can fool a diving keeper.</li>
            <li><strong>Curling Shots:</strong> Add left or right curve to bend the ball around diving arms.</li>
          </ul>
        </div>

        {/* Action Button */}
        <button
          id="got-it-how-to-play-btn"
          onClick={() => {
            sound.playClick();
            onClose();
          }}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-400 text-white font-display text-2xl font-bold tracking-wider shadow-lg active:scale-98 transition-all border border-emerald-300/30"
        >
          GOT IT
        </button>
      </div>
    </div>
  );
};
