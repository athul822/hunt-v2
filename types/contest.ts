export interface ProximityClue {
  distance: number;
  clue: string;
}

export interface ContestFormData {
  name: string;
  difficulty: string;
  maxParticipants: number;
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
  latitude?: number; // Physical treasure spot (user current location)
  longitude?: number;
  searchLatitude?: number; // Center of the search circle
  searchLongitude?: number;
  radius: number; // in meters
  proximityClues?: ProximityClue[];
}
