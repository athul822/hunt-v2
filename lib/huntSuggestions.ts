import * as Location from 'expo-location';
import { ContestFormData } from '@/types/contest';

const LANDMARK_KEYWORDS = [
  'fountain', 'statue', 'bridge', 'monument', 'tower', 'clock', 'church',
  'temple', 'castle', 'palace', 'gate', 'arch', 'square', 'plaza', 'court',
  'hall', 'library', 'museum', 'theatre', 'theater', 'station', 'bench',
  'tree', 'oak', 'pond', 'lake', 'river', 'pier', 'harbor', 'alley',
  'avenue', 'rooftop', 'stairs', 'wall', 'canopy', 'vault', 'tunnel',
  'secret', 'stone', 'pillar', 'garden', 'park', 'courtyard', 'path',
  'trail', 'hill', 'boulder', 'lantern', 'ruins', 'pavilion', 'sanctuary',
  'compass', 'passage', 'crypt', 'bell', 'monolith', 'market', 'metro',
];

/**
 * Reverse geocodes the given GPS coordinates to find a human-readable neighborhood/city/street name.
 */
export async function fetchPlaceName(latitude?: number, longitude?: number): Promise<string | null> {
  if (!latitude || !longitude) return null;
  try {
    const results = await Location.reverseGeocodeAsync({ latitude, longitude });
    if (results && results.length > 0) {
      const first = results[0];
      const candidates = [
        first.name,
        first.street,
        first.district,
        first.subregion,
        first.city,
      ].filter((val): val is string => Boolean(val && val.trim().length > 1 && !/^\d+$/.test(val.trim())));

      if (candidates.length > 0) {
        return candidates[0].trim();
      }
    }
  } catch (error) {
    console.log('Reverse geocoding not available or failed:', error);
  }
  return null;
}

function extractKeywords(text?: string): string[] {
  if (!text) return [];
  const lower = text.toLowerCase();
  const matched: string[] = [];
  for (const word of LANDMARK_KEYWORDS) {
    if (new RegExp(`\\b${word}\\b`, 'i').test(lower)) {
      matched.push(word.charAt(0).toUpperCase() + word.slice(1));
    }
  }
  return matched;
}

function cleanTitle(str: string): string {
  const cleaned = str.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= 50) return cleaned;
  return cleaned.substring(0, 50).trim();
}

/**
 * Generates an array of creative, tailored hunt names based on:
 * - GPS place name (street/district/city)
 * - Game type (direct vs checkpoint)
 * - Checkpoint names
 * - Clue keywords (landmarks/objects)
 * - Validation type (secret code vs AR scan)
 */
export function generateHuntSuggestions(
  formData: Partial<ContestFormData>,
  placeName?: string | null,
  seed = 0
): string[] {
  const suggestions: string[] = [];
  const place = placeName ? placeName.trim() : null;

  const isCheckpoint = formData.game_type === 'checkpoint';
  const isAr = formData.validationType === 'ar';
  const checkpoints = formData.checkpoints || [];
  const cpLabels = checkpoints.map((c) => c.label?.trim()).filter(Boolean);

  const clueKeywords = extractKeywords(formData.clue);

  const gameStyleWords = isCheckpoint
    ? ['Trail', 'Expedition', 'Odyssey', 'Wayfinder', 'Circuit', 'Trek', 'Quest']
    : ['Cache', 'Dash', 'Bounty', 'Vault', 'Drop', 'Search', 'Mystery'];

  const valWords = isAr
    ? ['AR Portal', 'Vision Quest', 'Hologram', 'Cyber Lens', 'Matrix']
    : ['Cipher', 'Secret Code', 'Cryptic', 'Decryption', 'Key'];

  // 1. Place-based suggestions if place name is available
  if (place) {
    if (clueKeywords.length > 0) {
      suggestions.push(`${place} ${clueKeywords[0]} Mystery`);
      suggestions.push(`The ${place} ${clueKeywords[0]} ${gameStyleWords[(seed + 1) % gameStyleWords.length]}`);
    }
    suggestions.push(`${place} ${gameStyleWords[seed % gameStyleWords.length]}`);
    suggestions.push(`The ${place} ${valWords[seed % valWords.length]}`);
    suggestions.push(`Lost in ${place}`);
    suggestions.push(`${place} Secret ${gameStyleWords[(seed + 2) % gameStyleWords.length]}`);
  }

  // 2. Checkpoint-based suggestions (if checkpoints exist)
  if (cpLabels.length > 0) {
    const firstCp = cpLabels[0];
    const lastCp = cpLabels.length > 1 ? cpLabels[cpLabels.length - 1] : null;
    suggestions.push(`The ${firstCp} ${gameStyleWords[(seed + 3) % gameStyleWords.length]}`);
    if (lastCp && firstCp !== lastCp) {
      suggestions.push(`${firstCp} to ${lastCp} ${isCheckpoint ? 'Trail' : 'Quest'}`);
    }
    suggestions.push(`${firstCp} ${valWords[(seed + 1) % valWords.length]}`);
  }

  // 3. Clue keyword based suggestions
  if (clueKeywords.length > 0) {
    for (const kw of clueKeywords.slice(0, 3)) {
      suggestions.push(`The ${kw} ${gameStyleWords[(seed + 4) % gameStyleWords.length]}`);
      suggestions.push(`Secret of the ${kw}`);
      suggestions.push(`The Whispering ${kw}`);
      suggestions.push(`${kw} ${valWords[(seed + 2) % valWords.length]}`);
    }
  }

  // 4. Mode & Validation specific combinations
  if (isAr) {
    suggestions.push(place ? `${place} AR Vision Quest` : 'The AR Vision Odyssey');
    suggestions.push('Holo Target Hunt');
    suggestions.push('The Cyber Portal Trail');
  } else {
    suggestions.push(place ? `${place} Cryptic Cipher` : 'The Secret Code Dash');
    suggestions.push('Operation Keymaster');
    suggestions.push('The Master Decryption');
  }

  // 5. Classic adventure ideas
  const classicTemplates = [
    'The Golden Relic Quest',
    'Midnight Explorer Trail',
    'The Phantom Cache',
    'Urban Wayfinder Mystery',
    'Shadows & Secrets',
    'The Lost Compass',
    'Echoes of the City',
    'The Hidden Legacy',
    'The Rogue Treasure Hunt',
  ];

  for (let i = 0; i < classicTemplates.length; i++) {
    const idx = (i + seed) % classicTemplates.length;
    suggestions.push(classicTemplates[idx]);
  }

  // Deduplicate and filter length
  const unique = Array.from(new Set(suggestions.map(cleanTitle))).filter(
    (s) => s.length >= 3 && s.length <= 50
  );

  const offset = seed % Math.max(1, unique.length);
  const rotated = [...unique.slice(offset), ...unique.slice(0, offset)];
  return rotated.slice(0, 8);
}
