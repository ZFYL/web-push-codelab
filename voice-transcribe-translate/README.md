# Voice Transcribe & Translate

A live AI-powered voice transcription and translation web application using ElevenLabs Scribe v2 API with real-time translation to 30+ languages.

## Features

- 🎙️ **Real-time Voice Recording** - Record audio directly from your browser
- 📝 **AI Transcription** - High-accuracy speech-to-text using ElevenLabs Scribe v2
- 🌐 **Instant Translation** - Translate to 30+ languages using free APIs
- 📊 **Audio Visualization** - Live waveform display while recording
- 📜 **History Tracking** - All transcriptions and translations saved locally
- 🔊 **Text-to-Speech** - Listen to translations with browser TTS
- ⌨️ **Keyboard Shortcuts** - Press Space to start/stop recording
- 📱 **Responsive Design** - Works on desktop and mobile

## Quick Start

### Option 1: Using Node.js

```bash
cd voice-transcribe-translate
npm start
```

Open http://localhost:3000 in your browser.

### Option 2: Using Python

```bash
cd voice-transcribe-translate
python -m http.server 3000
```

Open http://localhost:3000 in your browser.

### Option 3: Open Directly

Simply open `index.html` in a modern web browser. Note: Some browsers may restrict microphone access for local files.

## Setup

1. Get your free ElevenLabs API key from [elevenlabs.io](https://elevenlabs.io)
2. Enter your API key in the app
3. Click "Save" to store it locally
4. Start recording!

## Supported Languages

### Transcription (Source)
Auto-detect or select from: English, Spanish, French, German, Italian, Portuguese, Russian, Japanese, Korean, Chinese, Arabic, Hindi, Dutch, Polish, Turkish, Vietnamese, Thai, Indonesian, Ukrainian, Czech, Greek, Romanian, Swedish, Danish, Finnish, Norwegian, Hungarian, Hebrew, Malay, Tamil

### Translation (Target)
All of the above languages are supported for translation.

## APIs Used

- **ElevenLabs Scribe v2** - Speech-to-text transcription
- **MyMemory Translation API** - Free translation (primary)
- **LibreTranslate** - Free translation (fallback)

## Browser Support

- Chrome (recommended)
- Firefox
- Edge
- Safari

## Privacy

- API keys are stored locally in your browser
- Audio is sent to ElevenLabs for transcription
- Text is sent to translation APIs
- History is stored locally in your browser

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| Space | Start/Stop recording |

## License

MIT
