export type Difficulty = 'easy' | 'normal' | 'hard' | 'world_class';

export type GameView = 
  | 'MENU' 
  | 'MATCH' 
  | 'HOW_TO_PLAY' 
  | 'SETTINGS' 
  | 'STATS' 
  | 'TEAM_SELECT';

export type PenaltyStage = 
  | 'READY'            // Camera centers, referee whistles, player approaches
  | 'AIMING'           // Player aiming reticle on goal
  | 'POWER'            // Power bar oscillating, waiting for strike timing
  | 'RUN_UP'           // Kicker strides to ball
  | 'FLIGHT'           // Ball in air, goalkeeper dives in real-time
  | 'RESULT'           // Goal, Saved, Post, Miss banner with crowd reaction
  | 'OPPONENT_PREPARE' // Opponent kicker sets up
  | 'OPPONENT_FLIGHT'  // Opponent shoots at player's goal
  | 'MATCH_OVER';      // Shootout decided

export type ShotResult = 'goal' | 'save' | 'post' | 'crossbar' | 'miss';

export interface ShotDetails {
  targetX: number;     // Normalized goal X (-1.0 left post to 1.0 right post, outer is miss)
  targetY: number;     // Normalized goal Y (0.0 ground to 1.0 crossbar, >1.0 over bar)
  power: number;       // 0 to 1
  curve: number;       // -1 (curl left) to +1 (curl right)
  height: 'low' | 'medium' | 'high';
  speedKph: number;
}

export interface Team {
  id: string;
  name: string;
  shortName: string;
  city: string;
  primaryColor: string;    // Hex
  secondaryColor: string;  // Hex
  accentColor: string;     // Hex
  gkColor: string;         // Hex
  pattern: 'stripes' | 'solid' | 'sash' | 'halves';
  badgeIcon: string;       // Lucide icon name or crest style
}

export interface ShootoutScore {
  playerGoals: number;
  opponentGoals: number;
  playerShots: (ShotResult | null)[];
  opponentShots: (ShotResult | null)[];
  currentRound: number;
  totalRegularRounds: number;
  isSuddenDeath: boolean;
  isPlayerTurn: boolean; // true = user shooting; false = opponent shooting
  winner: 'player' | 'opponent' | null;
}

export interface PlayerStats {
  matchesPlayed: number;
  matchesWon: number;
  matchesLost: number;
  goalsScored: number;
  penaltiesTaken: number;
  penaltiesSavedAgainstUser: number;
  cleanSheets: number;
  currentStreak: number;
  bestStreak: number;
  topCornersHit: number;
  panenkasScored: number;
}

export interface GameSettings {
  soundEnabled: boolean;
  sfxVolume: number;
  crowdVolume: number;
  difficulty: Difficulty;
  cameraShake: boolean;
  reducedMotion: boolean;
  showAimGuide: boolean;
  manualGoalkeeperMode: boolean; // Optional feature: player can try to dive during opponent turn
}
