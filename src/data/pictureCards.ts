import { PainLevelItem, PictureCardItem, PictureCategoryId } from '../types';

export interface CategoryMeta {
  id: PictureCategoryId;
  en: string;
  kn: string;
  iconName: string;
}

export const PICTURE_CATEGORIES: CategoryMeta[] = [
  { id: 'pain', en: 'Pain', kn: 'ನೋವು', iconName: 'Activity' },
  { id: 'bodyPart', en: 'Body Part', kn: 'ದೇಹದ ಭಾಗ', iconName: 'User' },
  { id: 'sinceWhen', en: 'Since When', kn: 'ಯಾವಾಗಿನಿಂದ', iconName: 'Clock' },
  { id: 'water', en: 'Water', kn: 'ನೀರು', iconName: 'Droplets' },
  { id: 'food', en: 'Food', kn: 'ಆಹಾರ', iconName: 'Utensils' },
  { id: 'washroom', en: 'Washroom', kn: 'ಶೌಚಾಲಯ', iconName: 'DoorOpen' },
  { id: 'medicine', en: 'Medicine', kn: 'ಔಷಧಿ', iconName: 'Pill' },
  { id: 'feelings', en: 'Feelings', kn: 'ಭಾವನೆಗಳು', iconName: 'HeartPulse' },
  { id: 'yesNo', en: 'Yes / No', kn: 'ಹೌದು / ಇಲ್ಲ', iconName: 'CheckCircle2' },
];

export const PAIN_LEVELS: PainLevelItem[] = [
  { level: 1, en: '1 · Very Mild', kn: '1 · ಸ್ವಲ್ಪ ನೋವು', colorClass: 'bg-emerald-50 border-emerald-300 text-emerald-900' },
  { level: 2, en: '2 · Mild', kn: '2 · ಕಡಿಮೆ ನೋವು', colorClass: 'bg-lime-50 border-lime-300 text-lime-900' },
  { level: 3, en: '3 · Moderate', kn: '3 · ಮಧ್ಯಮ ನೋವು', colorClass: 'bg-amber-50 border-amber-300 text-amber-900' },
  { level: 4, en: '4 · Severe', kn: '4 · ತೀವ್ರ ನೋವು', colorClass: 'bg-orange-50 border-orange-300 text-orange-900' },
  { level: 5, en: '5 · Unbearable', kn: '5 · ಅಸಹನೀಯ ನೋವು', colorClass: 'bg-rose-50 border-rose-300 text-rose-900' },
];

