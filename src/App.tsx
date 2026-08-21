import React, { useState, useEffect, useRef } from 'react';
import { 
  GameView, 
  PenaltyStage, 
  Team, 
  ShootoutScore, 
  ShotDetails, 
  PlayerStats, 
  GameSettings, 
  ShotResult 
} from './types';
import { DEFAULT_TEAMS } from './utils/teams';
import { 
  loadPlayerStats, 
  recordMatchResult, 
  recordShotStat, 
  resetPlayerStats, 
  loadGameSettings, 
  saveGameSettings 
} from './utils/storage';
import { 
  simulatePenaltyShot, 
  generateOpponentShot, 
  PhysicsSimulationResult 
} from './game/physics';
import { PenaltySceneManager } from './game/sceneManager';
import { sound } from './utils/audio';

import { GameScene } from './components/GameScene';
import { HUD } from './components/HUD';
import { AimReticle } from './components/AimReticle';
import { PowerMeter } from './components/PowerMeter';
import { ResultOverlay } from './components/ResultOverlay';
import { MainMenu } from './components/MainMenu';
import { TeamSelectModal } from './components/TeamSelectModal';
import { HowToPlayModal } from './components/HowToPlayModal';
import { StatsModal } from './components/StatsModal';
import { SettingsModal } from './components/SettingsModal';
import { MatchEndModal } from './components/MatchEndModal';

