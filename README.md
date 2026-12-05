# SignBridge AI

**SignBridge AI** is a full-stack hospital communication bridge designed to help Deaf and non-speaking patients communicate clearly and safely with hospital staff in **English** and **ಕನ್ನಡ**.

Our goal is to make healthcare communication more accessible, inclusive, and easier for everyone.

## Live Demo

**Live Website:** https://fzjrdzwg-3000.inc1.devtunnels.ms/

> **Note:** The live demo uses a development tunnel. It is accessible only while the development server and tunnel are running.

---

## Core Modes

### 1. Home & Emergency Help

- Large, touch-friendly cards for each communication mode.
- Dedicated Doctor / Staff option.
- Instant English / Kannada language switch.
- **I Need Help** button that triggers a full-screen pulsing visual alert with a Stop button.

### 2. Sign Recognition (`@mediapipe/tasks-vision`)

- Tracks up to **2 hands** in real time.
- Displays live hand landmarks over the camera feed.
- **Training Mode:**
  - Supports 5 editable sign labels.
  - Targets 30+ samples per label.
  - Displays sample counters.
  - Supports single-sample capture and 10-sample burst capture.
  - Provides per-label and full dataset reset options.
- **Recognition Mode:**
  - Uses a position- and scale-normalized **K-Nearest Neighbours (KNN)** classifier.
  - Supports recognition using 1 or 2 hands.
  - Displays recognition confidence.
  - Shows **"Not sure"** when recognition is uncertain.
  - Commits a recognized word only after the sign remains steady for approximately 1 second.

> **Note:** The current prototype supports a small, customizable sign vocabulary. It is not a complete Indian Sign Language (ISL) translation system.

### 3. Picture Communication

Provides categorized picture cards across 9 hospital-related categories:

- Pain
- Body Part
- Since When
- Water
- Food
- Washroom
- Medicine
- Feelings
- Yes / No

Also includes a **Pain Level 1–5** selector to help patients communicate their pain intensity.

### 4. Type & Speak

- Free-text message composer.
- Quick hospital-related phrases.
- Saved per-user favourite phrases.
- Text-to-speech support for confirmed messages.

### 5. Doctor / Staff

- Microphone start / stop controls for speech recognition.
- English / Kannada language selection.
- Automatic typing fallback when microphone access is denied or unsupported.
- Editable speech-to-text transcript.
- Large **Show to Patient** full-screen display.

### 6. Conversation

- Session-only timeline of confirmed patient and doctor messages.
- Displays communication history during the current session.
- Includes a **Clear Session** button.

### 7. Settings

- English / Kannada interface toggle.
- Text size options: Standard, Large, and Extra Large.
- High-contrast mode.
- Voice speed options: 0.75x, 1.0x, and 1.25x.
- Graceful handling when a Kannada text-to-speech voice is unavailable on the device.

---

## Communication Workflow

### Patient to Doctor

1. The patient selects a communication method.
2. The patient communicates through sign recognition, picture cards, or typed text.
3. The selected input is converted into a text message.
4. The patient reviews the generated message.
5. The patient taps **Confirm & Speak** to communicate the message through text-to-speech.

### Doctor to Patient

1. The doctor speaks through the microphone.
2. The system converts the speech into text.
3. The doctor reviews and edits the transcript if required.
4. The doctor selects **Show to Patient**.
5. The message appears in a large, readable, full-screen display.

---

## Safety & Privacy Design

- **Confirm Before Speaking:** Nothing is spoken automatically from signs, picture cards, or typed text until the patient explicitly reviews the message and taps **Confirm & Speak**. The emergency **I Need Help** button is the only instant alert.
- **No Medical Diagnosis:** The server-side Gemini endpoint (`POST /api/sentence`) converts the patient's selected words into one short, polite sentence in English or Kannada. It does not add symptoms, diagnoses, or medical advice.
- **Fallback Support:** If AI processing is unavailable, the application falls back to the exact selected words.
- **Private Data Only:** Firestore, through Firebase Anonymous Sign-In, stores only favourite phrases and normalized hand-landmark vectors under `/users/{userId}/...`.
- **Local Storage Fallback:** If Firebase Anonymous Sign-In is disabled or unavailable, the application automatically uses browser `localStorage`.
- **No Media Storage:** Video frames, audio recordings, and conversation transcripts are never stored in the database or browser storage.

> **Disclaimer:** SignBridge AI is a communication-support prototype. It does not replace qualified sign language interpreters, professional medical advice, or emergency medical services.

---

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js |
| Build Tool | Vite |
| Backend | Node.js, Express.js |
| Hand Tracking | `@mediapipe/tasks-vision` |
| Sign Classification | K-Nearest Neighbours (KNN) |
| AI Integration | Gemini API |
| Authentication | Firebase Anonymous Authentication |
| Database | Firebase Firestore |
| Fallback Storage | Browser `localStorage` |
| Speech Recognition | Browser Speech Recognition |
| Text-to-Speech | Browser Speech Synthesis |

---

## Local Setup & Development

### Prerequisites

- Node.js
- npm
- A modern web browser
- Camera and microphone permissions for the relevant features

### 1. Clone the Repository

```bash
git clone <your-github-repository-url>
```

### 2. Navigate to the Project Folder

```bash
cd SignBridge-AI
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the project root. Refer to `.env.example` for the required configuration.

Add your Gemini API key:

```env
GEMINI_API_KEY="your-gemini-api-key"
```

> Keep your API key private. Never upload your `.env` file or expose your API key in the frontend or public GitHub repository.

### 5. Configure Firebase Anonymous Sign-In

To enable per-user cloud synchronization:

1. Open your project in the Firebase Console.
2. Navigate to **Authentication → Sign-in method**.
3. Enable **Anonymous** sign-in.
4. Configure Cloud Firestore for the project.

If Anonymous Sign-In is disabled or Firebase is unavailable, the application automatically falls back to browser `localStorage`.

### 6. Start the Development Server

The full-stack application runs using Express and Vite on port `3000`.

```bash
npm run dev
```

Open the local URL displayed in your terminal.

### 7. Build for Production

```bash
npm run build
```

### 8. Start the Production Server

```bash
npm start
```

---

## Project Highlights

- Multiple communication methods in one platform.
- Customizable sign recognition using hand landmarks.
- Picture-based communication for patients who cannot use speech or typing.
- English and Kannada language support.
- AI-assisted sentence formation.
- Speech-to-text and text-to-speech communication.
- Accessible interface with adjustable text size and contrast.
- Patient confirmation before speaking messages.
- Privacy-conscious handling of communication data.

---

## Future Enhancements

- Expand the supported sign vocabulary using verified ISL datasets.
- Improve recognition accuracy across different users, lighting conditions, and camera positions.
- Add more regional language support.
- Conduct usability testing with Deaf and non-speaking users.
- Improve accessibility and compatibility across more devices and browsers.

---

## Team SignBridge AI

Developed by:

1. **Shravya Shetty**
2. **Chinmayi Kini**
3. **Shantika S Acharya**
4. **Shriraksha Shenoy**

---

## Our Vision

We believe that communication should never become a barrier to receiving healthcare.

SignBridge AI aims to create a more inclusive hospital environment where every patient can express their needs and healthcare professionals can communicate more effectively.

**SignBridge AI — Every patient deserves to be heard.**
