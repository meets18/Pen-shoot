import { Difficulty, ShotDetails, ShotResult } from '../types';

export const GOAL_WIDTH = 7.32;
export const GOAL_HEIGHT = 2.44;
export const POST_RADIUS = 0.08;
export const BALL_RADIUS = 0.22;
export const PENALTY_SPOT_Z = 11.0;
export const GOAL_DEPTH = 2.0;

export interface TrajectoryPoint {
  x: number;
  y: number;
  z: number;
  time: number;
}

export interface GoalkeeperDecision {
  diveType: 
    | 'DIVE_HIGH_LEFT' 
    | 'DIVE_MID_LEFT' 
    | 'DIVE_LOW_LEFT' 
    | 'DIVE_HIGH_RIGHT' 
    | 'DIVE_MID_RIGHT' 
    | 'DIVE_LOW_RIGHT' 
    | 'JUMP_CENTER' 
    | 'CROUCH_CENTER' 
    | 'STAY_CENTER'
    | 'WRONG_WAY_LEFT'
    | 'WRONG_WAY_RIGHT';
  targetX: number; // Target hand/body position X at goal line
  targetY: number; // Target hand/body position Y at goal line
  reachRadius: number; // Catch/parry radius
  reactionDelay: number; // seconds
  diveDuration: number; // seconds
  successProbability: number;
}

export interface PhysicsSimulationResult {
  outcome: ShotResult;
  trajectory: TrajectoryPoint[];
  flightDuration: number;
  impactPoint: { x: number; y: number; z: number };
  goalkeeperDecision: GoalkeeperDecision;
  reboundVelocity?: { x: number; y: number; z: number };
  isTopCorner: boolean;
  isPanenka: boolean;
}

/**
 * Calculates physical trajectory and resolves goal/save/post/miss.
 */
