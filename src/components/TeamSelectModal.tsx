import React, { useState } from 'react';
import { Team } from '../types';
import { DEFAULT_TEAMS, PRESET_JERSEY_COLORS } from '../utils/teams';
import { Shield, Check, Edit2, X, Sparkles, RefreshCw } from 'lucide-react';
import { sound } from '../utils/audio';

interface TeamSelectModalProps {
  currentTeam: Team;
  currentOpponent: Team;
  onSelectTeams: (playerTeam: Team, opponentTeam: Team) => void;
  onClose: () => void;
}

export const TeamSelectModal: React.FC<TeamSelectModalProps> = ({
  currentTeam,
  currentOpponent,
  onSelectTeams,
  onClose
}) => {
  const [playerTeam, setPlayerTeam] = useState<Team>({ ...currentTeam });
  const [opponentTeam, setOpponentTeam] = useState<Team>({ ...currentOpponent });
  const [activeTab, setActiveTab] = useState<'player' | 'opponent' | 'customize'>('player');

  const handleSave = () => {
    sound.playClick('high');
    onSelectTeams(playerTeam, opponentTeam);
    onClose();
  };

  return (
    <div 
      id="team-select-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div 
        id="team-select-card"
        className="w-full max-w-2xl bg-slate-950/95 border border-white/20 rounded-3xl p-6 md:p-8 shadow-2xl flex flex-col gap-6 text-white max-h-[90vh] overflow-y-auto backdrop-blur-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
              <Shield size={24} />
            </div>
            <div>
              <h2 className="font-display text-3xl font-bold tracking-wide glow-text">TEAMS & KITS</h2>
              <p className="text-xs text-white/60 font-tech">Choose your club and opponents</p>
            </div>
          </div>
          <button
            id="close-team-select-btn"
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-cols-3 gap-2 bg-white/5 p-1.5 rounded-2xl border border-white/10">
          <button
            id="tab-your-team-btn"
            onClick={() => {
              sound.playClick('low');
              setActiveTab('player');
            }}
            className={`py-2 rounded-xl text-xs md:text-sm font-tech font-bold transition-all flex items-center justify-center gap-2 ${
              activeTab === 'player' ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30' : 'text-white/60 hover:text-white'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: playerTeam.primaryColor }}></span>
            YOUR TEAM
          </button>

          <button
            id="tab-opponent-team-btn"
            onClick={() => {
              sound.playClick('low');
              setActiveTab('opponent');
            }}
            className={`py-2 rounded-xl text-xs md:text-sm font-tech font-bold transition-all flex items-center justify-center gap-2 ${
              activeTab === 'opponent' ? 'bg-red-500 text-white shadow-lg shadow-red-500/30' : 'text-white/60 hover:text-white'
            }`}
          >
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: opponentTeam.primaryColor }}></span>
            OPPONENT
          </button>

          <button
            id="tab-customize-btn"
            onClick={() => {
              sound.playClick('low');
              setActiveTab('customize');
            }}
            className={`py-2 rounded-xl text-xs md:text-sm font-tech font-bold transition-all flex items-center justify-center gap-2 ${
              activeTab === 'customize' ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/30' : 'text-white/60 hover:text-white'
            }`}
          >
            <Edit2 size={14} />
            CUSTOMIZE
          </button>
        </div>

        {/* Tab Content 1 & 2: Team Selection Grid */}
        {(activeTab === 'player' || activeTab === 'opponent') && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {DEFAULT_TEAMS.map((team) => {
              const isSelected = activeTab === 'player' ? playerTeam.id === team.id : opponentTeam.id === team.id;
              return (
                <div
                  key={team.id}
                  id={`team-card-${team.id}`}
                  onClick={() => {
                    sound.playClick();
                    if (activeTab === 'player') {
                      setPlayerTeam(team);
                    } else {
                      setOpponentTeam(team);
                    }
                  }}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex flex-col items-center text-center gap-2 relative ${
                    isSelected 
                      ? 'bg-white/15 border-emerald-400 shadow-lg shadow-emerald-500/20 scale-102' 
                      : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20'
                  }`}
                >
                  {isSelected && (
                    <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px] font-bold shadow-sm">
                      <Check size={12} />
                    </span>
                  )}

                  {/* Team Crest Icon Badge */}
                  <div 
                    className="w-12 h-12 rounded-2xl flex items-center justify-center font-display text-2xl font-black shadow-md border border-white/20"
                    style={{ backgroundColor: team.primaryColor, color: team.secondaryColor }}
                  >
                    {team.shortName}
                  </div>

                  <div className="flex flex-col">
                    <span className="font-tech text-sm font-bold text-white truncate max-w-[120px]">
                      {team.name}
                    </span>
                    <span className="text-[11px] text-white/50 font-medium">
                      {team.city}
                    </span>
                  </div>

                  {/* Color Swatch Dots */}
                  <div className="flex items-center gap-1 mt-1">
                    <span className="w-3.5 h-3.5 rounded-full border border-black/40 shadow-xs" style={{ backgroundColor: team.primaryColor }} />
                    <span className="w-3.5 h-3.5 rounded-full border border-black/40 shadow-xs" style={{ backgroundColor: team.secondaryColor }} />
                    <span className="w-3.5 h-3.5 rounded-full border border-black/40 shadow-xs" style={{ backgroundColor: team.gkColor }} title="GK Kit" />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Tab Content 3: Kit & Name Customizer */}
        {activeTab === 'customize' && (
          <div className="flex flex-col gap-4 bg-white/5 border border-white/10 rounded-2xl p-5 backdrop-blur-md">
            {/* Team Name Input */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-tech font-bold text-white/80 uppercase tracking-wider">CUSTOM CLUB NAME</label>
              <input
                id="custom-team-name-input"
                type="text"
                maxLength={20}
                value={playerTeam.name}
                onChange={(e) => {
                  const val = e.target.value;
                  const short = val.slice(0, 3).toUpperCase() || 'FC';
                  setPlayerTeam((prev) => ({ ...prev, name: val, shortName: short }));
                }}
                className="px-4 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white font-tech font-bold focus:outline-hidden focus:border-emerald-400"
                placeholder="My Football Club"
              />
            </div>

            {/* Primary Jersey Color Picker */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-tech font-bold text-white/80 uppercase tracking-wider">HOME JERSEY COLOR</label>
              <div className="flex flex-wrap gap-2">
                {PRESET_JERSEY_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => {
                      sound.playClick('low');
                      setPlayerTeam((prev) => ({ ...prev, primaryColor: hex }));
                    }}
                    className={`w-9 h-9 rounded-xl border-2 transition-all ${
                      playerTeam.primaryColor === hex ? 'border-white scale-110 shadow-lg' : 'border-transparent hover:scale-105'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            {/* Goalkeeper Jersey Color Picker */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-tech font-bold text-white/80 uppercase tracking-wider">GOALKEEPER KIT COLOR</label>
              <div className="flex flex-wrap gap-2">
                {PRESET_JERSEY_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => {
                      sound.playClick('low');
                      setPlayerTeam((prev) => ({ ...prev, gkColor: hex }));
                    }}
                    className={`w-9 h-9 rounded-xl border-2 transition-all ${
                      playerTeam.gkColor === hex ? 'border-white scale-110 shadow-lg' : 'border-transparent hover:scale-105'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            {/* Live Kit Preview */}
            <div className="mt-2 p-3 bg-white/5 border border-white/10 rounded-xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div 
                  className="w-10 h-10 rounded-xl flex items-center justify-center font-display text-xl font-bold shadow-md"
                  style={{ backgroundColor: playerTeam.primaryColor, color: playerTeam.secondaryColor }}
                >
                  {playerTeam.shortName}
                </div>
                <div>
                  <div className="font-tech font-bold text-sm text-white">{playerTeam.name}</div>
                  <div className="text-[11px] text-white/50">Customized Ready</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-tech text-white/70">GK Kit:</span>
                <span className="w-5 h-5 rounded-full border border-white/40" style={{ backgroundColor: playerTeam.gkColor }} />
              </div>
            </div>
          </div>
        )}

        {/* Save & Confirm Button */}
        <button
          id="confirm-team-selection-btn"
          onClick={handleSave}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-400 text-white font-display text-2xl font-bold tracking-wider shadow-xl active:scale-98 transition-all border border-emerald-300/30"
        >
          CONFIRM TEAMS
        </button>
      </div>
    </div>
  );
};
