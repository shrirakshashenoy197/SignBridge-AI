import { Language } from '../types';

export interface TranslationStrings {
  appName: string;
  tagline: string;
  home: string;
  back: string;
  languageLabel: string;
  english: string;
  kannada: string;
  helpButton: string;
  helpButtonSub: string;
  emergencyTitle: string;
  emergencySubtitle: string;
  stopAlert: string;
  patientModesHeading: string;
  doctorSectionHeading: string;
  modeSignTitle: string;
  modeSignDesc: string;
  modePictureTitle: string;
  modePictureDesc: string;
  modeTypeTitle: string;
  modeTypeDesc: string;
  modeDoctorTitle: string;
  modeDoctorDesc: string;
  modeChatTitle: string;
  modeChatDesc: string;
  modeConversationTitle: string;
  modeConversationDesc: string;
  modeSettingsTitle: string;
  modeSettingsDesc: string;
  openMode: string;
  // Doctor-Patient Chat
  patientsTurn: string;
  doctorsTurn: string;
  chatSignPausedHint: string;
  patientDraftLabel: string;
  patientDraftPlaceholder: string;
  sendAndSpeakBtn: string;
  sendReplyBtn: string;
  listenBtn: string;
  doctorChatInputLabel: string;
  doctorChatPlaceholder: string;
  chatEmptyTitle: string;
  chatEmptyDesc: string;
  // Role selection & Dashboards
  roleSelectHeading: string;
  roleSelectSub: string;
  iAmPatient: string;
  iAmPatientDesc: string;
  iAmDoctor: string;
  iAmDoctorDesc: string;
  switchRole: string;
  patientDashboardTitle: string;
  latestDoctorReplyTitle: string;
  noDoctorReplyYet: string;
  doctorDashboardTitle: string;
  latestPatientMessagesTitle: string;
  noPatientMessagesYet: string;
  doctorQuickRepliesTitle: string;
  emergencyAlertMessage: string;
  emergencyAlertBadge: string;
  // Review & Confirm tray
  reviewTrayTitle: string;
  reviewSafetyNote: string;
  selectedWordsLabel: string;
  noWordsYet: string;
  clearWords: string;
  undoWord: string;
  buildSentenceBtn: string;
  buildingSentence: string;
  sentenceFallbackNote: string;
  basicSentenceNote: string;
  finalMessageLabel: string;
  finalMessagePlaceholder: string;
  confirmAndSpeakBtn: string;
  speakingNow: string;
  loadingVoiceBtn: string;
  stopSpeakingBtn: string;
  noKannadaVoiceWarning: string;
  ttsErrorWarning: string;
  confirmedNotice: string;
  // Picture Communication
  painLevelTitle: string;
  painLevelNone: string;
  allCategories: string;
  // Type & Speak
  typeBoxLabel: string;
  typeBoxPlaceholder: string;
  saveFavouriteBtn: string;
  quickPhrasesTitle: string;
  favouritePhrasesTitle: string;
  noFavouritesYet: string;
  deleteFavourite: string;
  loadPhrase: string;
  // Doctor Mode
  doctorMicTitle: string;
  startMic: string;
  stopMic: string;
  listeningActive: string;
  micLanguageLabel: string;
  micPermissionDenied: string;
  micUnsupported: string;
  transcriptLabel: string;
  transcriptPlaceholder: string;
  showToPatientBtn: string;
  patientViewTitle: string;
  closePatientView: string;
  doctorLoggedNote: string;
  // Conversation
  sessionOnlyNotice: string;
  clearConversation: string;
  noMessagesYet: string;
  noMessagesDesc: string;
  patientLabel: string;
  doctorLabel: string;
  speakAgain: string;
  // Sign Recognition
  recognitionMode: string;
  trainingMode: string;
  startCamera: string;
  stopCamera: string;
  cameraLoading: string;
  cameraDenied: string;
  cameraRetry: string;
  handsDetected: string;
  noHandsDetected: string;
  detectedSign: string;
  notSure: string;
  confidenceLabel: string;
  holdSteadyHint: string;
  needMoreSamplesHint: string;
  trainingInstructions: string;
  labelNamePlaceholder: string;
  captureSample: string;
  holdToRecord: string;
  recordingSamples: string;
  samplesCountLabel: string;
  targetSamplesLabel: string;
  resetLabel: string;
  resetAllLabels: string;
  addSignBtn: string;
  addSignPlaceholder: string;
  deleteSignBtn: string;
  searchSignsPlaceholder: string;
  addPresetsBtn: string;
  minSamplesLabel: string;
  countdownGetReady: string;
  cancelCapture: string;
  noHandsAtCapture: string;
  topMatchesTitle: string;
  topMatchesEmpty: string;
  signsCountLabel: string;
  saveErrorPrefix: string;
  dismissError: string;
  // Motion Signs
  motionMode: string;
  motionRecognizeSubMode: string;
  motionTrainSubMode: string;
  motionKeepVisible: string;
  motionSelectLabel: string;
  motionAddPhrasePlaceholder: string;
  motionStartTraining: string;
  motionStopRecording: string;
  motionRecordingMovement: string;
  motionReplayTitle: string;
  motionSaveSample: string;
  motionRetake: string;
  motionSaving: string;
  motionTooFewFrames: string;
  motionStartRecognize: string;
  motionRecognizeHint: string;
  motionTopMatchesLabel: string;
  motionNoResultYet: string;
  motionNeedTrainedSigns: string;
  motionSelectedSentenceLabel: string;
  motionConfirmAndSendBtn: string;
  motionDeleteSamplesForLabel: string;
  // Settings
  settingsInterfaceLang: string;
  settingsTextSize: string;
  textSizeNormal: string;
  textSizeLarge: string;
  textSizeXLarge: string;
  settingsContrast: string;
  contrastStandard: string;
  contrastHigh: string;
  settingsVoiceSpeed: string;
  speedSlow: string;
  speedNormal: string;
  speedFast: string;
  testVoiceBtn: string;
  testVoiceSample: string;
  storageStatusTitle: string;
  storageFirestoreActive: string;
  storageLocalFallback: string;
  anonAuthDisabledGuide: string;
  privacyGuaranteeTitle: string;
  privacyGuaranteeBody: string;
}