export const PICTURE_CARDS: PictureCardItem[] = [
  // Pain
  { id: 'pain-general', category: 'pain', iconName: 'AlertCircle', en: 'I have pain', kn: 'ನನಗೆ ನೋವಾಗುತ್ತಿದೆ' },
  { id: 'pain-sharp', category: 'pain', iconName: 'Zap', en: 'Sharp pain', kn: 'ಚುಚ್ಚುವ ನೋವು' },
  { id: 'pain-burning', category: 'pain', iconName: 'Flame', en: 'Burning feeling', kn: 'ಉರಿ ಅನುಭವ' },
  { id: 'pain-swelling', category: 'pain', iconName: 'CircleDot', en: 'Swelling', kn: 'ಊತ ಇದೆ' },

  // Body part
  { id: 'body-head', category: 'bodyPart', iconName: 'Brain', en: 'Head', kn: 'ತಲೆ' },
  { id: 'body-chest', category: 'bodyPart', iconName: 'Heart', en: 'Chest', kn: 'ಎದೆ' },
  { id: 'body-stomach', category: 'bodyPart', iconName: 'Circle', en: 'Stomach', kn: 'ಹೊಟ್ಟೆ' },
  { id: 'body-throat', category: 'bodyPart', iconName: 'Mic', en: 'Throat', kn: 'ಗಂಟಲು' },
  { id: 'body-back', category: 'bodyPart', iconName: 'ArrowUpDown', en: 'Back', kn: 'ಬೆನ್ನು' },
  { id: 'body-arm-leg', category: 'bodyPart', iconName: 'Hand', en: 'Arm or Leg', kn: 'ಕೈ ಅಥವಾ ಕಾಲು' },

  // Since when
  { id: 'when-today', category: 'sinceWhen', iconName: 'Sun', en: 'Since today', kn: 'ಇಂದಿನಿಂದ' },
  { id: 'when-yesterday', category: 'sinceWhen', iconName: 'Calendar', en: 'Since yesterday', kn: 'ನಿನ್ನೆಯಿಂದ' },
  { id: 'when-days', category: 'sinceWhen', iconName: 'CalendarDays', en: 'Few days', kn: 'ಕೆಲವು ದಿನಗಳಿಂದ' },
  { id: 'when-week', category: 'sinceWhen', iconName: 'History', en: 'More than a week', kn: 'ಒಂದು ವಾರಕ್ಕಿಂತ ಹೆಚ್ಚು' },

  // Water
  { id: 'water-need', category: 'water', iconName: 'Droplets', en: 'I need water', kn: 'ನನಗೆ ನೀರು ಬೇಕು' },
  { id: 'water-warm', category: 'water', iconName: 'CupSoda', en: 'Warm water please', kn: 'ಬಿಸಿ ನೀರು ಕೊಡಿ' },
  { id: 'water-thirsty', category: 'water', iconName: 'GlassWater', en: 'Very thirsty', kn: 'ತುಂಬಾ ಬಾಯಾರಿಕೆಯಾಗಿದೆ' },

  // Food
  { id: 'food-hungry', category: 'food', iconName: 'Utensils', en: 'I am hungry', kn: 'ನನಗೆ ಹಸಿವಾಗಿದೆ' },
  { id: 'food-cant-eat', category: 'food', iconName: 'Ban', en: 'Cannot eat', kn: 'ತಿನ್ನಲು ಆಗುತ್ತಿಲ್ಲ' },
  { id: 'food-nausea', category: 'food', iconName: 'Frown', en: 'Feel nauseous', kn: 'ವಾಂತಿ ಬರುವಂತಿದೆ' },

  // Washroom
  { id: 'washroom-irregular-motion', category: 'washroom', iconName: 'Shuffle', en: 'Irregular motion', kn: 'ಅನಿಯಮಿತ ಮಲವಿಸರ್ಜನೆ' },
  { id: 'washroom-loose-motion', category: 'washroom', iconName: 'Waves', en: 'Loose motion', kn: 'ಸಡಿಲ ಮಲವಿಸರ್ಜನೆ (ಭೇದಿ)' },
  { id: 'washroom-no-motion', category: 'washroom', iconName: 'CircleOff', en: 'No motion', kn: 'ಮಲವಿಸರ್ಜನೆ ಆಗುತ್ತಿಲ್ಲ' },

  // Medicine
  { id: 'med-need', category: 'medicine', iconName: 'Pill', en: 'Need pain medicine', kn: 'ನೋವಿನ ಔಷಧಿ ಬೇಕು' },
  { id: 'med-allergy', category: 'medicine', iconName: 'ShieldAlert', en: 'Medicine allergy', kn: 'ಔಷಧಿ ಅಲರ್ಜಿ ಇದೆ' },
  { id: 'med-taken', category: 'medicine', iconName: 'Check', en: 'Already took medicine', kn: 'ಔಷಧಿ ತೆಗೆದುಕೊಂಡಿದ್ದೇನೆ' },

  // Feelings
  { id: 'feel-dizzy', category: 'feelings', iconName: 'RotateCw', en: 'Feeling dizzy', kn: 'ತಲೆ ಸುತ್ತುತ್ತಿದೆ' },
  { id: 'feel-breath', category: 'feelings', iconName: 'Wind', en: 'Hard to breathe', kn: 'ಉಸಿರಾಡಲು ಕಷ್ಟವಾಗುತ್ತಿದೆ' },
  { id: 'feel-cold', category: 'feelings', iconName: 'Snowflake', en: 'Feeling cold', kn: 'ಚಳಿಯಾಗುತ್ತಿದೆ' },
  { id: 'feel-anxious', category: 'feelings', iconName: 'HeartPulse', en: 'Feeling scared or anxious', kn: 'ಭಯ ಅಥವಾ ಆತಂಕವಾಗುತ್ತಿದೆ' },
  { id: 'feel-tired', category: 'feelings', iconName: 'Moon', en: 'Very tired', kn: 'ತುಂಬಾ ಸುಸ್ತಾಗಿದೆ' },

  // Yes / No
  { id: 'yn-yes', category: 'yesNo', iconName: 'ThumbsUp', en: 'Yes', kn: 'ಹೌದು' },
  { id: 'yn-no', category: 'yesNo', iconName: 'ThumbsDown', en: 'No', kn: 'ಇಲ್ಲ' },
  { id: 'yn-dont-know', category: 'yesNo', iconName: 'HelpCircle', en: 'I do not know', kn: 'ನನಗೆ ಗೊತ್ತಿಲ್ಲ' },
  { id: 'yn-understand', category: 'yesNo', iconName: 'MessageSquare', en: 'Please write or sign slower', kn: 'ದಯವಿಟ್ಟು ಬರೆದು ಅಥವಾ ನಿಧಾನವಾಗಿ ತೋರಿಸಿ' },
];

