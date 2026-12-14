export type EmotionId = 'happy' | 'scared' | 'angry' | 'sad' | 'sleepy';

export type SpeedMode = 'gentle' | 'standard' | 'fast';

export interface EmotionItem {
  id: EmotionId;
  word: string;
  phonetic: string;
  zhLabel: string;
  example: string;
  targetCount: number;
  imageSrc: string;
  cardBg: string;
  cardBorder: string;
  accentColor: string;
  inkColor: string;
  softBg: string;
}

export const SKY_BACKDROP_SRC = '/src/assets/images/sky_meadow_backdrop_1797247125242.jpg';

export const TARGET_PER_EMOTION = 3;
export const TOTAL_WORDS_TARGET = 15;

export const EMOTIONS: EmotionItem[] = [
  {
    id: 'happy',
    word: 'happy',
    phonetic: '/ˈhæpi/',
    zhLabel: '开心的',
    example: 'I feel happy when we play together!',
    targetCount: TARGET_PER_EMOTION,
    imageSrc: '/src/assets/images/emotion_happy_mascot_1797247126842.jpg',
    cardBg: '#FFFBEB',
    cardBorder: '#FCD34D',
    accentColor: '#D97706',
    inkColor: '#78350F',
    softBg: '#FEF3C7',
  },
  {
    id: 'scared',
    word: 'scared',
    phonetic: '/skerd/',
    zhLabel: '害怕的',
    example: 'The little bunny felt scared of the thunder.',
    targetCount: TARGET_PER_EMOTION,
    imageSrc: '/src/assets/images/emotion_scared_mascot_1797247127696.jpg',
    cardBg: '#F5F3FF',
    cardBorder: '#C4B5FD',
    accentColor: '#6D28D9',
    inkColor: '#3B0764',
    softBg: '#EDE9FE',
  },
  {
    id: 'angry',
    word: 'angry',
    phonetic: '/ˈæŋɡri/',
    zhLabel: '生气的',
    example: 'He looked angry with his puffed cheeks.',
    targetCount: TARGET_PER_EMOTION,
    imageSrc: '/src/assets/images/emotion_angry_mascot_1797247125638.jpg',
    cardBg: '#FFF1F2',
    cardBorder: '#FDA4AF',
    accentColor: '#E11D48',
    inkColor: '#881337',
    softBg: '#FFE4E6',
  },
  {
    id: 'sad',
    word: 'sad',
    phonetic: '/sæd/',
    zhLabel: '难过的',
    example: 'She was sad because it rained all day.',
    targetCount: TARGET_PER_EMOTION,
    imageSrc: '/src/assets/images/emotion_sad_mascot_1797247127205.jpg',
    cardBg: '#F0F9FF',
    cardBorder: '#7DD3FC',
    accentColor: '#0284C7',
    inkColor: '#0C4A6E',
    softBg: '#E0F2FE',
  },
  {
    id: 'sleepy',
    word: 'sleepy',
    phonetic: '/ˈsliːpi/',
    zhLabel: '困倦的',
    example: 'The koala is sleepy and ready for bed.',
    targetCount: TARGET_PER_EMOTION,
    imageSrc: '/src/assets/images/emotion_sleepy_mascot_1797247129077.jpg',
    cardBg: '#ECFDF5',
    cardBorder: '#6EE7B7',
    accentColor: '#059669',
    inkColor: '#064E3B',
    softBg: '#D1FAE5',
  },
];

export const EMOTION_MAP: Record<EmotionId, EmotionItem> = {
  happy: EMOTIONS[0],
  scared: EMOTIONS[1],
  angry: EMOTIONS[2],
  sad: EMOTIONS[3],
  sleepy: EMOTIONS[4],
};

export const SPEED_CONFIG: Record<
  SpeedMode,
  { label: string; zhLabel: string; fallPxPerSec: number; spawnMs: number; maxOnScreen: number }
> = {
  gentle: {
    label: 'Gentle',
    zhLabel: '轻松入门',
    fallPxPerSec: 72,
    spawnMs: 1350,
    maxOnScreen: 6,
  },
  standard: {
    label: 'Standard',
    zhLabel: '课堂标准',
    fallPxPerSec: 102,
    spawnMs: 1050,
    maxOnScreen: 7,
  },
  fast: {
    label: 'Fast',
    zhLabel: '挑战加速',
    fallPxPerSec: 138,
    spawnMs: 820,
    maxOnScreen: 8,
  },
};
