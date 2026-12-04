# SignBridge AI

SignBridge AI is a full-stack hospital communication bridge designed to help Deaf and non-speaking patients communicate clearly and safely with hospital staff in **English** and **Kannada (ಕನ್ನಡ)**.

## Core Modes

1. **Home & Emergency Help**: Large touch-friendly cards for each communication mode, a dedicated Doctor / Staff option, an instant English/Kannada switch, and an **I Need Help** button that triggers a full-screen pulsing visual alert with a Stop button.
2. **Sign Recognition (`@mediapipe/tasks-vision`)**:
   - Tracks up to **2 hands** in real time with a live landmark overlay on the camera feed.
   - **Training Mode**: 5 editable sign labels (target 30+ samples each), sample counters, single-capture and 10-sample burst capture, and per-label or full reset.
   - **Recognition Mode**: Runs a position- and scale-normalized **k-nearest neighbours (KNN)** classifier supporting 1 or 2 hands. Displays confidence and **"Not sure"** when uncertain, and commits a word only after holding steady for ~1 second.
3. **Picture Communication**: Categorised icon cards across 9 hospital categories (*Pain, Body Part, Since When, Water, Food, Washroom, Medicine, Feelings, Yes/No*) plus a **Pain Level 1–5** selector.
4. **Type & Speak**: Free-text composer, quick hospital phrases, and saved per-user favourite phrases.
5. **Doctor / Staff**: Microphone start/stop speech recognition (with English/Kannada selection and automatic typing fallback if mic access is denied or unsupported), editable transcript, and a large **Show to Patient** full-screen display.
6. **Conversation**: Session-only timeline of confirmed patient and doctor messages with a **Clear Session** button.
7. **Settings**: English / Kannada interface toggle, text size (*Standard, Large, Extra Large*), high-contrast mode, and voice speed (*0.75x, 1.0x, 1.25x*) with graceful handling when a Kannada TTS voice is not installed on the device.

## Safety & Privacy Design

- **Confirm Before Speaking**: Nothing is spoken automatically from signs, picture cards, or typed text until the patient explicitly reviews and taps **Confirm & Speak**. The emergency **I Need Help** button is the only instant alert.
- **No Medical Diagnosis**: The server-side Gemini endpoint (`POST /api/sentence`) only converts the patient's selected words into one short polite sentence in English or Kannada without adding symptoms, diagnoses, or medical advice. If AI is unavailable, it falls back cleanly to the exact selected words.
- **Private Data Only**: Firestore (via Firebase Anonymous Sign-In, with automatic `localStorage` fallback) stores **only** favourite phrases and normalized hand-landmark vectors under `/users/{userId}/...`. Video frames, audio recordings, and conversation transcripts are **never** stored in the database or browser storage.

## Local Setup & Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Set environment variables in `.env` (see `.env.example`):
   ```env
   GEMINI_API_KEY="your-gemini-api-key"
   ```
3. **Firebase Anonymous Sign-In**:
   - In the Firebase Console for your project, go to **Authentication → Sign-in method** and enable **Anonymous** sign-in so per-user cloud sync works across sessions.
   - If Anonymous sign-in is disabled or offline, the app automatically falls back to browser `localStorage` without interrupting patient care.
4. Start the full-stack server (Express + Vite on port `3000`):
   ```bash
   npm run dev
   ```
5. Build and run in production:
   ```bash
   npm run build
   npm start
   ```
