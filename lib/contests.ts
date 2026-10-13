import { supabase } from './supabase';
import { ContestFormData, Checkpoint, computeDifficulty } from '@/types/contest';

/**
 * Uploads an image file to freeimage.host for testing.
 * Accepts either a base64 string or a local file URI (fallback).
 */
export async function uploadImage(sourceData: string): Promise<string> {
  if (!sourceData) throw new Error('Image data source is required');

  const apiKey = '6d207e02198a847aa98d0a2a901485a5';
  const apiUrl = 'https://freeimage.host/api/1/upload';

  let base64Data = sourceData;

  if (base64Data.startsWith('data:') || (!base64Data.startsWith('file:') && !base64Data.startsWith('content:'))) {
    base64Data = base64Data.replace(/^data:image\/\w+;base64,/, '');
  } else {
    console.log('Falling back to local file URI fetch:', sourceData.substring(0, 50));
    const response = await fetch(base64Data);
    const blob = await response.blob();
    const base64Image = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    base64Data = base64Image.replace(/^data:image\/\w+;base64,/, '');
  }

  const formData = new FormData();
  formData.append('key', apiKey);
  formData.append('source', base64Data);
  formData.append('format', 'json');

  const uploadResponse = await fetch(apiUrl, {
    method: 'POST',
    body: formData,
    headers: { 'Accept': 'application/json' },
  });

  if (!uploadResponse.ok) {
    const errorText = await uploadResponse.text();
    console.error('Freeimage upload failed:', uploadResponse.status, errorText);
    throw new Error(`Failed to upload image: ${uploadResponse.statusText}`);
  }

  const result = await uploadResponse.json();
  if (result?.image?.url) return result.image.url;
  console.error('Freeimage response format invalid:', result);
  throw new Error('Invalid upload response format from image host');
}

/**
 * Saves a new contest in the Supabase contests table.
 * Handles image uploads for treasure photo, main AR anchor, and per-checkpoint AR anchors.
 */
export async function createContest(
  formData: ContestFormData,
  creatorId: string
): Promise<any> {
  if (!creatorId) throw new Error('Creator ID is required to publish a contest');
  if (!formData.treasurePhotoUri) throw new Error('Treasure photo is required');
  if (!formData.latitude || !formData.longitude) throw new Error('Treasure coordinates are required');
  if (!formData.searchLatitude || !formData.searchLongitude) throw new Error('Search center coordinates are required');

  // 1. Upload treasure photo
  console.log('Uploading treasure photo...');
  const treasurePhotoUrl = await uploadImage(formData.treasurePhotoBase64 || formData.treasurePhotoUri);

  // 2. Upload main AR anchor image (if direct hunt with AR validation)
  let arAnchorImageUrl: string | undefined;
  if (formData.validationType === 'ar') {
    const targetSource = formData.arAnchorImageBase64 || formData.arAnchorImageUri;
    if (targetSource) {
      console.log('Uploading main AR anchor photo...');
      arAnchorImageUrl = await uploadImage(targetSource);
    }
  }

  // 3. Upload per-checkpoint AR anchor images (checkpoint hunt only)
  let resolvedCheckpoints: Checkpoint[] | undefined;
  if (formData.game_type === 'checkpoint' && formData.checkpoints?.length) {
    console.log('Uploading checkpoint AR images...');
    resolvedCheckpoints = await Promise.all(
      formData.checkpoints.map(async (cp) => {
        if (cp.verificationType === 'ar') {
          const src = cp.arAnchorImageBase64 || cp.arAnchorImageUri;
          if (src) {
            const url = await uploadImage(src);
            return { ...cp, arAnchorImageUrl: url, arAnchorImageUri: undefined, arAnchorImageBase64: undefined };
          }
        }
        // Strip local fields before saving
        const { arAnchorImageUri, arAnchorImageBase64, ...rest } = cp;
        return rest;
      })
    );
  }

  // 4. Auto-compute difficulty from creator choices
  const difficulty = computeDifficulty(formData);

  // 5. Build DB payload
  const contestInsert = {
    name: formData.name,
    difficulty,
    game_type: formData.game_type,
    checkpoint_order: formData.game_type === 'checkpoint' ? (formData.checkpointOrder ?? 'sequential') : null,
    checkpoints: resolvedCheckpoints ?? null,
    max_participants: formData.maxParticipants,
    clue: formData.clue,
    validation_type: formData.validationType,
    secret_code: formData.validationType === 'code' ? formData.secretCode : null,
    ar_anchor_image_url: arAnchorImageUrl || null,
    ar_text: formData.validationType === 'ar' ? formData.arText : null,
    ar_verified: formData.validationType === 'ar' ? formData.arVerified : false,
    treasure_photo_url: treasurePhotoUrl,
    latitude: formData.latitude,
    longitude: formData.longitude,
    search_latitude: formData.searchLatitude,
    search_longitude: formData.searchLongitude,
    radius: formData.radius,
    creator_id: creatorId,
    status: 'active',
    proximity_clues: formData.proximityClues || null,
  };

  console.log('Saving contest to Supabase...', { name: contestInsert.name, game_type: contestInsert.game_type });
  const { data, error } = await supabase
    .from('contests')
    .insert([contestInsert])
    .select()
    .single();

  if (error) {
    console.error('Error inserting contest:', error);
    throw error;
  }

  return data;
}
