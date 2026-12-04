export type PageId =
  | 'home'
  | 'sign'
  | 'picture'
  | 'type'
  | 'doctor'
  | 'chat'
  | 'conversation'
  | 'settings';

export type UserRole = 'patient' | 'doctor';

export type Language = 'en' | 'kn';
export type TextSize = 'normal' | 'large' | 'xlarge';
export type ContrastMode = 'standard' | 'high';
export type VoiceSpeed = 0.75 | 1.0 | 1.25;

export interface AppSettings {
  language: Language;
  textSize: TextSize;
  contrast: ContrastMode;
  voiceSpeed: VoiceSpeed;
}

export interface ConversationMessage {
  id: string;
  sender: 'patient' | 'doctor';
  text: string;
  language: Language;
  sourceMode: 'sign' | 'picture' | 'type' | 'doctor' | 'emergency';
  isEmergency?: boolean;
  timestamp: number;
}

export interface FavouritePhrase {
  id: string;
  text: string;
  language: Language;
  createdAt: number;
}

export interface SignSample {
  vector: number[];
  handCount: 1 | 2;
}

export interface SignLabelEntry {
  id: string;
  slotIndex: number;
  label: string;
  samples: SignSample[];
  updatedAt: number;
}

export interface MotionSample {
  id: string;
  version: 2;
  label: string;
  handCount: 1 | 2;
  frameCount: 30;
  sequence: number[];
  createdAt: number;
}

export type PictureCategoryId =
  | 'pain'
  | 'bodyPart'
  | 'sinceWhen'
  | 'water'
  | 'food'
  | 'washroom'
  | 'medicine'
  | 'feelings'
  | 'yesNo';

export interface PictureCardItem {
  id: string;
  category: PictureCategoryId;
  iconName: string;
  en: string;
  kn: string;
}

export interface PainLevelItem {
  level: 1 | 2 | 3 | 4 | 5;
  en: string;
  kn: string;
  colorClass: string;
}
