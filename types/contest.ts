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

/**
 * Auto-compute difficulty from the creator's choices.
 * Written to `contests.difficulty` at publish time for display purposes.
 */
export function computeDifficulty(data: ContestFormData): 'easy' | 'medium' | 'hard' {
  if (data.game_type === 'direct') {
    return data.validationType === 'ar' ? 'medium' : 'easy';
  }
  // checkpoint mode
  const cpCount = data.checkpoints?.length ?? 0;
  const hasArCheckpoint = data.checkpoints?.some((cp) => cp.verificationType === 'ar') ?? false;
  if (data.checkpointOrder === 'sequential' && (hasArCheckpoint || cpCount >= 4)) {
    return 'hard';
  }
  return 'medium';
}
