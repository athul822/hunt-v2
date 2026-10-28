export interface ProximityClue {
  distance: number;
  clue: string;
}

export interface Checkpoint {
  order: number;
  label: string;
  latitude: number;
  longitude: number;
  /** Unlock radius in meters (10–100) */
  radius: number;
  /** Clue revealed to the player after verifying this checkpoint */
  clue: string;
  /** 'auto' = proximity popup, 'ar' = AR scan required */
  verificationType: 'auto' | 'ar';
  /** Local URI from image picker (creation-time only) */
  arAnchorImageUri?: string;
  /** Base64 payload for upload (creation-time only) */
  arAnchorImageBase64?: string;
  /** Hosted URL after upload (set by createContest) */
  arAnchorImageUrl?: string;
  /** Text overlaid in AR scene for this checkpoint */
  arText?: string;
}

export interface ContestFormData {
  name: string;
  /** Game mode: single treasure (direct) or multi-checkpoint trail (checkpoint) */
  game_type: 'direct' | 'checkpoint';
  /** Traversal rule for checkpoint mode */
  checkpointOrder?: 'sequential' | 'any';
  /** Ordered list of checkpoints (checkpoint mode only) */
  checkpoints?: Checkpoint[];
  maxParticipants: number;
  /** Main hunt starting clue (unlocked on entering the search zone) */
  clue: string;
  validationType: 'code' | 'ar';
  secretCode?: string;
  secretCodeConfirm?: string;
  arAnchorImageUri?: string;
  arAnchorImageBase64?: string;
  arText?: string;
  arVerified?: boolean;
  treasurePhotoUri?: string;
  treasurePhotoBase64?: string;
  latitude?: number;
  longitude?: number;
  searchLatitude?: number;
  searchLongitude?: number;
  radius: number;
  proximityClues?: ProximityClue[];
}

export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export const DIFFICULTY_CONFIG = {
  easy: {
    key: 'easy' as const,
    label: 'Easy',
    stars: 1,
    color: '#34C759',
    emoji: '🟢',
    description: 'Direct objectives with standard verification.',
  },
  medium: {
    key: 'medium' as const,
    label: 'Medium',
    stars: 2,
    color: '#FF9500',
    emoji: '🟠',
    description: 'Challenging features like AR scanning or multi-waypoint routes.',
  },
  hard: {
    key: 'hard' as const,
    label: 'Hard',
    stars: 3,
    color: '#FF3B30',
    emoji: '🔴',
    description: 'High difficulty with sequential checkpoints or advanced AR discovery.',
  },
} as const;

/**
 * Auto-compute difficulty from the creator's choices.
 * Written to `contests.difficulty` at publish time for display purposes.
 */
export function computeDifficulty(data: Partial<ContestFormData>): DifficultyLevel {
  const isDirect = (data.game_type || 'direct') === 'direct';
  const radius = data.radius ?? 500;

  if (isDirect) {
    const isAr = data.validationType === 'ar';
    // AR verification over large search radius is hard
    if (isAr && radius >= 1500) {
      return 'hard';
    }
    // AR verification or wide 2km+ area is medium
    if (isAr || radius >= 2000) {
      return 'medium';
    }
    return 'easy';
  }

  // checkpoint mode
  const cpCount = data.checkpoints?.length ?? 0;
  const hasArCheckpoint = data.checkpoints?.some((cp) => cp.verificationType === 'ar') ?? false;
  const isSequential = (data.checkpointOrder ?? 'sequential') === 'sequential';

  if (isSequential && (hasArCheckpoint || cpCount >= 4)) {
    return 'hard';
  }
  if (hasArCheckpoint && cpCount >= 3) {
    return 'hard';
  }
  if (cpCount <= 2 && !hasArCheckpoint && data.checkpointOrder === 'any') {
    return 'easy';
  }
  return 'medium';
}

