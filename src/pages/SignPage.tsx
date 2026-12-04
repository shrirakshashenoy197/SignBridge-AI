import React from 'react';
import { Language, MotionSample, SignLabelEntry, SignSample, VoiceSpeed } from '../types';
import { SignWorkspace } from '../components/SignWorkspace';

interface SignPageProps {
  language: Language;
  voiceSpeed: VoiceSpeed;
  highContrast: boolean;
  signLabels: SignLabelEntry[];
  motionSamples: MotionSample[];
  saveError: string | null;
  onDismissSaveError: () => void;
  onAddSignLabel: (label: string) => void;
  onDeleteSignLabel: (id: string) => void;
  onLoadHospitalPresets: () => void;
  onRenameLabel: (id: string, newLabel: string) => void;
  onAddSamples: (id: string, samples: SignSample[]) => void;
  onResetLabel: (id: string) => void;
  onResetAll: () => void;
  onSaveMotionSample: (input: {
    label: string;
    handCount: 1 | 2;
    frameCount: 30;
    sequence: number[];
  }) => Promise<boolean>;
  onDeleteMotionSamplesByLabel: (label: string) => Promise<void>;
  onConfirmedMessage: (text: string) => void;
}

export const SignPage: React.FC<SignPageProps> = (props) => {
  return <SignWorkspace variant="standalone" {...props} />;
};