export function simulatePenaltyShot(
  shot: ShotDetails,
  difficulty: Difficulty,
  isOpponent: boolean = false
): PhysicsSimulationResult {
  // 1. Calculate base target at goal plane (Z = 0)
  // targetX in [-1, 1] maps to goal width [-3.66, +3.66] + margins
  const halfWidth = GOAL_WIDTH / 2;
  const goalHeight = GOAL_HEIGHT;

  // Add slight inaccuracy variance if power is very high or very low
  let accuracyVarianceX = 0;
  let accuracyVarianceY = 0;

  if (shot.power > 0.85) {
    // Overpowered shot has higher chance of spraying or rising
    const overPowerFactor = (shot.power - 0.85) / 0.15;
    accuracyVarianceX = (Math.random() - 0.5) * 0.7 * overPowerFactor;
    accuracyVarianceY = (Math.random() * 0.6 + 0.1) * overPowerFactor; // climbs
  } else if (shot.power < 0.25) {
    // Underpowered shot drops and slows
    accuracyVarianceY = -0.3 * (1 - shot.power / 0.25);
  }

  // Raw world target at Z = 0
  let worldTargetX = shot.targetX * (halfWidth + 0.5) + accuracyVarianceX;
  let worldTargetY = shot.targetY * (goalHeight + 0.4) + accuracyVarianceY;
  worldTargetY = Math.max(BALL_RADIUS, worldTargetY);

  // Speed in m/s (approx 18 m/s [65 km/h] to 34 m/s [122 km/h])
  const speed = 18 + shot.power * 16;
  const distance = Math.sqrt(PENALTY_SPOT_Z * PENALTY_SPOT_Z + worldTargetX * worldTargetX);
  const flightDuration = Math.max(0.38, distance / speed);

  const isPanenka = shot.power < 0.38 && shot.targetY > 0.4 && Math.abs(shot.targetX) < 0.35;
  const isTopCorner = Math.abs(shot.targetX) > 0.65 && shot.targetY > 0.7;

  // 2. Goalkeeper AI logic
  const gkDecision = calculateGoalkeeperAI(
    worldTargetX, 
    worldTargetY, 
    shot.power, 
    flightDuration, 
    difficulty,
    isOpponent
  );

  // 3. Collision & Outcome Evaluation
  // Generate curve arc trajectory points
  const points: TrajectoryPoint[] = [];
  const steps = 60;
  
  // Arch calculation: higher arc for high shot or panenka
  const arcPeak = isPanenka ? 2.2 : (worldTargetY * 0.3 + (1 - shot.power) * 0.4);

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const time = t * flightDuration;
    
    // Z moves linearly from 11.0 to 0.0
    const z = PENALTY_SPOT_Z * (1 - t);
    
    // X moves with subtle curve
    const curveOffset = Math.sin(t * Math.PI) * shot.curve * 0.6;
    const x = t * worldTargetX + curveOffset;

    // Y uses quadratic bezier arc with gravity influence
    const yStart = BALL_RADIUS;
    const yEnd = worldTargetY;
    const yControl = (yStart + yEnd) / 2 + arcPeak;
    const y = (1 - t) * (1 - t) * yStart + 2 * (1 - t) * t * yControl + t * t * yEnd;

    points.push({ x, y, z, time });
  }

  // Goal boundary evaluation
  const postLeft = -halfWidth;
  const postRight = halfWidth;
  const barTop = goalHeight;
  const postTolerance = POST_RADIUS + BALL_RADIUS;

  let outcome: ShotResult = 'goal';
  let reboundVelocity: { x: number; y: number; z: number } | undefined;
  const impactPoint = { x: worldTargetX, y: worldTargetY, z: 0 };

  // Check Post / Bar collisions first
  const hitLeftPost = Math.abs(worldTargetX - postLeft) < postTolerance && worldTargetY <= barTop + 0.1;
  const hitRightPost = Math.abs(worldTargetX - postRight) < postTolerance && worldTargetY <= barTop + 0.1;
  const hitCrossbar = Math.abs(worldTargetY - barTop) < postTolerance && worldTargetX >= postLeft - 0.1 && worldTargetX <= postRight + 0.1;

  if (hitLeftPost) {
    outcome = 'post';
    reboundVelocity = { x: 5 + Math.random() * 3, y: 2 + Math.random() * 2, z: 6 + Math.random() * 4 };
  } else if (hitRightPost) {
    outcome = 'post';
    reboundVelocity = { x: -5 - Math.random() * 3, y: 2 + Math.random() * 2, z: 6 + Math.random() * 4 };
  } else if (hitCrossbar) {
    outcome = 'crossbar';
    reboundVelocity = { x: (Math.random() - 0.5) * 4, y: 1 + Math.random() * 2, z: 7 + Math.random() * 3 };
  } else if (
    worldTargetX < postLeft - postTolerance ||
    worldTargetX > postRight + postTolerance ||
    worldTargetY > barTop + postTolerance ||
    worldTargetY < 0
  ) {
    outcome = 'miss';
  } else {
    // Inside goal frame! Check Goalkeeper Save interception
    const gkReachDist = Math.sqrt(
      Math.pow(worldTargetX - gkDecision.targetX, 2) +
      Math.pow(worldTargetY - gkDecision.targetY, 2)
    );

    // Can goalkeeper intercept?
    // Take into account GK reaction delay vs ball arrival time
    const effectiveDiveTime = flightDuration - gkDecision.reactionDelay;
    const canReachInTime = effectiveDiveTime >= gkDecision.diveDuration * 0.7;

    if (canReachInTime && gkReachDist <= gkDecision.reachRadius) {
      outcome = 'save';
      // Deflection trajectory
      const deflectDirX = (worldTargetX - gkDecision.targetX) >= 0 ? 3 : -3;
      reboundVelocity = { x: deflectDirX, y: 3, z: 4 };
    } else {
      outcome = 'goal';
    }
  }

  return {
    outcome,
    trajectory: points,
    flightDuration,
    impactPoint,
    goalkeeperDecision: gkDecision,
    reboundVelocity,
    isTopCorner,
    isPanenka
  };
}

/**
 * Intelligent Goalkeeper reaction & dive model
 */
