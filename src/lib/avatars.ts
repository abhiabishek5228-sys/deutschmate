export type CuratedAvatarId =
  | 'dm_brandenburg'
  | 'dm_owl'
  | 'dm_eagle'
  | 'dm_compass'
  | 'dm_scholar'
  | 'dm_cafe'
  | 'dm_alps'
  | 'dm_rocket'
  | 'dm_fox'
  | 'dm_initial';

export interface CuratedAvatarOption {
  id: CuratedAvatarId;
  label: string;
  tagline: string;
  accentHex: string;
  bgGradient: string;
}

export const DEFAULT_AVATAR_ID: CuratedAvatarId = 'dm_brandenburg';

export const CURATED_AVATARS: readonly CuratedAvatarOption[] = [
  {
    id: 'dm_brandenburg',
    label: 'Brandenburg',
    tagline: 'Berlin Landmark',
    accentHex: '#60A5FA',
    bgGradient: 'linear-gradient(135deg, #0F172A 0%, #1D4ED8 55%, #0284C7 100%)',
  },
  {
    id: 'dm_owl',
    label: 'Eule Scholar',
    tagline: 'Grammar Wisdom',
    accentHex: '#A78BFA',
    bgGradient: 'linear-gradient(135deg, #1E1B4B 0%, #4338CA 55%, #0EA5E9 100%)',
  },
  {
    id: 'dm_eagle',
    label: 'Adler Crest',
    tagline: 'Focus & Precision',
    accentHex: '#FBBF24',
    bgGradient: 'linear-gradient(135deg, #111827 0%, #1E3A8A 60%, #B45309 100%)',
  },
  {
    id: 'dm_compass',
    label: 'Kompass',
    tagline: 'Pathfinder',
    accentHex: '#34D399',
    bgGradient: 'linear-gradient(135deg, #042F2E 0%, #0F766E 55%, #2563EB 100%)',
  },
  {
    id: 'dm_scholar',
    label: 'Leseratte',
    tagline: 'Vocab Collector',
    accentHex: '#C4B5FD',
    bgGradient: 'linear-gradient(135deg, #2E1065 0%, #6D28D9 60%, #2563EB 100%)',
  },
  {
    id: 'dm_cafe',
    label: 'Kaffeehaus',
    tagline: 'Daily Dialogue',
    accentHex: '#FCD34D',
    bgGradient: 'linear-gradient(135deg, #1C1917 0%, #78350F 55%, #1D4ED8 100%)',
  },
  {
    id: 'dm_alps',
    label: 'Alpengipfel',
    tagline: 'CEFR Climber',
    accentHex: '#38BDF8',
    bgGradient: 'linear-gradient(135deg, #082F49 0%, #0369A1 55%, #4F46E5 100%)',
  },
  {
    id: 'dm_rocket',
    label: 'Rakete',
    tagline: 'Fast Fluency',
    accentHex: '#F472B6',
    bgGradient: 'linear-gradient(135deg, #1E1B4B 0%, #7E22CE 55%, #2563EB 100%)',
  },
  {
    id: 'dm_fox',
    label: 'Fuchs',
    tagline: 'Quick Recall',
    accentHex: '#FB923C',
    bgGradient: 'linear-gradient(135deg, #1F1209 0%, #C2410C 55%, #1E3A8A 100%)',
  },
  {
    id: 'dm_initial',
    label: 'Monogram',
    tagline: 'Classic Initial',
    accentHex: '#93C5FD',
    bgGradient: 'linear-gradient(135deg, #0F172A 0%, #2563EB 55%, #7C3AED 100%)',
  },
];

export function isValidAvatarId(avatarId?: string | null): avatarId is CuratedAvatarId {
  if (!avatarId || typeof avatarId !== 'string') return false;
  return CURATED_AVATARS.some((item) => item.id === avatarId);
}

export function sanitizeAvatarId(avatarId?: string | null): CuratedAvatarId {
  return isValidAvatarId(avatarId) ? avatarId : DEFAULT_AVATAR_ID;
}

export function resolveAvatarOption(avatarId?: string | null): CuratedAvatarOption {
  const safeId = sanitizeAvatarId(avatarId);
  return CURATED_AVATARS.find((item) => item.id === safeId) ?? CURATED_AVATARS[0];
}