export const TRANSLATIONS: Record<Language, TranslationStrings> = {
  en: {
    appName: 'SignBridge AI',
    tagline: 'Hospital communication bridge for Deaf and non-speaking patients',
    home: 'Home',
    back: 'Back',
    languageLabel: 'Language',
    english: 'English',
    kannada: 'ಕನ್ನಡ',
    helpButton: 'I Need Help',
    helpButtonSub: 'Immediate visual alert for hospital staff',
    emergencyTitle: 'I NEED HELP',
    emergencySubtitle: 'Patient requesting immediate staff assistance',
    stopAlert: 'Stop Alert',
    patientModesHeading: 'Patient Communication',
    doctorSectionHeading: 'Hospital Staff & Session',
    modeSignTitle: 'Sign Recognition',
    modeSignDesc: 'Use hand signs with live camera tracking and custom training',
    modePictureTitle: 'Picture Cards',
    modePictureDesc: 'Tap symptoms, body parts, needs, and pain level 1–5',
    modeTypeTitle: 'Type & Speak',
    modeTypeDesc: 'Type a message or pick quick and saved favourite phrases',
    modeDoctorTitle: 'Doctor / Staff',
    modeDoctorDesc: 'Speak into mic or type to display large text to the patient',
    modeChatTitle: 'Doctor–Patient Chat',
    modeChatDesc: 'Live turn-based chat with camera sign recognition and doctor voice/text replies',
    modeConversationTitle: 'Conversation',
    modeConversationDesc: 'View confirmed messages from this session only',
    modeSettingsTitle: 'Settings',
    modeSettingsDesc: 'Language, text size, high contrast, and voice speed',
    openMode: 'Open',
    patientsTurn: "Patient's turn",
    doctorsTurn: "Doctor's turn",
    chatSignPausedHint: "Doctor's turn — camera stays on, sign recognition paused",
    patientDraftLabel: 'Patient message draft',
    patientDraftPlaceholder: 'Recognised signs appear here. Edit or clear before sending...',
    sendAndSpeakBtn: 'Send & Speak',
    sendReplyBtn: 'Send',
    listenBtn: 'Listen',
    doctorChatInputLabel: 'Doctor / Staff reply',
    doctorChatPlaceholder: 'Speak with the mic or type your reply for the patient...',
    chatEmptyTitle: 'Start the conversation',
    chatEmptyDesc: "Sign during Patient's turn or speak/type during Doctor's turn. Messages stay only for this session.",
    roleSelectHeading: 'Who is using SignBridge AI right now?',
    roleSelectSub: 'Choose your view to start. Both views share the same session conversation.',
    iAmPatient: 'I am a Patient',
    iAmPatientDesc: 'Use Sign Recognition, Picture Cards, Type & Speak, or view doctor replies',
    iAmDoctor: 'I am a Doctor',
    iAmDoctorDesc: 'View patient messages, speak or type replies, and show large text to the patient',
    switchRole: 'Switch Role',
    patientDashboardTitle: 'Patient Dashboard',
    latestDoctorReplyTitle: 'Latest Doctor / Staff Reply',
    noDoctorReplyYet: 'No doctor reply yet. Replies shown to you will appear here in large text.',
    doctorDashboardTitle: 'Doctor / Staff Dashboard',
    latestPatientMessagesTitle: 'Latest Patient Messages',
    noPatientMessagesYet: 'No patient messages yet in this session.',
    doctorQuickRepliesTitle: 'Quick Replies',
    emergencyAlertMessage: 'EMERGENCY ALERT: Patient pressed I Need Help!',
    emergencyAlertBadge: 'URGENT HELP ALERT',
    reviewTrayTitle: 'Review Before Speaking',
    reviewSafetyNote: 'Nothing is spoken until you confirm below.',
    selectedWordsLabel: 'Selected words',
    noWordsYet: 'Tap cards or sign words to build your message.',
    clearWords: 'Clear',
    undoWord: 'Undo',
    buildSentenceBtn: 'Form Short Sentence',
    buildingSentence: 'Forming sentence...',
    sentenceFallbackNote: 'Using your exact selected words (AI helper unavailable).',
    basicSentenceNote: 'Basic sentence',
    finalMessageLabel: 'Message to speak',
    finalMessagePlaceholder: 'Your reviewed message appears here. You can edit it before speaking.',
    confirmAndSpeakBtn: 'Confirm & Speak',
    speakingNow: 'Speaking...',
    loadingVoiceBtn: 'Loading voice...',
    stopSpeakingBtn: 'Stop Voice',
    noKannadaVoiceWarning: 'Kannada voice is not installed on this browser/device. Text is displayed clearly and saved to the conversation.',
    ttsErrorWarning: 'Unable to play Kannada voice right now. Your text is shown clearly on screen.',
    confirmedNotice: 'Confirmed and added to session conversation.',
    painLevelTitle: 'Pain Level (1–5)',
    painLevelNone: 'Not selected',
    allCategories: 'All',
    typeBoxLabel: 'Write your message',
    typeBoxPlaceholder: 'Type what you want to tell the doctor or nurse...',
    saveFavouriteBtn: 'Save to Favourites',
    quickPhrasesTitle: 'Quick Hospital Phrases',
    favouritePhrasesTitle: 'My Favourite Phrases',
    noFavouritesYet: 'No saved favourite phrases yet. Type a phrase and tap Save to Favourites.',
    deleteFavourite: 'Delete',
    loadPhrase: 'Use',
    doctorMicTitle: 'Staff Speech to Patient Screen',
    startMic: 'Start Mic',
    stopMic: 'Stop Mic',
    listeningActive: 'Listening...',
    micLanguageLabel: 'Speech language',
    micPermissionDenied: 'Microphone permission was denied. Please allow mic access or type your message below.',
    micUnsupported: 'Live speech recognition is not supported in this browser. You can type your message directly below.',
    transcriptLabel: 'Editable message for patient',
    transcriptPlaceholder: 'Spoken words appear here. You can also type or edit before showing to the patient...',
    showToPatientBtn: 'Show to Patient',
    patientViewTitle: 'Message from Staff',
    closePatientView: 'Done',
    doctorLoggedNote: 'Shown to patient and added to session conversation.',
    sessionOnlyNotice: 'Messages stay only for this visit session and are never saved to a database or disk.',
    clearConversation: 'Clear Session',
    noMessagesYet: 'No confirmed messages yet',
    noMessagesDesc: 'Confirmed patient messages and staff replies shown to the patient will appear here.',
    patientLabel: 'Patient',
    doctorLabel: 'Doctor / Staff',
    speakAgain: 'Speak',
    recognitionMode: 'Recognize',
    trainingMode: 'Train Signs',
    startCamera: 'Start Camera',
    stopCamera: 'Stop Camera',
    cameraLoading: 'Loading hand tracking model and camera...',
    cameraDenied: 'Camera access was denied or no camera was found. Allow camera permission in browser settings and retry.',
    cameraRetry: 'Retry Camera',
    handsDetected: 'hands detected',
    noHandsDetected: 'Show 1 or 2 hands in view',
    detectedSign: 'Detected sign',
    notSure: 'Not sure',
    confidenceLabel: 'Confidence',
    holdSteadyHint: 'Hold steady for 1 second to add word',
    needMoreSamplesHint: 'Train at least 1 sign (minimum 5 samples) in Train Signs tab first.',
    trainingInstructions: 'Manage 30+ sign labels. Capture at least 5 samples per sign (you can add more anytime).',
    labelNamePlaceholder: 'Sign word',
    captureSample: 'Capture 1',
    holdToRecord: 'Capture 5',
    recordingSamples: 'Capturing...',
    samplesCountLabel: 'samples',
    targetSamplesLabel: 'min 5',
    resetLabel: 'Reset',
    resetAllLabels: 'Reset All',
    addSignBtn: 'Add sign',
    addSignPlaceholder: 'New sign word...',
    deleteSignBtn: 'Delete sign',
    searchSignsPlaceholder: 'Search signs...',
    addPresetsBtn: 'Add hospital presets',
    minSamplesLabel: 'min 5',
    countdownGetReady: 'Hold sign steady...',
    cancelCapture: 'Cancel',
    noHandsAtCapture: 'No hands seen at capture time. Keep 1 or 2 hands visible in the camera.',
    topMatchesTitle: 'Top 3 Matches (Tap to add)',
    topMatchesEmpty: 'Show a trained sign (1 or 2 hands) to see top matches.',
    signsCountLabel: 'signs',
    saveErrorPrefix: 'Save error:',
    dismissError: 'Dismiss',
    motionMode: 'Motion Signs',
    motionRecognizeSubMode: 'Recognize Phrase',
    motionTrainSubMode: 'Train Phrase',
    motionKeepVisible: 'Keep shoulders and hands visible',
    motionSelectLabel: 'Select or add a phrase sentence',
    motionAddPhrasePlaceholder: 'Add phrase sentence (e.g. I have stomach pain)...',
    motionStartTraining: 'Start',
    motionStopRecording: 'Stop',
    motionRecordingMovement: 'Perform phrase movement...',
    motionReplayTitle: 'Pose & Hand Replay (30 frames)',
    motionSaveSample: 'Save',
    motionRetake: 'Retake',
    motionSaving: 'Saving...',
    motionTooFewFrames: 'Not enough frames captured. Keep shoulders and hands visible during the gesture.',
    motionStartRecognize: 'Start',
    motionRecognizeHint: 'One recording matches one full phrase. Tap Start, perform your gesture after the 3s countdown, then tap Stop.',
    motionTopMatchesLabel: 'Top 3 matches — tap the correct sentence',
    motionNoResultYet: 'Tap Start, perform a trained phrase gesture, then tap Stop to see Top 3 matches.',
    motionNeedTrainedSigns: 'Train at least 1 phrase (minimum 5 samples) in Train Phrase first.',
    motionSelectedSentenceLabel: 'Selected sentence to send',
    motionConfirmAndSendBtn: 'Confirm & Send',
    motionDeleteSamplesForLabel: 'Clear samples',
    settingsInterfaceLang: 'Interface Language',
    settingsTextSize: 'Text Size',
    textSizeNormal: 'Standard',
    textSizeLarge: 'Large',
    textSizeXLarge: 'Extra Large',
    settingsContrast: 'Display Contrast',
    contrastStandard: 'Standard',
    contrastHigh: 'High Contrast',
    settingsVoiceSpeed: 'Voice Speed',
    speedSlow: 'Slow (0.75x)',
    speedNormal: 'Normal (1.0x)',
    speedFast: 'Fast (1.25x)',
    testVoiceBtn: 'Test Voice',
    testVoiceSample: 'Hello, I am using SignBridge AI.',
    storageStatusTitle: 'Saved Data & Privacy',
    storageFirestoreActive: 'Synced privately via Firebase Anonymous Sign-In',
    storageLocalFallback: 'Using browser local storage fallback (private on this device)',
    anonAuthDisabledGuide: 'To enable cloud sync across refreshes, enable Anonymous sign-in in Firebase Console (Authentication → Sign-in method → Anonymous).',
    privacyGuaranteeTitle: 'Privacy & Safety Guarantee',
    privacyGuaranteeBody: 'Only your favourite phrases and normalized hand-shape vectors are saved. Video frames, audio recordings, and conversation transcripts are never stored. Nothing is spoken until you confirm.',
  },
  kn: {
    appName: 'SignBridge AI',
    tagline: 'ಶ್ರವಣದೋಷ ಮತ್ತು ವಾಕ್‌ದೋಷ ಇರುವ ರೋಗಿಗಳಿಗಾಗಿ ಆಸ್ಪತ್ರೆ ಸಂವಹನ ಸೇತುವೆ',
    home: 'ಮುಖಪುಟ',
    back: 'ಹಿಂದೆ',
    languageLabel: 'ಭಾಷೆ',
    english: 'English',
    kannada: 'ಕನ್ನಡ',
    helpButton: 'ನನಗೆ ಸಹಾಯ ಬೇಕು',
    helpButtonSub: 'ಆಸ್ಪತ್ರೆ ಸಿಬ್ಬಂದಿಗೆ ತಕ್ಷಣದ ದೃಶ್ಯ ಎಚ್ಚರಿಕೆ',
    emergencyTitle: 'ನನಗೆ ಸಹಾಯ ಬೇಕು',
    emergencySubtitle: 'ರೋಗಿಗೆ ತಕ್ಷಣದ ಸಿಬ್ಬಂದಿ ಸಹಾಯ ಅಗತ್ಯವಿದೆ',
    stopAlert: 'ಎಚ್ಚರಿಕೆ ನಿಲ್ಲಿಸಿ',
    patientModesHeading: 'ರೋಗಿಯ ಸಂವಹನ',
    doctorSectionHeading: 'ಆಸ್ಪತ್ರೆ ಸಿಬ್ಬಂದಿ ಮತ್ತು ಅವಧಿ',
    modeSignTitle: 'ಸನ್ನೆ ಗುರುತಿಸುವಿಕೆ',
    modeSignDesc: 'ಕ್ಯಾಮೆರಾ ಮೂಲಕ ಕೈ ಸನ್ನೆಗಳ ಗುರುತಿಸುವಿಕೆ ಮತ್ತು ತರಬೇತಿ',
    modePictureTitle: 'ಚಿತ್ರ ಕಾರ್ಡ್‌ಗಳು',
    modePictureDesc: 'ನೋವು, ದೇಹದ ಭಾಗ, ಅಗತ್ಯಗಳು ಮತ್ತು 1–5 ನೋವಿನ ಮಟ್ಟ ಆಯ್ಕೆ ಮಾಡಿ',
    modeTypeTitle: 'ಟೈಪ್ ಮಾಡಿ ಮತ್ತು ಮಾತನಾಡಿ',
    modeTypeDesc: 'ಸಂದೇಶ ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ತ್ವರಿತ ಮತ್ತು ನೆಚ್ಚಿನ ವಾಕ್ಯಗಳನ್ನು ಆರಿಸಿ',
    modeDoctorTitle: 'ವೈದ್ಯರು / ಸಿಬ್ಬಂದಿ',
    modeDoctorDesc: 'ಮೈಕ್ ಮೂಲಕ ಮಾತನಾಡಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ ರೋಗಿಗೆ ದೊಡ್ಡ ಅಕ್ಷರದಲ್ಲಿ ತೋರಿಸಿ',
    modeChatTitle: 'ವೈದ್ಯರು–ರೋಗಿ ಚಾಟ್',
    modeChatDesc: 'ಕ್ಯಾಮೆರಾ ಸನ್ನೆ ಗುರುತಿಸುವಿಕೆ ಮತ್ತು ವೈದ್ಯರ ಧ್ವನಿ/ಟೈಪ್ ಉತ್ತರಗಳೊಂದಿಗೆ ನೇರ ಚಾಟ್',
    modeConversationTitle: 'ಸಂಭಾಷಣೆ',
    modeConversationDesc: 'ಈ ಭೇಟಿಯ ದೃಢೀಕರಿಸಿದ ಸಂದೇಶಗಳನ್ನು ಮಾತ್ರ ನೋಡಿ',
    modeSettingsTitle: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
    modeSettingsDesc: 'ಭಾಷೆ, ಅಕ್ಷರ ಗಾತ್ರ, ಹೆಚ್ಚಿನ ಕಾಂಟ್ರಾಸ್ಟ್ ಮತ್ತು ಧ್ವನಿ ವೇಗ',
    openMode: 'ತೆರೆಯಿರಿ',
    patientsTurn: 'ರೋಗಿಯ ಸರದಿ',
    doctorsTurn: 'ವೈದ್ಯರ ಸರದಿ',
    chatSignPausedHint: 'ವೈದ್ಯರ ಸರದಿ — ಕ್ಯಾಮೆರಾ ಆನ್ ಆಗಿದೆ, ಸನ್ನೆ ಗುರುತಿಸುವಿಕೆ ವಿರಾಮದಲ್ಲಿದೆ',
    patientDraftLabel: 'ರೋಗಿಯ ಸಂದೇಶ ಕರಡು',
    patientDraftPlaceholder: 'ಗುರುತಿಸಿದ ಸನ್ನೆಗಳು ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತವೆ. ಕಳುಹಿಸುವ ಮೊದಲು ತಿದ್ದುಪಡಿ ಮಾಡಿ ಅಥವಾ ತೆರವುಗೊಳಿಸಿ...',
    sendAndSpeakBtn: 'ಕಳುಹಿಸಿ ಮತ್ತು ಮಾತನಾಡಿ',
    sendReplyBtn: 'ಕಳುಹಿಸಿ',
    listenBtn: 'ಕೇಳಿ',
    doctorChatInputLabel: 'ವೈದ್ಯರು / ಸಿಬ್ಬಂದಿ ಉತ್ತರ',
    doctorChatPlaceholder: 'ಮೈಕ್ ಬಳಸಿ ಮಾತನಾಡಿ ಅಥವಾ ರೋಗಿಗೆ ಉತ್ತರವನ್ನು ಟೈಪ್ ಮಾಡಿ...',
    chatEmptyTitle: 'ಸಂಭಾಷಣೆ ಪ್ರಾರಂಭಿಸಿ',
    chatEmptyDesc: 'ರೋಗಿಯ ಸರದಿಯಲ್ಲಿ ಸನ್ನೆ ಮಾಡಿ ಅಥವಾ ವೈದ್ಯರ ಸರದಿಯಲ್ಲಿ ಮಾತನಾಡಿ/ಟೈಪ್ ಮಾಡಿ. ಸಂದೇಶಗಳು ಈ ಅವಧಿಗೆ ಮಾತ್ರ.',
    roleSelectHeading: 'ಈಗ ಯಾರು SignBridge AI ಬಳಸುತ್ತಿದ್ದಾರೆ?',
    roleSelectSub: 'ಪ್ರಾರಂಭಿಸಲು ನಿಮ್ಮ ಪಾತ್ರವನ್ನು ಆಯ್ಕೆ ಮಾಡಿ. ಎರಡೂ ಪರದೆಗಳು ಒಂದೇ ಸಂಭಾಷಣೆಯನ್ನು ಹಂಚಿಕೊಳ್ಳುತ್ತವೆ.',
    iAmPatient: 'ನಾನು ರೋಗಿ',
    iAmPatientDesc: 'ಸನ್ನೆ ಗುರುತಿಸುವಿಕೆ, ಚಿತ್ರ ಕಾರ್ಡ್‌ಗಳು, ಟೈಪ್ ಮತ್ತು ಮಾತನಾಡಿ ಅಥವಾ ವೈದ್ಯರ ಉತ್ತರ ನೋಡಿ',
    iAmDoctor: 'ನಾನು ವೈದ್ಯರು',
    iAmDoctorDesc: 'ರೋಗಿಯ ಸಂದೇಶಗಳನ್ನು ನೋಡಿ, ಮಾತನಾಡಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ ರೋಗಿಗೆ ದೊಡ್ಡ ಅಕ್ಷರದಲ್ಲಿ ತೋರಿಸಿ',
    switchRole: 'ಪಾತ್ರ ಬದಲಿಸಿ',
    patientDashboardTitle: 'ರೋಗಿಯ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    latestDoctorReplyTitle: 'ವೈದ್ಯರು / ಸಿಬ್ಬಂದಿಯ ಇತ್ತೀಚಿನ ಉತ್ತರ',
    noDoctorReplyYet: 'ಇನ್ನೂ ವೈದ್ಯರ ಉತ್ತರವಿಲ್ಲ. ಸಿಬ್ಬಂದಿ ಕಳುಹಿಸುವ ಸಂದೇಶಗಳು ಇಲ್ಲಿ ದೊಡ್ಡ ಅಕ್ಷರದಲ್ಲಿ ಕಾಣಿಸುತ್ತವೆ.',
    doctorDashboardTitle: 'ವೈದ್ಯರು / ಸಿಬ್ಬಂದಿ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    latestPatientMessagesTitle: 'ರೋಗಿಯ ಇತ್ತೀಚಿನ ಸಂದೇಶಗಳು',
    noPatientMessagesYet: 'ಈ ಅವಧಿಯಲ್ಲಿ ಇನ್ನೂ ರೋಗಿಯ ಸಂದೇಶಗಳಿಲ್ಲ.',
    doctorQuickRepliesTitle: 'ತ್ವರಿತ ಉತ್ತರಗಳು',
    emergencyAlertMessage: 'ತುರ್ತು ಎಚ್ಚರಿಕೆ: ರೋಗಿಗೆ ತಕ್ಷಣ ಸಹಾಯ ಬೇಕಾಗಿದೆ!',
    emergencyAlertBadge: 'ತುರ್ತು ಸಹಾಯ ಎಚ್ಚರಿಕೆ',
    reviewTrayTitle: 'ಮಾತನಾಡುವ ಮೊದಲು ಪರಿಶೀಲಿಸಿ',
    reviewSafetyNote: 'ನೀವು ದೃಢೀಕರಿಸುವವರೆಗೆ ಏನನ್ನೂ ಧ್ವನಿಸಲಾಗುವುದಿಲ್ಲ.',
    selectedWordsLabel: 'ಆಯ್ಕೆ ಮಾಡಿದ ಪದಗಳು',
    noWordsYet: 'ಸಂದೇಶ ರಚಿಸಲು ಕಾರ್ಡ್‌ಗಳನ್ನು ಒತ್ತಿ ಅಥವಾ ಸನ್ನೆ ತೋರಿಸಿ.',
    clearWords: 'ತೆರವುಗೊಳಿಸಿ',
    undoWord: 'ಹಿಂದಕ್ಕೆ',
    buildSentenceBtn: 'ಸರಳ ವಾಕ್ಯ ರಚಿಸಿ',
    buildingSentence: 'ವಾಕ್ಯ ರಚಿಸಲಾಗುತ್ತಿದೆ...',
    sentenceFallbackNote: 'ಆಯ್ಕೆ ಮಾಡಿದ ಪದಗಳನ್ನೇ ಬಳಸಲಾಗುತ್ತಿದೆ (AI ಲಭ್ಯವಿಲ್ಲ).',
    basicSentenceNote: 'ಸರಳ ವಾಕ್ಯ',
    finalMessageLabel: 'ಹೇಳಬೇಕಾದ ಸಂದೇಶ',
    finalMessagePlaceholder: 'ನಿಮ್ಮ ಸಂದೇಶ ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ. ಮಾತನಾಡುವ ಮೊದಲು ತಿದ್ದುಪಡಿ ಮಾಡಬಹುದು.',
    confirmAndSpeakBtn: 'ದೃಢೀಕರಿಸಿ ಮತ್ತು ಮಾತನಾಡಿ',
    speakingNow: 'ಮಾತನಾಡುತ್ತಿದೆ...',
    loadingVoiceBtn: 'ಧ್ವನಿ ಲೋಡ್ ಆಗುತ್ತಿದೆ...',
    stopSpeakingBtn: 'ಧ್ವನಿ ನಿಲ್ಲಿಸಿ',
    noKannadaVoiceWarning: 'ಈ ಸಾಧನದಲ್ಲಿ ಕನ್ನಡ ಧ್ವನಿ ಲಭ್ಯವಿಲ್ಲ. ಸಂದೇಶವನ್ನು ಪರದೆಯ ಮೇಲೆ ತೋರಿಸಲಾಗಿದೆ ಮತ್ತು ಸಂಭಾಷಣೆಗೆ ಸೇರಿಸಲಾಗಿದೆ.',
    ttsErrorWarning: 'ಈಗ ಕನ್ನಡ ಧ್ವನಿ ಪ್ಲೇ ಮಾಡಲು ಸಾಧ್ಯವಾಗುತ್ತಿಲ್ಲ. ನಿಮ್ಮ ಸಂದೇಶವನ್ನು ಪರದೆಯ ಮೇಲೆ ತೋರಿಸಲಾಗಿದೆ.',
    confirmedNotice: 'ದೃಢೀಕರಿಸಲಾಗಿದೆ ಮತ್ತು ಸಂಭಾಷಣೆಗೆ ಸೇರಿಸಲಾಗಿದೆ.',
    painLevelTitle: 'ನೋವಿನ ಮಟ್ಟ (1–5)',
    painLevelNone: 'ಆಯ್ಕೆ ಮಾಡಿಲ್ಲ',
    allCategories: 'ಎಲ್ಲಾ',
    typeBoxLabel: 'ನಿಮ್ಮ ಸಂದೇಶ ಬರೆಯಿರಿ',
    typeBoxPlaceholder: 'ವೈದ್ಯರು ಅಥವಾ ನರ್ಸ್‌ಗೆ ತಿಳಿಸಬೇಕಾದ್ದನ್ನು ಟೈಪ್ ಮಾಡಿ...',
    saveFavouriteBtn: 'ನೆಚ್ಚಿನದಕ್ಕೆ ಉಳಿಸಿ',
    quickPhrasesTitle: 'ತ್ವರಿತ ಆಸ್ಪತ್ರೆ ವಾಕ್ಯಗಳು',
    favouritePhrasesTitle: 'ನನ್ನ ನೆಚ್ಚಿನ ವಾಕ್ಯಗಳು',
    noFavouritesYet: 'ಇನ್ನೂ ಯಾವುದೇ ನೆಚ್ಚಿನ ವಾಕ್ಯಗಳಿಲ್ಲ. ಟೈಪ್ ಮಾಡಿ ಉಳಿಸಿ.',
    deleteFavourite: 'ಅಳಿಸಿ',
    loadPhrase: 'ಬಳಸಿ',
    doctorMicTitle: 'ಸಿಬ್ಬಂದಿ ಮಾತು ರೋಗಿಯ ಪರದೆಗೆ',
    startMic: 'ಮೈಕ್ ಪ್ರಾರಂಭಿಸಿ',
    stopMic: 'ಮೈಕ್ ನಿಲ್ಲಿಸಿ',
    listeningActive: 'ಕೇಳುತ್ತಿದೆ...',
    micLanguageLabel: 'ಮಾತಿನ ಭಾಷೆ',
    micPermissionDenied: 'ಮೈಕ್ರೋಫೋನ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.',
    micUnsupported: 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಲಭ್ಯವಿಲ್ಲ. ಕೆಳಗೆ ನೇರವಾಗಿ ಟೈಪ್ ಮಾಡಿ.',
    transcriptLabel: 'ರೋಗಿಗೆ ತೋರಿಸುವ ಸಂದೇಶ (ತಿದ್ದುಪಡಿ ಮಾಡಬಹುದು)',
    transcriptPlaceholder: 'ಮಾತನಾಡಿದ ಪದಗಳು ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತವೆ. ರೋಗಿಗೆ ತೋರಿಸುವ ಮೊದಲು ಟೈಪ್ ಅಥವಾ ತಿದ್ದುಪಡಿ ಮಾಡಬಹುದು...',
    showToPatientBtn: 'ರೋಗಿಗೆ ತೋರಿಸಿ',
    patientViewTitle: 'ಸಿಬ್ಬಂದಿಯ ಸಂದೇಶ',
    closePatientView: 'ಮುಗಿಯಿತು',
    doctorLoggedNote: 'ರೋಗಿಗೆ ತೋರಿಸಲಾಗಿದೆ ಮತ್ತು ಸಂಭಾಷಣೆಗೆ ಸೇರಿಸಲಾಗಿದೆ.',
    sessionOnlyNotice: 'ಸಂದೇಶಗಳು ಈ ಭೇಟಿಗೆ ಮಾತ್ರ ಸೀಮಿತವಾಗಿರುತ್ತವೆ ಮತ್ತು ಡೇಟಾಬೇಸ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗುವುದಿಲ್ಲ.',
    clearConversation: 'ಸಂಭಾಷಣೆ ತೆರವುಗೊಳಿಸಿ',
    noMessagesYet: 'ಇನ್ನೂ ದೃಢೀಕರಿಸಿದ ಸಂದೇಶಗಳಿಲ್ಲ',
    noMessagesDesc: 'ರೋಗಿಯ ದೃಢೀಕರಿಸಿದ ಸಂದೇಶಗಳು ಮತ್ತು ಸಿಬ್ಬಂದಿ ಉತ್ತರಗಳು ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತವೆ.',
    patientLabel: 'ರೋಗಿ',
    doctorLabel: 'ವೈದ್ಯರು / ಸಿಬ್ಬಂದಿ',
    speakAgain: 'ಮಾತನಾಡಿ',
    recognitionMode: 'ಗುರುತಿಸಿ',
    trainingMode: 'ಸನ್ನೆ ತರಬೇತಿ',
    startCamera: 'ಕ್ಯಾಮೆರಾ ಪ್ರಾರಂಭಿಸಿ',
    stopCamera: 'ಕ್ಯಾಮೆರಾ ನಿಲ್ಲಿಸಿ',
    cameraLoading: 'ಕೈ ಗುರುತಿಸುವ ಮಾದರಿ ಮತ್ತು ಕ್ಯಾಮೆರಾ ಲೋಡ್ ಆಗುತ್ತಿದೆ...',
    cameraDenied: 'ಕ್ಯಾಮೆರಾ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ ಅಥವಾ ಕ್ಯಾಮೆರಾ ಕಂಡುಬಂದಿಲ್ಲ. ಅನುಮತಿ ನೀಡಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    cameraRetry: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ',
    handsDetected: 'ಕೈಗಳು ಕಂಡುಬಂದಿವೆ',
    noHandsDetected: 'ಕ್ಯಾಮೆರಾ ಮುಂದೆ 1 ಅಥವಾ 2 ಕೈಗಳನ್ನು ತೋರಿಸಿ',
    detectedSign: 'ಗುರುತಿಸಿದ ಸನ್ನೆ',
    notSure: 'ಖಚಿತವಿಲ್ಲ',
    confidenceLabel: 'ನಿಖರತೆ',
    holdSteadyHint: 'ಪದ ಸೇರಿಸಲು 1 ಸೆಕೆಂಡ್ ಸ್ಥಿರವಾಗಿ ಹಿಡಿಯಿರಿ',
    needMoreSamplesHint: 'ಮೊದಲು ಸನ್ನೆ ತರಬೇತಿ ವಿಭಾಗದಲ್ಲಿ ಕನಿಷ್ಠ 1 ಸನ್ನೆಗೆ (ಕನಿಷ್ಠ 5 ಮಾದರಿಗಳು) ತರಬೇತಿ ನೀಡಿ.',
    trainingInstructions: '30+ ಸನ್ನೆ ಹೆಸರುಗಳನ್ನು ನಿರ್ವಹಿಸಿ. ಪ್ರತಿ ಸನ್ನೆಗೆ ಕನಿಷ್ಠ 5 ಮಾದರಿಗಳನ್ನು ಸಂಗ್ರಹಿಸಿ.',
    labelNamePlaceholder: 'ಸನ್ನೆ ಪದ',
    captureSample: '1 ಸಂಗ್ರಹಿಸಿ',
    holdToRecord: '5 ಸಂಗ್ರಹಿಸಿ',
    recordingSamples: 'ಸಂಗ್ರಹಿಸುತ್ತಿದೆ...',
    samplesCountLabel: 'ಮಾದರಿಗಳು',
    targetSamplesLabel: 'ಕನಿಷ್ಠ 5',
    resetLabel: 'ಮರುಹೊಂದಿಸಿ',
    resetAllLabels: 'ಎಲ್ಲಾ ಅಳಿಸಿ',
    addSignBtn: 'ಸನ್ನೆ ಸೇರಿಸಿ',
    addSignPlaceholder: 'ಹೊಸ ಸನ್ನೆ ಪದ...',
    deleteSignBtn: 'ಸನ್ನೆ ಅಳಿಸಿ',
    searchSignsPlaceholder: 'ಸನ್ನೆ ಹುಡುಕಿ...',
    addPresetsBtn: 'ಆಸ್ಪತ್ರೆ ಪದಗಳನ್ನು ಸೇರಿಸಿ',
    minSamplesLabel: 'ಕನಿಷ್ಠ 5',
    countdownGetReady: 'ಸನ್ನೆಯನ್ನು ಸ್ಥಿರವಾಗಿ ಹಿಡಿಯಿರಿ...',
    cancelCapture: 'ರದ್ದುಮಾಡಿ',
    noHandsAtCapture: 'ಕೈಗಳು ಕಾಣಿಸಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಕ್ಯಾಮೆರಾ ಮುಂದೆ 1 ಅಥವಾ 2 ಕೈಗಳನ್ನು ತೋರಿಸಿ.',
    topMatchesTitle: 'ಅಗ್ರ 3 ಹೊಂದಾಣಿಕೆಗಳು (ಸೇರಿಸಲು ಒತ್ತಿ)',
    topMatchesEmpty: 'ಹೊಂದಾಣಿಕೆಗಳನ್ನು ನೋಡಲು ತರಬೇತಿ ಪಡೆದ ಸನ್ನೆ ತೋರಿಸಿ.',
    signsCountLabel: 'ಸನ್ನೆಗಳು',
    saveErrorPrefix: 'ಉಳಿಸುವಲ್ಲಿ ದೋಷ:',
    dismissError: 'ಮುಚ್ಚಿ',
    motionMode: 'ಚಲನೆಯ ಸನ್ನೆಗಳು',
    motionRecognizeSubMode: 'ವಾಕ್ಯ ಗುರುತಿಸಿ',
    motionTrainSubMode: 'ವಾಕ್ಯ ತರಬೇತಿ',
    motionKeepVisible: 'ಭುಜಗಳು ಮತ್ತು ಕೈಗಳು ಕಾಣುವಂತೆ ಇರಿಸಿ',
    motionSelectLabel: 'ವಾಕ್ಯವನ್ನು ಆಯ್ಕೆ ಮಾಡಿ ಅಥವಾ ಸೇರಿಸಿ',
    motionAddPhrasePlaceholder: 'ಪೂರ್ಣ ವಾಕ್ಯ ಸೇರಿಸಿ (ಉದಾ: ನನಗೆ ಹೊಟ್ಟೆ ನೋವು ಇದೆ)...',
    motionStartTraining: 'ಪ್ರಾರಂಭಿಸಿ',
    motionStopRecording: 'ನಿಲ್ಲಿಸಿ',
    motionRecordingMovement: 'ಸಂಪೂರ್ಣ ವಾಕ್ಯದ ಸನ್ನೆಯನ್ನು ಮಾಡಿ...',
    motionReplayTitle: 'ಭಂಗಿ ಮತ್ತು ಕೈ ಮರುಪಂದ್ಯ (30 ಫ್ರೇಮ್‌ಗಳು)',
    motionSaveSample: 'ಉಳಿಸಿ',
    motionRetake: 'ಮತ್ತೆ ತೆಗೆಯಿರಿ',
    motionSaving: 'ಉಳಿಸುತ್ತಿದೆ...',
    motionTooFewFrames: 'ಸಾಕಷ್ಟು ಫ್ರೇಮ್‌ಗಳು ಕಂಡುಬಂದಿಲ್ಲ. ಸನ್ನೆ ಮಾಡುವಾಗ ಭುಜಗಳು ಮತ್ತು ಕೈಗಳು ಕಾಣುವಂತೆ ಇರಿಸಿ.',
    motionStartRecognize: 'ಪ್ರಾರಂಭಿಸಿ',
    motionRecognizeHint: 'ಒಂದು ರೆಕಾರ್ಡಿಂಗ್ ಒಂದು ಪೂರ್ಣ ವಾಕ್ಯವನ್ನು ಗುರುತಿಸುತ್ತದೆ. ಪ್ರಾರಂಭಿಸಿ ಒತ್ತಿ, 3 ಸೆಕೆಂಡ್ ನಂತರ ಸನ್ನೆ ಮಾಡಿ, ನಂತರ ನಿಲ್ಲಿಸಿ.',
    motionTopMatchesLabel: 'ಅಗ್ರ 3 ಹೊಂದಾಣಿಕೆಗಳು — ಸರಿಯಾದ ವಾಕ್ಯವನ್ನು ಒತ್ತಿ',
    motionNoResultYet: 'ಅಗ್ರ 3 ಹೊಂದಾಣಿಕೆಗಳನ್ನು ನೋಡಲು ಪ್ರಾರಂಭಿಸಿ ಒತ್ತಿ, ತರಬೇತಿ ಪಡೆದ ಸನ್ನೆ ಮಾಡಿ, ನಂತರ ನಿಲ್ಲಿಸಿ.',
    motionNeedTrainedSigns: 'ಮೊದಲು ವಾಕ್ಯ ತರಬೇತಿಯಲ್ಲಿ ಕನಿಷ್ಠ 1 ವಾಕ್ಯಕ್ಕೆ (ಕನಿಷ್ಠ 5 ಮಾದರಿಗಳು) ತರಬೇತಿ ನೀಡಿ.',
    motionSelectedSentenceLabel: 'ಕಳುಹಿಸಬೇಕಾದ ಆಯ್ಕೆ ಮಾಡಿದ ವಾಕ್ಯ',
    motionConfirmAndSendBtn: 'ದೃಢೀಕರಿಸಿ ಮತ್ತು ಕಳುಹಿಸಿ',
    motionDeleteSamplesForLabel: 'ಮಾದರಿಗಳನ್ನು ಅಳಿಸಿ',
    settingsInterfaceLang: 'ಇಂಟರ್ಫೇಸ್ ಭಾಷೆ',
    settingsTextSize: 'ಅಕ್ಷರದ ಗಾತ್ರ',
    textSizeNormal: 'ಸಾಮಾನ್ಯ',
    textSizeLarge: 'ದೊಡ್ಡದು',
    textSizeXLarge: 'ಅತಿ ದೊಡ್ಡದು',
    settingsContrast: 'ಪರದೆ ಕಾಂಟ್ರಾಸ್ಟ್',
    contrastStandard: 'ಸಾಮಾನ್ಯ',
    contrastHigh: 'ಹೆಚ್ಚಿನ ಕಾಂಟ್ರಾಸ್ಟ್',
    settingsVoiceSpeed: 'ಧ್ವನಿ ವೇಗ',
    speedSlow: 'ನಿಧಾನ (0.75x)',
    speedNormal: 'ಸಾಮಾನ್ಯ (1.0x)',
    speedFast: 'ವೇಗ (1.25x)',
    testVoiceBtn: 'ಧ್ವನಿ ಪರೀಕ್ಷಿಸಿ',
    testVoiceSample: 'ನಮಸ್ಕಾರ, ನಾನು ಸೈನ್‌ಬ್ರಿಡ್ಜ್ AI ಬಳಸುತ್ತಿದ್ದೇನೆ.',
    storageStatusTitle: 'ಉಳಿಸಿದ ಡೇಟಾ ಮತ್ತು ಗೌಪ್ಯತೆ',
    storageFirestoreActive: 'Firebase ಅನಾಮಧೇಯ ಸೈನ್-ಇನ್ ಮೂಲಕ ಖಾಸಗಿಯಾಗಿ ಸಿಂಕ್ ಆಗಿದೆ',
    storageLocalFallback: 'ಬ್ರೌಸರ್ ಸ್ಥಳೀಯ ಸಂಗ್ರಹಣೆಯನ್ನು ಬಳಸಲಾಗುತ್ತಿದೆ (ಈ ಸಾಧನದಲ್ಲಿ ಮಾತ್ರ)',
    anonAuthDisabledGuide: 'ಕ್ಲೌಡ್ ಸಿಂಕ್ ಸಕ್ರಿಯಗೊಳಿಸಲು, Firebase Console ನಲ್ಲಿ Anonymous sign-in ಆನ್ ಮಾಡಿ.',
    privacyGuaranteeTitle: 'ಗೌಪ್ಯತೆ ಮತ್ತು ಸುರಕ್ಷತಾ ಭರವಸೆ',
    privacyGuaranteeBody: 'ನಿಮ್ಮ ನೆಚ್ಚಿನ ವಾಕ್ಯಗಳು ಮತ್ತು ಕೈ ಸನ್ನೆಯ ಸಂಖ್ಯಾತ್ಮಕ ಮಾದರಿಗಳನ್ನು ಮಾತ್ರ ಉಳಿಸಲಾಗುತ್ತದೆ. ವೀಡಿಯೊ, ಆಡಿಯೊ ಅಥವಾ ಸಂಭಾಷಣೆಗಳನ್ನು ಎಂದಿಗೂ ಉಳಿಸಲಾಗುವುದಿಲ್ಲ.',
  },
};
