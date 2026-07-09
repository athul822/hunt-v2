export interface ContestFormData {
  name: string;
  difficulty: string;
  maxParticipants: number;
  clue: string;
  secretCode: string;
  secretCodeConfirm: string;
  treasurePhotoUri?: string;
  latitude?: number;
  longitude?: number;
  radius: number; // in meters
}