export default function App() {
  // Navigation & Modals
  const [view, setView] = useState<GameView>('MENU');
  const [modalOpen, setModalOpen] = useState<'none' | 'teams' | 'how_to_play' | 'stats' | 'settings'>('none');

  // Teams & Customization
  const [playerTeam, setPlayerTeam] = useState<Team>(DEFAULT_TEAMS[0]); // London Lions
  const [opponentTeam, setOpponentTeam] = useState<Team>(DEFAULT_TEAMS[1]); // Rio United

  // Persistent Stats & Settings
  const [stats, setStats] = useState<PlayerStats>(() => loadPlayerStats());
  const [settings, setSettings] = useState<GameSettings>(() => loadGameSettings());

  // Shootout Match State
  const [score, setScore] = useState<ShootoutScore>({
    playerGoals: 0,
    opponentGoals: 0,
    playerShots: [],
    opponentShots: [],
    currentRound: 1,
    totalRegularRounds: 5,
    isSuddenDeath: false,
    isPlayerTurn: true,
    winner: null,
  });

  const [stage, setStage] = useState<PenaltyStage>('READY');
  const [currentAim, setCurrentAim] = useState<{ x: number; y: number; height: 'low' | 'medium' | 'high' } | null>(null);
  const [activeResult, setActiveResult] = useState<{ result: PhysicsSimulationResult; isPlayer: boolean } | null>(null);

  // 3D Scene Controller Reference
  const sceneManagerRef = useRef<PenaltySceneManager | null>(null);

  // Update audio settings on load
  useEffect(() => {
    sound.setSettings(settings.soundEnabled, settings.sfxVolume, settings.crowdVolume);
    sound.startAmbientCrowd();
  }, [settings]);

  // Start a fresh match
  const handleStartMatch = () => {
    setScore({
      playerGoals: 0,
      opponentGoals: 0,
      playerShots: [],
      opponentShots: [],
      currentRound: 1,
      totalRegularRounds: 5,
      isSuddenDeath: false,
      isPlayerTurn: true,
      winner: null,
    });
    setActiveResult(null);
    setCurrentAim(null);
    setView('MATCH');
    setStage('AIMING');

    if (sceneManagerRef.current) {
      sceneManagerRef.current.resetToPenaltySpot(false);
      sceneManagerRef.current.updateTeamVisuals(playerTeam, opponentTeam);
    }
  };

  // 1. Lock Aim
  const handleLockAim = (targetX: number, targetY: number, height: 'low' | 'medium' | 'high') => {
    setCurrentAim({ x: targetX, y: targetY, height });
    setStage('POWER');
  };

  // 2. Strike Ball (Player Turn)
  const handlePlayerStrike = (power: number, curve: number) => {
    if (!currentAim || !sceneManagerRef.current) return;

    setStage('RUN_UP');

    const shotDetails: ShotDetails = {
      targetX: currentAim.x,
      targetY: currentAim.y,
      power,
      curve,
      height: currentAim.height,
      speedKph: Math.round(70 + power * 50)
    };

    // Calculate physical trajectory & goalkeeper reaction
    const simResult = simulatePenaltyShot(shotDetails, settings.difficulty, false);

    // Run 3D animation
    sceneManagerRef.current.executeShot(simResult, () => {
      // Record shot stat
      const isGoal = simResult.outcome === 'goal';
      recordShotStat(isGoal, simResult.isTopCorner, simResult.isPanenka);
      setStats(loadPlayerStats());

      // Update Score state
      setScore((prev) => {
        const newPlayerShots = [...prev.playerShots, simResult.outcome];
        const newPlayerGoals = isGoal ? prev.playerGoals + 1 : prev.playerGoals;
        return {
          ...prev,
          playerShots: newPlayerShots,
          playerGoals: newPlayerGoals
        };
      });

      // Show Result banner
      setActiveResult({ result: simResult, isPlayer: true });
      setStage('RESULT');
    });
  };

  // 3. Opponent Strike Turn
  const executeOpponentPenalty = () => {
    if (!sceneManagerRef.current) return;

    setStage('OPPONENT_PREPARE');
    sceneManagerRef.current.resetToPenaltySpot(true);
    sceneManagerRef.current.updateTeamVisuals(opponentTeam, playerTeam);

    setTimeout(() => {
      if (!sceneManagerRef.current) return;

      const oppShot = generateOpponentShot(settings.difficulty);
      const simResult = simulatePenaltyShot(oppShot, settings.difficulty, true);

      setStage('OPPONENT_FLIGHT');
      sceneManagerRef.current.executeShot(simResult, () => {
        const isGoal = simResult.outcome === 'goal';

        setScore((prev) => {
          const newOppShots = [...prev.opponentShots, simResult.outcome];
          const newOppGoals = isGoal ? prev.opponentGoals + 1 : prev.opponentGoals;
          return {
            ...prev,
            opponentShots: newOppShots,
            opponentGoals: newOppGoals
          };
        });

        setActiveResult({ result: simResult, isPlayer: false });
        setStage('RESULT');
      });
    }, 900);
  };

  // 4. Advance to Next Turn / Check Win Conditions
  const handleNextTurn = () => {
    setActiveResult(null);

    // Evaluate Shootout Status
    const pShots = score.playerShots.length;
    const oShots = score.opponentShots.length;
    const pGoals = score.playerGoals;
    const oGoals = score.opponentGoals;

    // A. If player just shot and opponent hasn't taken their turn in this round yet
    if (pShots > oShots) {
      // Check if player has already won before opponent kicks (e.g. impossible to catch up)
      const remainingOpponentKicks = 5 - oShots;
      if (!score.isSuddenDeath && oShots < 5 && pGoals > oGoals + remainingOpponentKicks) {
        finishShootout('player');
        return;
      }
      // Check if opponent cannot win even if they score
      const remainingPlayerKicks = 5 - pShots;
      if (!score.isSuddenDeath && oGoals > pGoals + remainingPlayerKicks) {
        finishShootout('opponent');
        return;
      }

      // Proceed to opponent's kick
      setScore((prev) => ({ ...prev, isPlayerTurn: false }));
      executeOpponentPenalty();
      return;
    }

    // B. Both teams have taken equal number of penalties
    // Check if regular 5 rounds completed
    if (pShots >= 5 && oShots >= 5) {
      if (pGoals > oGoals) {
        finishShootout('player');
        return;
      } else if (oGoals > pGoals) {
        finishShootout('opponent');
        return;
      } else {
        // Tied! Enter / Continue SUDDEN DEATH
        setScore((prev) => ({
          ...prev,
          isSuddenDeath: true,
          currentRound: prev.currentRound + 1,
          isPlayerTurn: true
        }));
        startNextPlayerPenalty();
        return;
      }
    }

    // Check early win in regular rounds after equal kicks
    const remainingKicks = 5 - pShots;
    if (pGoals > oGoals + remainingKicks) {
      finishShootout('player');
      return;
    }
    if (oGoals > pGoals + remainingKicks) {
      finishShootout('opponent');
      return;
    }

    // Next regular round!
    setScore((prev) => ({
      ...prev,
      currentRound: prev.currentRound + 1,
      isPlayerTurn: true
    }));
    startNextPlayerPenalty();
  };

  const startNextPlayerPenalty = () => {
    setCurrentAim(null);
    setStage('AIMING');
    if (sceneManagerRef.current) {
      sceneManagerRef.current.resetToPenaltySpot(false);
      sceneManagerRef.current.updateTeamVisuals(playerTeam, opponentTeam);
    }
  };

  const finishShootout = (winner: 'player' | 'opponent') => {
    setScore((prev) => ({ ...prev, winner }));
    setStage('MATCH_OVER');

    // Update Career Stats
    const updatedStats = recordMatchResult(
      winner === 'player',
      score.playerGoals,
      score.playerShots.length,
      score.opponentGoals
    );
    setStats(updatedStats);
  };

  const handleUpdateSettings = (newSettings: GameSettings) => {
    setSettings(newSettings);
    saveGameSettings(newSettings);
  };

  const handleResetStats = () => {
    const fresh = resetPlayerStats();
    setStats(fresh);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 text-white font-sans select-none">
      {/* Immersive UI Stadium Glow Background Ambient Light */}
      <div className="absolute inset-0 stadium-glow pointer-events-none z-1" />

      {/* 3D WebGL Canvas Layer */}
      <GameScene
        playerTeam={playerTeam}
        opponentTeam={opponentTeam}
        isPlayerTurn={score.isPlayerTurn}
        onSceneReady={(manager) => {
          sceneManagerRef.current = manager;
        }}
      />

      {/* Immersive Camera Vignette Frame */}
      <div className="absolute inset-0 pointer-events-none border-[16px] md:border-[28px] border-slate-950/20 mix-blend-overlay z-15" />

      {/* Main Menu Overlay */}
      {view === 'MENU' && (
        <div className="absolute inset-0 z-30 bg-radial from-slate-900/40 via-slate-950/75 to-slate-950">
          <MainMenu
            playerTeam={playerTeam}
            opponentTeam={opponentTeam}
            stats={stats}
            onStartMatch={handleStartMatch}
            onOpenHowToPlay={() => setModalOpen('how_to_play')}
            onOpenTeamSelect={() => setModalOpen('teams')}
            onOpenStats={() => setModalOpen('stats')}
            onOpenSettings={() => setModalOpen('settings')}
          />
        </div>
      )}

      {/* Active Match HUD & Controls */}
      {view === 'MATCH' && (
        <>
          <HUD
            score={score}
            playerTeam={playerTeam}
            opponentTeam={opponentTeam}
            stage={stage}
            soundEnabled={settings.soundEnabled}
            onToggleSound={() => handleUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled })}
            onOpenSettings={() => setModalOpen('settings')}
            onOpenHowToPlay={() => setModalOpen('how_to_play')}
          />

          {/* Aiming Reticle (Player Turn) */}
          {stage === 'AIMING' && score.isPlayerTurn && (
            <AimReticle
              onLockAim={handleLockAim}
              showAimGuide={settings.showAimGuide}
            />
          )}

          {/* Power Meter (Player Turn) */}
          {stage === 'POWER' && score.isPlayerTurn && currentAim && (
            <PowerMeter
              onStrike={handlePlayerStrike}
              targetHeight={currentAim.height}
            />
          )}

          {/* Goal / Saved / Post / Miss Banner */}
          {stage === 'RESULT' && activeResult && (
            <ResultOverlay
              result={activeResult.result}
              isPlayerKicker={activeResult.isPlayer}
              onNext={handleNextTurn}
            />
          )}

          {/* Match Over Victory / Defeat Modal */}
          {stage === 'MATCH_OVER' && score.winner && (
            <MatchEndModal
              score={score}
              playerTeam={playerTeam}
              opponentTeam={opponentTeam}
              onPlayAgain={handleStartMatch}
              onMainMenu={() => {
                setView('MENU');
                if (sceneManagerRef.current) {
                  sceneManagerRef.current.resetToPenaltySpot(false);
                }
              }}
            />
          )}
        </>
      )}

      {/* Modals */}
      {modalOpen === 'how_to_play' && (
        <HowToPlayModal onClose={() => setModalOpen('none')} />
      )}

      {modalOpen === 'teams' && (
        <TeamSelectModal
          currentTeam={playerTeam}
          currentOpponent={opponentTeam}
          onSelectTeams={(pTeam, oTeam) => {
            setPlayerTeam(pTeam);
            setOpponentTeam(oTeam);
          }}
          onClose={() => setModalOpen('none')}
        />
      )}

      {modalOpen === 'stats' && (
        <StatsModal
          stats={stats}
          onResetStats={handleResetStats}
          onClose={() => setModalOpen('none')}
        />
      )}

      {modalOpen === 'settings' && (
        <SettingsModal
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onClose={() => setModalOpen('none')}
        />
      )}
    </div>
  );
}