function calculateGoalkeeperAI(
  targetX: number,
  targetY: number,
  shotPower: number,
  flightDuration: number,
  difficulty: Difficulty,
  isOpponent: boolean
): GoalkeeperDecision {
  // Difficulty parameters
  let correctGuessProb: number;
  let reactionDelay: number;
  let reachRadius: number;

  switch (difficulty) {
    case 'easy':
      correctGuessProb = 0.40;
      reactionDelay = 0.22;
      reachRadius = 1.05;
      break;
    case 'normal':
      correctGuessProb = 0.60;
      reactionDelay = 0.15;
      reachRadius = 1.25;
      break;
    case 'hard':
      correctGuessProb = 0.75;
      reactionDelay = 0.08;
      reachRadius = 1.45;
      break;
    case 'world_class':
      correctGuessProb = 0.88;
      reactionDelay = 0.04;
      reachRadius = 1.60;
      break;
  }

  // If opponent is shooting at user's goalie, make user goalie have standard balanced reaction
  if (isOpponent) {
    correctGuessProb = 0.50;
    reactionDelay = 0.12;
    reachRadius = 1.30;
  }

  const isLeft = targetX < -0.4;
  const isRight = targetX > 0.4;
  const isCenter = !isLeft && !isRight;

  const isHigh = targetY > 1.6;
  const isLow = targetY < 0.9;
  const isMid = !isHigh && !isLow;

  const guessesCorrectly = Math.random() < correctGuessProb;

  let diveType: GoalkeeperDecision['diveType'] = 'STAY_CENTER';
  let targetGkX = 0;
  let targetGkY = 1.1; // Default standing waist height

  if (guessesCorrectly) {
    if (isLeft) {
      if (isHigh) {
        diveType = 'DIVE_HIGH_LEFT';
        targetGkX = -2.7;
        targetGkY = 2.0;
      } else if (isLow) {
        diveType = 'DIVE_LOW_LEFT';
        targetGkX = -2.8;
        targetGkY = 0.4;
      } else {
        diveType = 'DIVE_MID_LEFT';
        targetGkX = -2.5;
        targetGkY = 1.2;
      }
    } else if (isRight) {
      if (isHigh) {
        diveType = 'DIVE_HIGH_RIGHT';
        targetGkX = 2.7;
        targetGkY = 2.0;
      } else if (isLow) {
        diveType = 'DIVE_LOW_RIGHT';
        targetGkX = 2.8;
        targetGkY = 0.4;
      } else {
        diveType = 'DIVE_MID_RIGHT';
        targetGkX = 2.5;
        targetGkY = 1.2;
      }
    } else {
      // Center shot
      if (isHigh) {
        diveType = 'JUMP_CENTER';
        targetGkX = 0;
        targetGkY = 2.1;
      } else if (isLow) {
        diveType = 'CROUCH_CENTER';
        targetGkX = 0;
        targetGkY = 0.5;
      } else {
        diveType = 'STAY_CENTER';
        targetGkX = 0;
        targetGkY = 1.2;
      }
    }
  } else {
    // Guessed wrong side or delayed
    const wrongSide = Math.random() > 0.5 ? 'left' : 'right';
    if (wrongSide === 'left') {
      diveType = 'WRONG_WAY_LEFT';
      targetGkX = -2.5;
      targetGkY = 1.0;
    } else {
      diveType = 'WRONG_WAY_RIGHT';
      targetGkX = 2.5;
      targetGkY = 1.0;
    }
  }

  // Very high speed shots reduce reach slightly
  if (shotPower > 0.8) {
    reachRadius *= 0.88;
  }

  return {
    diveType,
    targetX: targetGkX,
    targetY: targetGkY,
    reachRadius,
    reactionDelay,
    diveDuration: 0.42,
    successProbability: guessesCorrectly ? 0.75 : 0.05
  };
}

/**
 * Generate a realistic AI opponent shot
 */
export function generateOpponentShot(difficulty: Difficulty): ShotDetails {
  // Opponent selects an area with slight bias towards corners or center based on difficulty
  const pick = Math.random();
  let targetX = 0;
  let targetY = 0;
  let power = 0.65 + Math.random() * 0.25;

  if (difficulty === 'easy') {
    // Easy AI shoots more central and with lower power
    targetX = (Math.random() - 0.5) * 1.2;
    targetY = 0.2 + Math.random() * 0.5;
    power = 0.5 + Math.random() * 0.2;
  } else if (difficulty === 'world_class') {
    // World Class AI goes for corners with high power
    const isLeft = Math.random() > 0.5;
    targetX = (isLeft ? -0.8 : 0.8) + (Math.random() - 0.5) * 0.2;
    targetY = 0.3 + Math.random() * 0.6;
    power = 0.75 + Math.random() * 0.2;
  } else {
    // Normal / Hard
    if (pick < 0.4) {
      targetX = -0.7 + (Math.random() - 0.5) * 0.3; // Left corner
    } else if (pick < 0.8) {
      targetX = 0.7 + (Math.random() - 0.5) * 0.3;  // Right corner
    } else {
      targetX = (Math.random() - 0.5) * 0.4;        // Center
    }
    targetY = 0.2 + Math.random() * 0.7;
  }

  const height: ShotDetails['height'] = targetY > 0.65 ? 'high' : (targetY < 0.35 ? 'low' : 'medium');
  const curve = (Math.random() - 0.5) * 0.6;
  const speedKph = Math.round(75 + power * 45);

  return {
    targetX,
    targetY,
    power,
    curve,
    height,
    speedKph
  };
}
