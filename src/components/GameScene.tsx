import React, { useEffect, useRef } from 'react';
import { PenaltySceneManager } from '../game/sceneManager';
import { PhysicsSimulationResult } from '../game/physics';
import { Team } from '../types';

interface GameSceneProps {
  playerTeam: Team;
  opponentTeam: Team;
  isPlayerTurn: boolean;
  onSceneReady: (manager: PenaltySceneManager) => void;
}

export const GameScene: React.FC<GameSceneProps> = ({
  playerTeam,
  opponentTeam,
  isPlayerTurn,
  onSceneReady
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const managerRef = useRef<PenaltySceneManager | null>(null);

  useEffect(() => {
    if (!mountRef.current) return;

    const manager = new PenaltySceneManager(mountRef.current);
    managerRef.current = manager;
    onSceneReady(manager);

    return () => {
      manager.destroy();
      managerRef.current = null;
    };
  }, []);

  // Update kits and camera when turn or teams change
  useEffect(() => {
    if (!managerRef.current) return;
    if (isPlayerTurn) {
      managerRef.current.updateTeamVisuals(playerTeam, opponentTeam);
    } else {
      managerRef.current.updateTeamVisuals(opponentTeam, playerTeam);
    }
  }, [playerTeam, opponentTeam, isPlayerTurn]);

  return (
    <div 
      id="canvas-container"
      ref={mountRef} 
      className="absolute inset-0 w-full h-full overflow-hidden select-none touch-none"
    />
  );
};