export const QUICK_PHRASES: Array<{ id: string; en: string; kn: string }> = [
  { id: 'qp-1', en: 'I am Deaf and prefer written or sign communication.', kn: 'ನಾನು ಶ್ರವಣದೋಷವುಳ್ಳವನು/ಳು, ದಯವಿಟ್ಟು ಬರೆದು ಅಥವಾ ಸನ್ನೆ ಮೂಲಕ ತಿಳಿಸಿ.' },
  { id: 'qp-2', en: 'Please call a nurse.', kn: 'ದಯವಿಟ್ಟು ನರ್ಸ್ ಅನ್ನು ಕರೆಯಿರಿ.' },
  { id: 'qp-3', en: 'I have pain and need to see a doctor.', kn: 'ನನಗೆ ನೋವಿದೆ, ವೈದ್ಯರನ್ನು ಭೇಟಿಯಾಗಬೇಕು.' },
  { id: 'qp-4', en: 'Where is the washroom?', kn: 'ಶೌಚಾಲಯ ಎಲ್ಲಿದೆ?' },
  { id: 'qp-5', en: 'I need drinking water.', kn: 'ನನಗೆ ಕುಡಿಯಲು ನೀರು ಬೇಕು.' },
  { id: 'qp-6', en: 'Please wait, I am typing my answer.', kn: 'ದಯವಿಟ್ಟು ನಿರೀಕ್ಷಿಸಿ, ನಾನು ಉತ್ತರ ಟೈಪ್ ಮಾಡುತ್ತಿದ್ದೇನೆ.' },
  { id: 'qp-7', en: 'I have a family member outside.', kn: 'ಹೊರಗೆ ನನ್ನ ಕುಟುಂಬದವರು ಇದ್ದಾರೆ.' },
  { id: 'qp-8', en: 'Thank you for helping me.', kn: 'ನನಗೆ ಸಹಾಯ ಮಾಡಿದ್ದಕ್ಕಾಗಿ ಧನ್ಯವಾದಗಳು.' },
];

export const DEFAULT_SIGN_LABELS: Array<{ slotIndex: number; en: string; kn: string }> = [
  { slotIndex: 0, en: 'Help', kn: 'ಸಹಾಯ' },
  { slotIndex: 1, en: 'Pain', kn: 'ನೋವು' },
  { slotIndex: 2, en: 'Water', kn: 'ನೀರು' },
  { slotIndex: 3, en: 'Yes', kn: 'ಹೌದು' },
  { slotIndex: 4, en: 'No', kn: 'ಇಲ್ಲ' },
  { slotIndex: 5, en: 'Doctor', kn: 'ವೈದ್ಯರು' },
  { slotIndex: 6, en: 'Nurse', kn: 'ನರ್ಸ್' },
  { slotIndex: 7, en: 'Medicine', kn: 'ಔಷಧಿ' },
  { slotIndex: 8, en: 'Washroom', kn: 'ಶೌಚಾಲಯ' },
  { slotIndex: 9, en: 'Food', kn: 'ಆಹಾರ' },
  { slotIndex: 10, en: 'Head', kn: 'ತಲೆ' },
  { slotIndex: 11, en: 'Chest', kn: 'ಎದೆ' },
  { slotIndex: 12, en: 'Stomach', kn: 'ಹೊಟ್ಟೆ' },
  { slotIndex: 13, en: 'Throat', kn: 'ಗಂಟಲು' },
  { slotIndex: 14, en: 'Back', kn: 'ಬೆನ್ನು' },
  { slotIndex: 15, en: 'Dizzy', kn: 'ತಲೆಸುತ್ತು' },
  { slotIndex: 16, en: 'Breath', kn: 'ಉಸಿರು' },
  { slotIndex: 17, en: 'Fever', kn: 'ಜ್ವರ' },
  { slotIndex: 18, en: 'Cold', kn: 'ಶೀತ' },
  { slotIndex: 19, en: 'Nausea', kn: 'ವಾಂತಿ' },
  { slotIndex: 20, en: 'Allergy', kn: 'ಅಲರ್ಜಿ' },
  { slotIndex: 21, en: 'Tired', kn: 'ಸುಸ್ತು' },
  { slotIndex: 22, en: 'Today', kn: 'ಇಂದು' },
  { slotIndex: 23, en: 'Yesterday', kn: 'ನಿನ್ನೆ' },
  { slotIndex: 24, en: 'Family', kn: 'ಕುಟುಂಬ' },
  { slotIndex: 25, en: 'Wait', kn: 'ನಿರೀಕ್ಷಿಸಿ' },
  { slotIndex: 26, en: 'Write', kn: 'ಬರೆಯಿರಿ' },
  { slotIndex: 27, en: 'Slower', kn: 'ನಿಧಾನ' },
  { slotIndex: 28, en: 'Stop', kn: 'ನಿಲ್ಲಿಸಿ' },
  { slotIndex: 29, en: 'Thank you', kn: 'ಧನ್ಯವಾದ' },
];
