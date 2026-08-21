import { PlayerStats, GameSettings, Difficulty } from '../types';

const STATS_KEY = 'penalty_shootout_stats_v1';
const SETTINGS_KEY = 'penalty_shootout_settings_v1';

export const DEFAULT_STATS: PlayerStats = {
  matchesPlayed: 0,
  matchesWon: 0,
  matchesLost: 0,
  goalsScored: 0,
  penaltiesTaken: 0,
  penaltiesSavedAgainstUser: 0,
  cleanSheets: 0,
  currentStreak: 0,
  bestStreak: 0,
  topCornersHit: 0,
  panenkasScored: 0,
};

export const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  sfxVolume: 0.8,
  crowdVolume: 0.6,
  difficulty: 'normal',
  cameraShake: true,
  reducedMotion: false,
  showAimGuide: true,
  manualGoalkeeperMode: false,
};

export function loadPlayerStats(): PlayerStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return { ...DEFAULT_STATS };
    return { ...DEFAULT_STATS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_STATS };
  }
}

export function savePlayerStats(stats: PlayerStats): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore quota errors
  }
}

export function recordMatchResult(won: boolean, goalsInMatch: number, totalPenaltiesInMatch: number, opponentGoals: number): PlayerStats {
  const stats = loadPlayerStats();
  stats.matchesPlayed += 1;
  if (won) {
    stats.matchesWon += 1;
    stats.currentStreak += 1;
    if (stats.currentStreak > stats.bestStreak) {
      stats.bestStreak = stats.currentStreak;
    }
  } else {
    stats.matchesLost += 1;
    stats.currentStreak = 0;
  }
  if (opponentGoals === 0) {
    stats.cleanSheets += 1;
  }
  stats.goalsScored += goalsInMatch;
  stats.penaltiesTaken += totalPenaltiesInMatch;
  savePlayerStats(stats);
  return stats;
}

export function recordShotStat(isGoal: boolean, isCorner: boolean, isPanenka: boolean): void {
  const stats = loadPlayerStats();
  if (!isGoal) {
    stats.penaltiesSavedAgainstUser += 1;
  }
  if (isGoal && isCorner) {
    stats.topCornersHit += 1;
  }
  if (isGoal && isPanenka) {
    stats.panenkasScored += 1;
  }
  savePlayerStats(stats);
}

export function resetPlayerStats(): PlayerStats {
  savePlayerStats(DEFAULT_STATS);
  return { ...DEFAULT_STATS };
}

export function loadGameSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveGameSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}
